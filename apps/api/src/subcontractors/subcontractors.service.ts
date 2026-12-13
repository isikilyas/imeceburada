import { Injectable, NotFoundException } from "@nestjs/common";
import { SubcontractorProfile } from "@prisma/client";
import { normalizeForMatch, TRADE_CATEGORIES } from "@imeceburada/shared";
import { PrismaService } from "../prisma/prisma.service";
import { SearchSubcontractorsDto } from "./dto/search-subcontractors.dto";
import { FUZZY_SEARCH_POOL_SIZE, rankByFuzzyMatch } from "../common/fuzzy-search.util";

const tradeCategoryLabelByValue = new Map(TRADE_CATEGORIES.map((c) => [c.value, c.label]));

@Injectable()
export class SubcontractorsService {
  constructor(private prisma: PrismaService) {}

  async search(query: SearchSubcontractorsDto) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const baseWhere = {
      isPublic: true,
      user: { deactivatedAt: null },
      ...(query.tradeCategory ? { tradeCategories: { has: query.tradeCategory } } : {}),
      ...(query.accountCategory ? { accountCategory: query.accountCategory } : {}),
      ...(query.city ? { city: query.city } : {}),
      ...(query.district ? { district: query.district } : {}),
    };

    // q: firma adı/açıklamanın yanı sıra uğraştığı meslek dallarının (TRADE_CATEGORIES)
    // okunabilir etiketinde de arar — ör. "elektrik" yazınca tradeCategories'i ELEKTRIKCI
    // olan firmalar da eşleşir.
    const qTerm = query.q?.trim();
    const matchingTradeCategoryValues = qTerm
      ? TRADE_CATEGORIES.filter((c) => normalizeForMatch(c.label).includes(normalizeForMatch(qTerm))).map((c) => c.value)
      : [];
    const where = {
      ...baseWhere,
      ...(qTerm
        ? {
            OR: [
              { companyName: { contains: qTerm, mode: "insensitive" as const } },
              { description: { contains: qTerm, mode: "insensitive" as const } },
              ...(matchingTradeCategoryValues.length
                ? [{ tradeCategories: { hasSome: matchingTradeCategoryValues } }]
                : []),
            ],
          }
        : {}),
    };

    let [items, total] = await Promise.all([
      this.prisma.subcontractorProfile.findMany({
        where,
        orderBy: { updatedAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.subcontractorProfile.count({ where }),
    ]);
    let resultPage = page;

    if (items.length === 0 && qTerm) {
      const pool = await this.prisma.subcontractorProfile.findMany({ where: baseWhere, take: FUZZY_SEARCH_POOL_SIZE });
      items = rankByFuzzyMatch(
        qTerm,
        pool,
        (s) =>
          `${s.companyName} ${s.tradeCategories.map((v) => tradeCategoryLabelByValue.get(v) ?? v).join(" ")} ${s.description}`,
        pageSize,
      );
      total = items.length;
      resultPage = 1;
    }

    return {
      items: items.map((s: SubcontractorProfile) => ({
        id: s.id,
        companyName: s.companyName,
        city: s.city,
        district: s.district,
        tradeCategories: s.tradeCategories,
        accountCategory: s.accountCategory,
        description: s.description,
      })),
      total,
      page: resultPage,
      pageSize,
    };
  }

  /**
   * viewerRole: iletişim bilgisi (telefon) sadece işe alabilecek taraflara (COMPANY/SUBCONTRACTOR)
   * gösterilir — Tedarikçi bu pazarda sadece kendi ürünlerini tanıtan tek yönlü bir satıcı,
   * işe alma kapasitesi yok; Aday ise zaten bir taşeron firmayı işe alamaz.
   */
  async findOne(id: string, viewerRole: string) {
    const subcontractor = await this.prisma.subcontractorProfile.findUnique({
      where: { id },
      include: { user: true, portfolioItems: { orderBy: { createdAt: "desc" } } },
    });
    if (!subcontractor || !subcontractor.isPublic || subcontractor.user.deactivatedAt) {
      throw new NotFoundException("Taşeron bulunamadı");
    }

    const canSeeContact = viewerRole === "COMPANY" || viewerRole === "SUBCONTRACTOR";

    return {
      id: subcontractor.id,
      companyName: subcontractor.companyName,
      city: subcontractor.city,
      district: subcontractor.district,
      tradeCategories: subcontractor.tradeCategories,
      accountCategory: subcontractor.accountCategory,
      description: subcontractor.description,
      phone: subcontractor.phoneVisible && canSeeContact ? subcontractor.phone : null,
      phoneVisible: subcontractor.phoneVisible,
      portfolioItems: subcontractor.portfolioItems.map((p) => ({
        id: p.id,
        title: p.title,
        photoUrls: p.photoUrls,
        createdAt: p.createdAt.toISOString(),
      })),
    };
  }
}