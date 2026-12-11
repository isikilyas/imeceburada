import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { RequestUser } from "../auth/types/request-user";
import { CreateSiteDto } from "./dto/create-site.dto";
import { UpdateSiteDto } from "./dto/update-site.dto";
import { CreateWorkerDto } from "./dto/create-worker.dto";
import { UpdateWorkerDto } from "./dto/update-worker.dto";
import { UpsertEntryDto } from "./dto/upsert-entry.dto";
import { CreateAdvanceDto } from "./dto/create-advance.dto";

/// "YYYY-MM" verilmişse o ayın [from, to) aralığını, verilmemişse içinde
/// bulunulan ayı döner — üst sınır dahil değildir (bir sonraki ayın 1'i).
function monthRange(month?: string): { from: Date; to: Date } {
  let year: number;
  let monthIndex: number;
  if (month) {
    const match = /^(\d{4})-(\d{2})$/.exec(month);
    if (!match) throw new BadRequestException("Ay formatı geçersiz, YYYY-MM olmalı");
    year = Number(match[1]);
    monthIndex = Number(match[2]) - 1;
  } else {
    const now = new Date();
    year = now.getUTCFullYear();
    monthIndex = now.getUTCMonth();
  }
  return { from: new Date(Date.UTC(year, monthIndex, 1)), to: new Date(Date.UTC(year, monthIndex + 1, 1)) };
}

/// "YYYY-MM-DD" metnini, saat bileşeni olmayan bir UTC gün başlangıcına çevirir
/// — aynı takvim gününün her zaman aynı tarih değerine denk gelmesi için.
function parseDateOnly(date: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!match) throw new BadRequestException("Tarih formatı geçersiz, YYYY-MM-DD olmalı");
  return new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
}

interface SummaryInput {
  entries: { dayCount: number | null; hours: number | null }[];
  advances: { amount: number }[];
  wageRate: number | null;
  payUnit: string;
}

/// payUnit === HOURLY ise gün sayımı yapılmaz, sadece toplam saat üzerinden hak
/// ediş hesaplanır; DAILY ise saat toplanmaz, dayCount'ların toplamı (0,5/1/1,5/2
/// yevmiye çarpanları dahil) üzerinden hesaplanır.
function computeSummary({ entries, advances, wageRate, payUnit }: SummaryInput) {
  const dayCounts = entries.map((e) => e.dayCount).filter((d): d is number => d != null);
  const workedDays = dayCounts.filter((d) => d > 0).length;
  const absentDays = dayCounts.filter((d) => d === 0).length;
  const effectiveDays = dayCounts.reduce((sum, d) => sum + d, 0);
  const totalHours = entries.reduce((sum, e) => sum + (e.hours ?? 0), 0);
  const totalAdvances = advances.reduce((sum, a) => sum + a.amount, 0);
  const grossEntitlement =
    wageRate == null ? null : Math.round((payUnit === "HOURLY" ? totalHours : effectiveDays) * wageRate);
  const netEntitlement = grossEntitlement != null ? grossEntitlement - totalAdvances : null;
  return { workedDays, absentDays, effectiveDays, totalHours, totalAdvances, grossEntitlement, netEntitlement };
}

@Injectable()
export class AttendanceService {
  constructor(private prisma: PrismaService) {}

  async listSites(user: RequestUser, archived = false) {
    return this.prisma.constructionSite.findMany({
      where: { ownerId: user.id, isArchived: archived },
      orderBy: { createdAt: "desc" },
      include: { _count: { select: { workers: { where: { isArchived: false } } } } },
    });
  }

  async deleteSite(user: RequestUser, siteId: string) {
    await this.getOwnedSite(user, siteId);
    await this.prisma.constructionSite.delete({ where: { id: siteId } });
    return { success: true };
  }

  async createSite(user: RequestUser, dto: CreateSiteDto) {
    return this.prisma.constructionSite.create({ data: { ...dto, ownerId: user.id } });
  }

  private async getOwnedSite(user: RequestUser, siteId: string) {
    const site = await this.prisma.constructionSite.findUnique({ where: { id: siteId } });
    if (!site) throw new NotFoundException("Şantiye bulunamadı");
    if (site.ownerId !== user.id) throw new ForbiddenException("Bu şantiyeye erişim yetkiniz yok");
    return site;
  }

  async updateSite(user: RequestUser, siteId: string, dto: UpdateSiteDto) {
    await this.getOwnedSite(user, siteId);
    return this.prisma.constructionSite.update({ where: { id: siteId }, data: dto });
  }

  async getSite(user: RequestUser, siteId: string, month?: string) {
    const site = await this.getOwnedSite(user, siteId);
    const { from, to } = monthRange(month);
    const workers = await this.prisma.attendanceWorker.findMany({
      where: { siteId, isArchived: false },
      orderBy: { createdAt: "asc" },
      include: { entries: { where: { date: { gte: from, lt: to } } }, advances: { where: { date: { gte: from, lt: to } } } },
    });
    return {
      ...site,
      workers: workers.map(({ entries, advances, ...worker }) => ({
        ...worker,
        summary: computeSummary({ entries, advances, wageRate: worker.wageRate, payUnit: worker.payUnit }),
      })),
    };
  }

  private async getOwnedWorker(user: RequestUser, workerId: string) {
    const worker = await this.prisma.attendanceWorker.findUnique({
      where: { id: workerId },
      include: { site: true },
    });
    if (!worker) throw new NotFoundException("Çalışan/ekip bulunamadı");
    if (worker.site.ownerId !== user.id) throw new ForbiddenException("Bu kayda erişim yetkiniz yok");
    return worker;
  }

  async createWorker(user: RequestUser, siteId: string, dto: CreateWorkerDto) {
    const site = await this.getOwnedSite(user, siteId);
    if (site.isArchived) throw new BadRequestException("Arşivlenmiş şantiyeye çalışan eklenemez");
    return this.prisma.attendanceWorker.create({ data: { ...dto, siteId } });
  }

  /// Arşiv ekranı için — ay bağımsız, sade bir liste (hak ediş özeti olmadan).
  async listWorkers(user: RequestUser, siteId: string, archived = false) {
    await this.getOwnedSite(user, siteId);
    return this.prisma.attendanceWorker.findMany({
      where: { siteId, isArchived: archived },
      orderBy: { createdAt: "asc" },
    });
  }

  async deleteWorker(user: RequestUser, workerId: string) {
    const worker = await this.getOwnedWorker(user, workerId);
    await this.prisma.attendanceWorker.delete({ where: { id: worker.id } });
    return { success: true };
  }

  async updateWorker(user: RequestUser, workerId: string, dto: UpdateWorkerDto) {
    const worker = await this.getOwnedWorker(user, workerId);
    return this.prisma.attendanceWorker.update({ where: { id: worker.id }, data: dto });
  }

  async getWorker(user: RequestUser, workerId: string, month?: string) {
    const { site, ...worker } = await this.getOwnedWorker(user, workerId);
    const { from, to } = monthRange(month);
    const [entries, advances] = await Promise.all([
      this.prisma.attendanceEntry.findMany({ where: { workerId, date: { gte: from, lt: to } }, orderBy: { date: "asc" } }),
      this.prisma.attendanceAdvance.findMany({ where: { workerId, date: { gte: from, lt: to } }, orderBy: { date: "asc" } }),
    ]);
    return {
      ...worker,
      site,
      entries,
      advances,
      summary: computeSummary({ entries, advances, wageRate: worker.wageRate, payUnit: worker.payUnit }),
    };
  }

  async upsertEntry(user: RequestUser, workerId: string, date: string, dto: UpsertEntryDto) {
    const worker = await this.getOwnedWorker(user, workerId);
    if (worker.isArchived || worker.site.isArchived) {
      throw new BadRequestException("Arşivlenmiş çalışana/şantiyeye puantaj girilemez");
    }
    const day = parseDateOnly(date);
    if (worker.payUnit === "HOURLY") {
      if (dto.hours == null) throw new BadRequestException("Saatlik kayıtlarda saat girilmesi gerekiyor");
    } else if (dto.dayCount == null) {
      throw new BadRequestException("Günlük kayıtlarda yevmiye (0,5/1/1,5/2) girilmesi gerekiyor");
    }
    const dayCount = worker.payUnit === "HOURLY" ? null : dto.dayCount;
    const hours = worker.payUnit === "HOURLY" ? dto.hours : null;
    return this.prisma.attendanceEntry.upsert({
      where: { workerId_date: { workerId, date: day } },
      update: { dayCount, hours, note: dto.note ?? null },
      create: { workerId, date: day, dayCount, hours, note: dto.note ?? null },
    });
  }

  /// Takvimde bir güne tekrar dokunup "İşaretsiz" durumuna dönmek için — kaydı
  /// gerçekten siler (yoksa sessizce başarılı döner, idempotent).
  async deleteEntry(user: RequestUser, workerId: string, date: string) {
    await this.getOwnedWorker(user, workerId);
    await this.prisma.attendanceEntry.deleteMany({ where: { workerId, date: parseDateOnly(date) } });
    return { success: true };
  }

  async createAdvance(user: RequestUser, workerId: string, dto: CreateAdvanceDto) {
    const worker = await this.getOwnedWorker(user, workerId);
    if (worker.isArchived || worker.site.isArchived) {
      throw new BadRequestException("Arşivlenmiş çalışana/şantiyeye avans eklenemez");
    }
    return this.prisma.attendanceAdvance.create({
      data: { workerId, amount: dto.amount, date: parseDateOnly(dto.date), note: dto.note },
    });
  }

  async deleteAdvance(user: RequestUser, advanceId: string) {
    const advance = await this.prisma.attendanceAdvance.findUnique({
      where: { id: advanceId },
      include: { worker: { include: { site: true } } },
    });
    if (!advance) throw new NotFoundException("Avans kaydı bulunamadı");
    if (advance.worker.site.ownerId !== user.id) throw new ForbiddenException("Bu kayda erişim yetkiniz yok");
    await this.prisma.attendanceAdvance.delete({ where: { id: advanceId } });
    return { success: true };
  }
}
