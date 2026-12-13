import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { CANDIDATE_LISTING_TYPES, JobMatchDto, ListingIntent } from "@imeceburada/shared";
import { PrismaService } from "../prisma/prisma.service";
import { UsersService } from "../users/users.service";
import { TaxonomyService } from "../taxonomy/taxonomy.service";
import { RequestUser } from "../auth/types/request-user";
import { FUZZY_SEARCH_POOL_SIZE, rankByFuzzyMatch } from "../common/fuzzy-search.util";
import { CreateJobDto } from "./dto/create-job.dto";
import { UpdateJobDto } from "./dto/update-job.dto";
import { SearchJobsDto } from "./dto/search-jobs.dto";

/** Puanlanan havuzu makul boyutta tutmak için — sıralama sonrası zaten en iyi MAX_MATCH_RESULTS gösterilir. */
const MATCH_CANDIDATE_POOL_SIZE = 50;
const MAX_MATCH_RESULTS = 20;

const JOB_POSTER_INCLUDE = {
  company: true,
  postingSubcontractor: true,
} as const;

@Injectable()
export class JobsService {
  constructor(
    private prisma: PrismaService,
    private usersService: UsersService,
    private taxonomyService: TaxonomyService,
  ) {}

  async search(query: SearchJobsDto) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;

    const baseWhere = {
      status: "ACTIVE" as const,
      OR: [
        { companyId: { not: null }, company: { user: { deactivatedAt: null } } },
        { postingSubcontractorId: { not: null }, postingSubcontractor: { user: { deactivatedAt: null } } },
      ],
      ...(query.listingType ? { listingType: query.listingType } : {}),
      ...(query.tradeCategory ? { tradeCategory: query.tradeCategory } : {}),
      ...(query.city ? { city: query.city } : {}),
      ...(query.district ? { district: query.district } : {}),
      ...(query.employmentType ? { employmentType: query.employmentType } : {}),
    };
    const where = {
      ...baseWhere,
      ...(query.q
        ? {
            AND: [
              {
                OR: [
                  { title: { contains: query.q, mode: "insensitive" as const } },
                  { description: { contains: query.q, mode: "insensitive" as const } },
                ],
              },
            ],
          }
        : {}),
    };

    let [items, total] = await Promise.all([
      this.prisma.jobPosting.findMany({
        where,
        include: JOB_POSTER_INCLUDE,
        orderBy: [{ isUrgent: "desc" }, { createdAt: "desc" }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.jobPosting.count({ where }),
    ]);
    let resultPage = page;

    if (items.length === 0 && query.q) {
      const pool = await this.prisma.jobPosting.findMany({
        where: baseWhere,
        include: JOB_POSTER_INCLUDE,
        orderBy: { createdAt: "desc" },
        take: FUZZY_SEARCH_POOL_SIZE,
      });
      items = rankByFuzzyMatch(query.q, pool, (job) => `${job.title} ${job.description}`, pageSize);
      total = items.length;
      resultPage = 1;
    }

    const reviewByUserId = await this.getReviewSummariesByUserId(items.map((i) => this.posterUserId(i)));
    return {
      items: items.map((item) => ({
        ...this.toDto(item),
        ...(reviewByUserId.get(this.posterUserId(item)) ?? { averageRating: null, reviewCount: 0 }),
      })),
      total,
      page: resultPage,
      pageSize,
    };
  }

  async findOne(id: string) {
    const job = await this.prisma.jobPosting.findUnique({
      where: { id },
      include: {
        company: { include: { user: true, portfolioItems: { orderBy: { createdAt: "desc" } } } },
        postingSubcontractor: { include: { user: true, portfolioItems: { orderBy: { createdAt: "desc" } } } },
      },
    });
    const poster = job ? (job.company ?? job.postingSubcontractor) : null;
    if (!job || !poster || poster.user.deactivatedAt) throw new NotFoundException("İlan bulunamadı");

    const reviewAggregate = await this.prisma.review.aggregate({
      where: { targetUserId: poster.userId },
      _avg: { rating: true },
      _count: true,
    });
    return {
      ...this.toDto(job),
      averageRating: reviewAggregate._avg.rating,
      reviewCount: reviewAggregate._count,
      companyPortfolioItems: poster.portfolioItems.map((p) => ({
        id: p.id,
        title: p.title,
        photoUrls: p.photoUrls,
        createdAt: p.createdAt.toISOString(),
      })),
    };
  }

  /** Birden fazla firma için tek sorguda ortalama puan/yorum sayısı — arama sonuçlarında N+1 sorgu yapmamak için. */
  private async getReviewSummariesByUserId(
    userIds: string[],
  ): Promise<Map<string, { averageRating: number | null; reviewCount: number }>> {
    const uniqueUserIds = [...new Set(userIds)];
    if (uniqueUserIds.length === 0) return new Map();

    const groups = await this.prisma.review.groupBy({
      by: ["targetUserId"],
      where: { targetUserId: { in: uniqueUserIds } },
      _avg: { rating: true },
      _count: true,
    });
    return new Map(groups.map((g) => [g.targetUserId, { averageRating: g._avg.rating, reviewCount: g._count }]));
  }

  private posterUserId(job: { company: { userId: string } | null; postingSubcontractor: { userId: string } | null }): string {
    return (job.company ?? job.postingSubcontractor)?.userId ?? "";
  }

  async findMine(user: RequestUser) {
    if (user.role === "SUBCONTRACTOR") {
      const postingSubcontractorId = await this.usersService.getSubcontractorProfileIdForUser(user.id);
      const jobs = await this.prisma.jobPosting.findMany({
        where: { postingSubcontractorId },
        include: JOB_POSTER_INCLUDE,
        orderBy: { createdAt: "desc" },
      });
      return jobs.map(this.toDto);
    }
    const companyId = await this.usersService.getCompanyProfileIdForUser(user.id);
    const jobs = await this.prisma.jobPosting.findMany({
      where: { companyId },
      include: JOB_POSTER_INCLUDE,
      orderBy: { createdAt: "desc" },
    });
    return jobs.map(this.toDto);
  }

  async create(user: RequestUser, dto: CreateJobDto) {
    const tradeCategory = await this.taxonomyService.resolveOrQueueTerm(
      "TRADE_PROFESSION",
      dto.tradeCategory,
      user.id,
    );

    if (user.role === "SUBCONTRACTOR") {
      if (!CANDIDATE_LISTING_TYPES.includes(dto.listingType)) {
        throw new BadRequestException(
          "Taşeron firmalar sadece kendi ekibi için Personel/Ekip Arıyorum ilanı açabilir",
        );
      }
      const postingSubcontractorId = await this.usersService.getSubcontractorProfileIdForUser(user.id);
      const job = await this.prisma.jobPosting.create({
        data: { ...dto, tradeCategory, postingSubcontractorId },
        include: JOB_POSTER_INCLUDE,
      });
      return this.toDto(job);
    }

    const companyId = await this.usersService.getCompanyProfileIdForUser(user.id);
    const job = await this.prisma.jobPosting.create({
      data: { ...dto, tradeCategory, companyId },
      include: JOB_POSTER_INCLUDE,
    });
    return this.toDto(job);
  }

  async update(user: RequestUser, id: string, dto: UpdateJobDto) {
    const job = await this.prisma.jobPosting.findUnique({ where: { id } });
    if (!job) throw new NotFoundException("İlan bulunamadı");
    await this.assertOwnership(user, job);

    if (
      user.role === "SUBCONTRACTOR" &&
      dto.listingType &&
      !CANDIDATE_LISTING_TYPES.includes(dto.listingType)
    ) {
      throw new BadRequestException(
        "Taşeron firmalar sadece kendi ekibi için Personel/Ekip Arıyorum ilanı açabilir",
      );
    }

    const tradeCategory = dto.tradeCategory
      ? await this.taxonomyService.resolveOrQueueTerm("TRADE_PROFESSION", dto.tradeCategory, user.id)
      : undefined;
    const updated = await this.prisma.jobPosting.update({
      where: { id },
      data: { ...dto, ...(tradeCategory ? { tradeCategory } : {}) },
      include: JOB_POSTER_INCLUDE,
    });
    return this.toDto(updated);
  }

  async remove(user: RequestUser, id: string) {
    const job = await this.prisma.jobPosting.findUnique({ where: { id } });
    if (!job) throw new NotFoundException("İlan bulunamadı");
    await this.assertOwnership(user, job);

    await this.prisma.jobPosting.update({ where: { id }, data: { status: "CLOSED" } });
    return { success: true };
  }

  /** İlanın sahibi (COMPANY ya da kendi ekibi için açan SUBCONTRACTOR) çağıran kullanıcı mı — update/remove/getMatches ortak kontrolü. */
  private async assertOwnership(
    user: RequestUser,
    job: { companyId: string | null; postingSubcontractorId: string | null },
  ): Promise<void> {
    if (user.role === "SUBCONTRACTOR") {
      const postingSubcontractorId = await this.usersService.getSubcontractorProfileIdForUser(user.id);
      if (job.postingSubcontractorId !== postingSubcontractorId) {
        throw new ForbiddenException("Bu ilan üzerinde yetkiniz yok");
      }
      return;
    }
    const companyId = await this.usersService.getCompanyProfileIdForUser(user.id);
    if (job.companyId !== companyId) throw new ForbiddenException("Bu ilan üzerinde yetkiniz yok");
  }

  /**
   * Kural tabanlı eşleştirme — ilanın tradeCategory'siyle aynı meslekteki
   * aday/taşeron havuzunu şehir/ilçe, müsaitlik, deneyim ve puan gibi
   * sinyallere göre 0-100 arası skorlayıp sıralar. Dış bir AI servisi
   * kullanmaz, sonuç anında ve açıklanabilir (her eşleşme "neden" etiketleriyle gelir).
   */
  async getMatches(user: RequestUser, jobId: string): Promise<JobMatchDto[]> {
    const job = await this.prisma.jobPosting.findUnique({ where: { id: jobId } });
    if (!job) throw new NotFoundException("İlan bulunamadı");
    await this.assertOwnership(user, job);

    const isCandidateListing = CANDIDATE_LISTING_TYPES.includes(job.listingType as ListingIntent);

    if (isCandidateListing) {
      const [existingApplications, candidates] = await Promise.all([
        this.prisma.application.findMany({ where: { jobId }, select: { candidateId: true, subcontractorId: true } }),
        this.prisma.candidateProfile.findMany({
          where: { isPublic: true, user: { deactivatedAt: null }, primaryTradeCategory: job.tradeCategory },
          take: MATCH_CANDIDATE_POOL_SIZE,
        }),
      ]);
      const appliedIds = new Set(existingApplications.map((a) => a.candidateId ?? a.subcontractorId));
      const reviewByUserId = await this.getReviewSummariesByUserId(candidates.map((c) => c.userId));
      return candidates
        .map((c) => this.scoreCandidate(job, c, reviewByUserId.get(c.userId), appliedIds.has(c.id)))
        .sort((a, b) => b.score - a.score)
        .slice(0, MAX_MATCH_RESULTS);
    }

    const [existingApplications, subcontractors] = await Promise.all([
      this.prisma.application.findMany({ where: { jobId }, select: { candidateId: true, subcontractorId: true } }),
      this.prisma.subcontractorProfile.findMany({
        where: { isPublic: true, user: { deactivatedAt: null }, tradeCategories: { has: job.tradeCategory } },
        take: MATCH_CANDIDATE_POOL_SIZE,
      }),
    ]);
    const appliedIds = new Set(existingApplications.map((a) => a.candidateId ?? a.subcontractorId));
    const reviewByUserId = await this.getReviewSummariesByUserId(subcontractors.map((s) => s.userId));
    return subcontractors
      .map((s) => this.scoreSubcontractor(job, s, reviewByUserId.get(s.userId), appliedIds.has(s.id)))
      .sort((a, b) => b.score - a.score)
      .slice(0, MAX_MATCH_RESULTS);
  }

  private scoreCandidate(
    job: { city: string; district: string | null },
    candidate: {
      id: string;
      userId: string;
      fullName: string;
      city: string;
      district: string | null;
      experienceYears: number;
      availabilityStatus: string;
    },
    reviewSummary: { averageRating: number | null; reviewCount: number } | undefined,
    alreadyApplied: boolean,
  ): JobMatchDto {
    let score = 0;
    const reasons: string[] = [];

    if (candidate.city === job.city) {
      score += 40;
      reasons.push("Aynı şehir");
      if (job.district && candidate.district === job.district) {
        score += 10;
        reasons.push("Aynı ilçe");
      }
    }
    if (candidate.availabilityStatus === "AVAILABLE") {
      score += 20;
      reasons.push("Şu an müsait");
    }
    if (candidate.experienceYears > 0) {
      score += Math.min(candidate.experienceYears, 10) * 1.5;
      reasons.push(`${candidate.experienceYears} yıl deneyim`);
    }
    if (reviewSummary?.averageRating) {
      score += (reviewSummary.averageRating / 5) * 15;
      reasons.push(`${reviewSummary.averageRating.toFixed(1)} ortalama puan (${reviewSummary.reviewCount} değerlendirme)`);
    }

    return {
      applicantType: "CANDIDATE",
      id: candidate.id,
      name: candidate.fullName,
      city: candidate.city,
      district: candidate.district,
      score: Math.round(score),
      reasons,
      alreadyApplied,
      experienceYears: candidate.experienceYears,
      availabilityStatus: candidate.availabilityStatus,
      averageRating: reviewSummary?.averageRating ?? null,
      reviewCount: reviewSummary?.reviewCount ?? 0,
    };
  }

  private scoreSubcontractor(
    job: { city: string; district: string | null },
    subcontractor: {
      id: string;
      userId: string;
      companyName: string;
      city: string;
      district: string | null;
      description: string | null;
      isPremium: boolean;
    },
    reviewSummary: { averageRating: number | null; reviewCount: number } | undefined,
    alreadyApplied: boolean,
  ): JobMatchDto {
    let score = 0;
    const reasons: string[] = [];

    if (subcontractor.city === job.city) {
      score += 40;
      reasons.push("Aynı şehir");
      if (job.district && subcontractor.district === job.district) {
        score += 10;
        reasons.push("Aynı ilçe");
      }
    }
    if (reviewSummary?.averageRating) {
      score += (reviewSummary.averageRating / 5) * 25;
      reasons.push(`${reviewSummary.averageRating.toFixed(1)} ortalama puan (${reviewSummary.reviewCount} değerlendirme)`);
    }
    if (subcontractor.isPremium) {
      score += 15;
      reasons.push("Aktif üye");
    }
    if (subcontractor.description && subcontractor.description.trim().length > 20) {
      score += 10;
    }

    return {
      applicantType: "SUBCONTRACTOR",
      id: subcontractor.id,
      name: subcontractor.companyName,
      city: subcontractor.city,
      district: subcontractor.district,
      score: Math.round(score),
      reasons,
      alreadyApplied,
      averageRating: reviewSummary?.averageRating ?? null,
      reviewCount: reviewSummary?.reviewCount ?? 0,
    };
  }

  private toDto = (job: {
    id: string;
    companyId: string | null;
    postingSubcontractorId: string | null;
    title: string;
    listingType: string;
    tradeCategory: string;
    city: string;
    district: string | null;
    employmentType: string;
    salaryMin: number | null;
    salaryMax: number | null;
    isUrgent: boolean;
    description: string;
    status: string;
    createdAt: Date;
    company: { companyName: string; phoneVerifiedAt: Date | null } | null;
    postingSubcontractor: { companyName: string; phoneVerifiedAt: Date | null } | null;
  }) => {
    const poster = job.company ?? job.postingSubcontractor;
    return {
      id: job.id,
      companyId: (job.companyId ?? job.postingSubcontractorId) as string,
      companyName: poster?.companyName ?? "",
      companyVerified: !!poster?.phoneVerifiedAt,
      posterType: (job.company ? "COMPANY" : "SUBCONTRACTOR") as "COMPANY" | "SUBCONTRACTOR",
      title: job.title,
      listingType: job.listingType,
      tradeCategory: job.tradeCategory,
      city: job.city,
      district: job.district,
      employmentType: job.employmentType,
      salaryMin: job.salaryMin,
      salaryMax: job.salaryMax,
      isUrgent: job.isUrgent,
      description: job.description,
      status: job.status,
      createdAt: job.createdAt.toISOString(),
    };
  };
}
