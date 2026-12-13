import { BadRequestException, ConflictException, ForbiddenException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { join } from "path";
import { ApplicationStatus, CANDIDATE_LISTING_TYPES, ListingIntent } from "@imeceburada/shared";
import { RESUMES_DIR } from "../common/resume-upload.util";
import { PrismaService } from "../prisma/prisma.service";
import { UsersService } from "../users/users.service";
import { RequestUser } from "../auth/types/request-user";
import { EMAIL_SERVICE, EmailService } from "../email/email.service";
import { CreateApplicationDto } from "./dto/create-application.dto";
import { UpdateApplicationStatusDto } from "./dto/update-application-status.dto";

const STATUS_LABELS: Record<ApplicationStatus, string> = {
  PENDING: "Beklemede",
  REVIEWED: "İncelendi",
  ACCEPTED: "Kabul Edildi",
  REJECTED: "Reddedildi",
};

@Injectable()
export class ApplicationsService {
  constructor(
    private prisma: PrismaService,
    private usersService: UsersService,
    @Inject(EMAIL_SERVICE) private emailService: EmailService,
  ) {}

  async create(user: RequestUser, dto: CreateApplicationDto) {
    const job = await this.prisma.jobPosting.findUnique({
      where: { id: dto.jobId },
      include: {
        company: { include: { user: true } },
        postingSubcontractor: { include: { user: true } },
      },
    });
    if (!job || job.status !== "ACTIVE") throw new NotFoundException("İlan bulunamadı veya kapalı");
    const poster = job.company ?? job.postingSubcontractor;
    if (!poster) throw new NotFoundException("İlan bulunamadı veya kapalı");

    const isCandidateListing = CANDIDATE_LISTING_TYPES.includes(job.listingType as ListingIntent);
    if (user.role === "CANDIDATE" && !isCandidateListing) {
      throw new BadRequestException("Bu ilana sadece taşeron firmalar başvurabilir");
    }
    if (user.role === "SUBCONTRACTOR" && isCandidateListing) {
      throw new BadRequestException("Bu ilana sadece iş arayan personel başvurabilir");
    }

    const candidateId = user.role === "CANDIDATE" ? await this.usersService.getCandidateProfileIdForUser(user.id) : undefined;
    const subcontractorId =
      user.role === "SUBCONTRACTOR" ? await this.usersService.getSubcontractorProfileIdForUser(user.id) : undefined;

    const existing = await this.prisma.application.findFirst({
      where: { jobId: dto.jobId, ...(candidateId ? { candidateId } : { subcontractorId }) },
    });
    if (existing) throw new ConflictException("Bu ilana zaten başvurdunuz");

    let application;
    try {
      application = await this.prisma.application.create({
        data: {
          jobId: dto.jobId,
          candidateId,
          subcontractorId,
          message: dto.message,
          expectedWage: dto.expectedWage,
        },
        include: { job: true, candidate: true, subcontractor: true },
      });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
        throw new ConflictException("Bu ilana zaten başvurdunuz");
      }
      throw err;
    }

    if (poster.notifyByEmail) {
      await this.emailService
        .sendNewApplicationNotification(poster.user.email, job.title, this.applicantName(application))
        .catch(() => undefined);
    }

    return this.toDto(application);
  }

  /** Tek bir başvuru — sadece o başvurunun tarafı (aday/taşeron) ya da ilanı açan firma görebilir (mesajlaşma/yorum sayfaları için). */
  async findOne(user: RequestUser, id: string) {
    const application = await this.prisma.application.findUnique({
      where: { id },
      include: { job: { include: { company: true, postingSubcontractor: true } }, candidate: true, subcontractor: true },
    });
    if (!application) throw new NotFoundException("Başvuru bulunamadı");
    this.assertApplicationAccess(user, application);
    const hasResume = application.candidate
      ? Boolean(await this.prisma.candidateResume.findUnique({ where: { userId: application.candidate.userId } }))
      : false;
    return this.toDto(application, hasResume);
  }

  /** İlanın sahibi firma, başvuran adayın yüklediği özgeçmişi indirebilir. */
  async getResumeFilePath(user: RequestUser, id: string): Promise<{ filePath: string; fileName: string }> {
    const application = await this.prisma.application.findUnique({
      where: { id },
      include: { job: { include: { company: true, postingSubcontractor: true } }, candidate: true, subcontractor: true },
    });
    if (!application) throw new NotFoundException("Başvuru bulunamadı");
    this.assertApplicationAccess(user, application);

    if (!application.candidate) throw new NotFoundException("Bu başvuru türü için özgeçmiş bulunmuyor");
    const resume = await this.prisma.candidateResume.findUnique({ where: { userId: application.candidate.userId } });
    if (!resume) throw new NotFoundException("Bu aday özgeçmiş yüklememiş");

    return { filePath: join(RESUMES_DIR, resume.storedFilename), fileName: resume.fileName };
  }

  /** findOne ve getResumeFilePath'in paylaştığı erişim kontrolü — sadece başvurunun tarafı ya da ilanı açan taraf (firma/taşeron). */
  private assertApplicationAccess(
    user: RequestUser,
    application: {
      job: { company: { userId: string } | null; postingSubcontractor: { userId: string } | null };
      candidate: { userId: string } | null;
      subcontractor: { userId: string } | null;
    },
  ): void {
    const isApplicant =
      application.candidate?.userId === user.id || application.subcontractor?.userId === user.id;
    const poster = application.job.company ?? application.job.postingSubcontractor;
    const isPoster = poster?.userId === user.id;
    if (!isApplicant && !isPoster) throw new ForbiddenException("Bu başvuruya erişemezsiniz");
  }

  async findMine(user: RequestUser) {
    const where =
      user.role === "CANDIDATE"
        ? { candidateId: await this.usersService.getCandidateProfileIdForUser(user.id) }
        : { subcontractorId: await this.usersService.getSubcontractorProfileIdForUser(user.id) };
    const applications = await this.prisma.application.findMany({
      where,
      include: { job: true, candidate: true, subcontractor: true },
      orderBy: { createdAt: "desc" },
    });
    return applications.map((a) => this.toDto(a));
  }

  async findForJob(user: RequestUser, jobId: string) {
    const job = await this.prisma.jobPosting.findUnique({
      where: { id: jobId },
      include: { company: true, postingSubcontractor: true },
    });
    if (!job) throw new NotFoundException("İlan bulunamadı");
    const poster = job.company ?? job.postingSubcontractor;
    if (poster?.userId !== user.id) throw new ForbiddenException("Bu ilanın başvurularını görme yetkiniz yok");

    const applications = await this.prisma.application.findMany({
      where: { jobId },
      include: { job: true, candidate: true, subcontractor: true },
      orderBy: { createdAt: "desc" },
    });
    const resumeUserIds = await this.candidateUserIdsWithResume(applications);
    return applications.map((a) => this.toDto(a, a.candidate ? resumeUserIds.has(a.candidate.userId) : false));
  }

  private async candidateUserIdsWithResume(applications: { candidate: { userId: string } | null }[]): Promise<Set<string>> {
    const userIds = applications.map((a) => a.candidate?.userId).filter((id): id is string => Boolean(id));
    if (userIds.length === 0) return new Set();
    const resumes = await this.prisma.candidateResume.findMany({ where: { userId: { in: userIds } }, select: { userId: true } });
    return new Set(resumes.map((r) => r.userId));
  }

  async updateStatus(user: RequestUser, id: string, dto: UpdateApplicationStatusDto) {
    const application = await this.prisma.application.findUnique({
      where: { id },
      include: {
        job: { include: { company: true, postingSubcontractor: true } },
        candidate: { include: { user: true } },
        subcontractor: { include: { user: true } },
      },
    });
    if (!application) throw new NotFoundException("Başvuru bulunamadı");
    const poster = application.job.company ?? application.job.postingSubcontractor;
    if (poster?.userId !== user.id) throw new ForbiddenException("Bu başvuruyu güncelleme yetkiniz yok");

    const updated = await this.prisma.application.update({
      where: { id },
      data: { status: dto.status, ...(dto.offeredWage !== undefined ? { offeredWage: dto.offeredWage } : {}) },
      include: { job: true, candidate: true, subcontractor: true },
    });

    const applicantUser = application.candidate?.user ?? application.subcontractor?.user;
    const applicantNotifyByEmail = application.candidate?.notifyByEmail ?? application.subcontractor?.notifyByEmail ?? true;
    if (applicantUser && applicantNotifyByEmail) {
      await this.emailService
        .sendApplicationStatusNotification(applicantUser.email, application.job.title, STATUS_LABELS[dto.status])
        .catch(() => undefined);
    }

    return this.toDto(updated);
  }

  private applicantName(application: { candidate: { fullName: string } | null; subcontractor: { companyName: string } | null }) {
    return application.candidate?.fullName ?? application.subcontractor?.companyName ?? "";
  }

  /** Başvuranın telefonu — ilan sahibi doğrudan iletişime geçebilsin diye, başvuranın kendi phoneVisible rızası varsa döner. */
  private applicantPhone(application: {
    candidate: { phone: string | null; phoneVisible: boolean } | null;
    subcontractor: { phone: string | null; phoneVisible: boolean } | null;
  }): string | null {
    const profile = application.candidate ?? application.subcontractor;
    return profile?.phoneVisible ? (profile.phone ?? null) : null;
  }

  private toDto = (application: {
    id: string;
    jobId: string;
    candidateId: string | null;
    subcontractorId: string | null;
    status: string;
    expectedWage: number | null;
    offeredWage: number | null;
    createdAt: Date;
    job: { title: string };
    candidate: { fullName: string; phone: string | null; phoneVisible: boolean } | null;
    subcontractor: { companyName: string; phone: string | null; phoneVisible: boolean } | null;
  }, hasResume = false) => ({
    id: application.id,
    jobId: application.jobId,
    jobTitle: application.job.title,
    applicantType: application.candidateId ? ("CANDIDATE" as const) : ("SUBCONTRACTOR" as const),
    applicantId: application.candidateId ?? application.subcontractorId ?? "",
    applicantName: this.applicantName(application),
    applicantPhone: this.applicantPhone(application),
    status: application.status,
    expectedWage: application.expectedWage,
    offeredWage: application.offeredWage,
    hasResume,
    createdAt: application.createdAt.toISOString(),
  });
}
