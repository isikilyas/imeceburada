import { Injectable, NotFoundException } from "@nestjs/common";
import { CandidateProfile } from "@prisma/client";
import { normalizeForMatch, TRADE_CATEGORIES } from "@imeceburada/shared";
import { PrismaService } from "../prisma/prisma.service";
import { SearchCandidatesDto } from "./dto/search-candidates.dto";
import { FUZZY_SEARCH_POOL_SIZE, rankByFuzzyMatch } from "../common/fuzzy-search.util";

const tradeCategoryLabelByValue = new Map(TRADE_CATEGORIES.map((c) => [c.value, c.label]));

@Injectable()
export class CandidatesService {
  constructor(private prisma: PrismaService) {}

  async search(query: SearchCandidatesDto) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const baseWhere = {
      isPublic: true,
      user: { deactivatedAt: null },
      ...(query.tradeCategory ? { primaryTradeCategory: query.tradeCategory } : {}),
      ...(query.accountCategory ? { accountCategory: query.accountCategory } : {}),
      ...(query.city ? { city: query.city } : {}),
      ...(query.district ? { district: query.district } : {}),
      ...(query.machineSpecialty ? { machineSpecialties: { has: query.machineSpecialty } } : {}),
    };

    // skills serbest metin olduğu için Prisma'nın dizi filtreleri (has/hasSome) sadece
    // birebir eşleşme destekler. Kısmi eşleşme (ör. "kaynak" -> "TIG Kaynağı") için önce
    // diğer filtrelere uyan adayların id+skills'ini çekip JS tarafında eşleştiriyoruz,
    // asıl sayfalanmış sorguyu bu id kümesiyle kısıtlıyoruz. Aday havuzu bu ölçekte
    // (Beta) küçük olduğu için yeterince hızlı; çok büyürse Postgres tarafında
    // trigram/unnest tabanlı bir arama gerekir.
    const skillTerm = query.skill?.trim().toLocaleLowerCase("tr-TR");
    const skillFilter = skillTerm
      ? {
          id: {
            in: (
              await this.prisma.candidateProfile.findMany({ where: baseWhere, select: { id: true, skills: true } })
            )
              .filter((c) => c.skills.some((s) => s.toLocaleLowerCase("tr-TR").includes(skillTerm)))
              .map((c) => c.id),
          },
        }
      : {};

    // Genel arama kutusu (q): ad/meslek/yetenek üzerinde serbest metin araması. skillFilter'daki
    // aynı JS-tarafı yaklaşımla önce birebir içerir eşleşmesine bakılır, diğer filtrelere uyan
    // hiçbir aday eşleşmezse yazım hatasına dayanıklı yakın eşleşmeye (rankByFuzzyMatch) düşülür.
    const qTerm = query.q?.trim();
    const searchableText = (c: CandidateProfile) =>
      `${c.fullName} ${tradeCategoryLabelByValue.get(c.primaryTradeCategory ?? "") ?? c.primaryTradeCategory ?? ""} ${c.skills.join(" ")}`;
    let qFallbackItems: CandidateProfile[] | null = null;
    let qFilter = {};
    if (qTerm) {
      const pool = await this.prisma.candidateProfile.findMany({ where: baseWhere, take: FUZZY_SEARCH_POOL_SIZE });
      const normalizedQ = normalizeForMatch(qTerm);
      const matchedIds = pool.filter((c) => normalizeForMatch(searchableText(c)).includes(normalizedQ)).map((c) => c.id);
      if (matchedIds.length > 0) {
        qFilter = { id: { in: matchedIds } };
      } else {
        qFallbackItems = rankByFuzzyMatch(qTerm, pool, searchableText, pageSize);
      }
    }

    const where = { ...baseWhere, ...skillFilter, ...qFilter };

    let items: CandidateProfile[];
    let total: number;
    let resultPage = page;
    if (qFallbackItems) {
      items = qFallbackItems;
      total = items.length;
      resultPage = 1;
    } else {
      [items, total] = await Promise.all([
        this.prisma.candidateProfile.findMany({
          where,
          orderBy: { updatedAt: "desc" },
          skip: (page - 1) * pageSize,
          take: pageSize,
        }),
        this.prisma.candidateProfile.count({ where }),
      ]);
    }

    return {
      items: items.map((c: CandidateProfile) => ({
        id: c.id,
        fullName: c.fullName,
        city: c.city,
        district: c.district,
        experienceYears: c.experienceYears,
        primaryTradeCategory: c.primaryTradeCategory,
        accountCategory: c.accountCategory,
        skills: c.skills,
        workPreferences: c.workPreferences,
        machineSpecialties: c.machineSpecialties,
        availabilityStatus: c.availabilityStatus,
        photoUrl: c.photoVisible ? c.photoUrl : null,
      })),
      total,
      page: resultPage,
      pageSize,
    };
  }

  /**
   * viewerRole: iletişim bilgisi (telefon) sadece işe alabilecek taraflara (COMPANY/SUBCONTRACTOR)
   * gösterilir — Tedarikçi bu pazarda sadece kendi ürünlerini tanıtan tek yönlü bir satıcı,
   * işe alma kapasitesi yok; Aday ise zaten başka bir adayı işe alamaz.
   */
  async findOne(id: string, viewerRole: string) {
    const candidate = await this.prisma.candidateProfile.findUnique({
      where: { id },
      include: { user: true },
    });
    if (!candidate || !candidate.isPublic || candidate.user.deactivatedAt) {
      throw new NotFoundException("Aday bulunamadı");
    }

    const canSeeContact = viewerRole === "COMPANY" || viewerRole === "SUBCONTRACTOR";

    const reviewAggregate = await this.prisma.review.aggregate({
      where: { targetUserId: candidate.userId },
      _avg: { rating: true },
      _count: true,
    });

    return {
      id: candidate.id,
      fullName: candidate.fullName,
      city: candidate.city,
      district: candidate.district,
      experienceYears: candidate.experienceYears,
      expectedSalaryMin: candidate.expectedSalaryMin,
      expectedSalaryMax: candidate.expectedSalaryMax,
      expectedSalaryPeriod: candidate.expectedSalaryPeriod,
      primaryTradeCategory: candidate.primaryTradeCategory,
      accountCategory: candidate.accountCategory,
      skills: candidate.skills,
      workPreferences: candidate.workPreferences,
      machineSpecialties: candidate.machineSpecialties,
      availabilityStatus: candidate.availabilityStatus,
      availableFrom: candidate.availabilityStatus === "BUSY" ? candidate.availableFrom : null,
      phone: candidate.phoneVisible && canSeeContact ? candidate.phone : null,
      phoneVisible: candidate.phoneVisible,
      photoUrl: candidate.photoVisible ? candidate.photoUrl : null,
      averageRating: reviewAggregate._avg.rating,
      reviewCount: reviewAggregate._count,
    };
  }
}