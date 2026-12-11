import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { CostEstimateDto } from "./dto/cost-estimate.dto";
import { SaveCostEstimateDto } from "./dto/save-cost-estimate.dto";
import { CommercialType, ConstructionScope, CostEstimateResult, ProjectType, WAGE_INDEX_MIN_SAMPLE_SIZE } from "@imeceburada/shared";
import { RequestUser } from "../auth/types/request-user";

/** Genel inşaat işçiliğini temsil eden referans meslek — canlı ücret verisiyle karşılaştırma için kullanılır. */
const REFERENCE_TRADE_CATEGORY = "INSAAT_ISCISI";

/** 2026 Türkiye için kaba baz m² maliyeti (TL), orta kalite işçilik+malzeme dahil. Daire, dükkan ve havuz aynı birim fiyatla hesaplanır. */
const BASE_COST_PER_SQM = 17500;

/** Büyük/pahalı şehirler için çarpan — belirtilmeyen iller 1.0 kabul edilir. */
const CITY_MULTIPLIERS: Record<string, number> = {
  İstanbul: 1.25,
  Ankara: 1.12,
  İzmir: 1.12,
  Bursa: 1.05,
  Antalya: 1.05,
  Kocaeli: 1.05,
  Muğla: 1.05,
};

/** Ortak alanlar (merdiven, lobi vb.) bağımsız bölüme göre daha az işçilik/malzeme ister. */
const COMMON_AREA_FACTOR = 0.7;

/** Proje tipine göre m² başı maliyet çarpanı — villa/müstakil evler apartman dairesine göre daha fazla cephe/ince işçilik gerektirir. */
const PROJECT_TYPE_MULTIPLIERS: Record<ProjectType, number> = {
  APARTMENT: 1,
  VILLA: 1.25,
  DETACHED_HOUSE: 1.1,
  COMMERCIAL: 1, // COMMERCIAL seçiliyse gerçek çarpan COMMERCIAL_TYPE_MULTIPLIERS'tan gelir.
};

/** Ticari alan türüne göre m² başı maliyet çarpanı — depo/fabrika gibi basit yapılar dükkan/ofise göre daha az ince işçilik gerektirir. */
const COMMERCIAL_TYPE_MULTIPLIERS: Record<CommercialType, number> = {
  SHOP: 1,
  OFFICE: 1.05,
  WAREHOUSE: 0.55,
  FACTORY: 0.75,
  OTHER: 1,
};

/** İstinat duvarları hafriyat + betonarme + su yalıtımı gerektirdiğinden normal m² maliyetinden belirgin yüksektir. */
const RETAINING_WALL_COST_PER_SQM = 12000;

/** Her blok için zorunlu yangın merdiveni (betonarme, yangına dayanıklı kapı/basınçlandırma dahil) maliyeti (TL). */
const FIRE_ESCAPE_STAIRWELL_COST_PER_BLOCK = 180_000;

/** Her blok için personel/hizmet merdiveni maliyeti (TL). */
const STAFF_STAIRWELL_COST_PER_BLOCK = 120_000;

/** Her blok için asansör (kabin, kuyu inşaatı, montaj dahil) maliyeti (TL). */
const ELEVATOR_COST_PER_BLOCK = 500_000;

/** Bir bloğun yangın merdiveni + personel merdiveni + asansör toplamından oluşan paylaşılan altyapı maliyeti (TL). */
const BLOCK_OVERHEAD_COST = FIRE_ESCAPE_STAIRWELL_COST_PER_BLOCK + STAFF_STAIRWELL_COST_PER_BLOCK + ELEVATOR_COST_PER_BLOCK;

const LABOR_SHARE_PERCENT = 35;
const MATERIAL_SHARE_PERCENT = 65;

/** Kaba işçilik (hafriyat, betonarme, duvar, çatı) toplam maliyetin yaklaşık payı. */
const ROUGH_CONSTRUCTION_SHARE = 0.55;
/** İnce işçilik (sıva, boya, kaplama, tesisat/elektrik tesisatı, mutfak/banyo) toplam maliyetin yaklaşık payı. */
const FINISHING_SHARE = 1 - ROUGH_CONSTRUCTION_SHARE;

/** Betonarme bir yapıda m² başına ortalama donatı (demir) ihtiyacı (kg). */
const STEEL_KG_PER_SQM = 70;
/** 2026 Türkiye için ortalama inşaat demiri fiyatı (TL/ton). */
const STEEL_PRICE_PER_TON = 23_000;

/** Betonarme bir yapıda m² başına ortalama hazır beton ihtiyacı (m³). */
const CONCRETE_M3_PER_SQM = 0.35;
/** 2026 Türkiye için ortalama hazır beton fiyatı (TL/m³). */
const CONCRETE_PRICE_PER_M3 = 3_200;

/** Bodrumsuz bir projede ortalama temel çukuru kazı derinliği (m). */
const EXCAVATION_BASE_DEPTH_METERS = 1.5;
/** Her ek bodrum katının kazı derinliğine eklediği ortalama yükseklik (m). */
const BASEMENT_FLOOR_DEPTH_METERS = 3;
/** Hafriyat kazı + dökü (nakliye/döküm sahası dahil) için m³ başına ortalama maliyet (TL/m³). */
const EXCAVATION_COST_PER_M3 = 500;

/** Arsadan bina tabanı çıkarıldığında kalan açık alanın çevre düzenlemesi (bordür, zemin kaplama, bitkilendirme, aydınlatma) için ortalama maliyet (TL/m²). */
const LANDSCAPING_COST_PER_SQM = 900;

/** Ulusal ortalama günlük inşaat işçiliği referansı (TL) — canlı veriyle oranlama için baz alınır. */
const BASELINE_DAILY_WAGE_REFERENCE = 1400;

const RANGE_SPREAD = 0.1; // ±%10

/** Türkiye'deki yüksek enflasyon ortamını hesaba katan olası üst senaryo payı — garanti değil, tahmindir. */
const INFLATION_SCENARIO_BUFFER = 0.2; // +%20

interface ReferenceWageRow {
  averageAmount: number | null;
  sampleSize: number;
}

@Injectable()
export class CostEstimatorService {
  constructor(private prisma: PrismaService) {}

  private async getLiveWageRatio(city: string): Promise<{ ratio: number; usedLiveData: boolean; sampleSize: number; average: number | null }> {
    const since = new Date();
    since.setMonth(since.getMonth() - 6);

    const [row] = await this.prisma.$queryRaw<ReferenceWageRow[]>`
      SELECT
        AVG(amount)::float as "averageAmount",
        COUNT(*)::int as "sampleSize"
      FROM wage_submissions
      WHERE "createdAt" >= ${since}
        AND "subjectType" = 'INDIVIDUAL'
        AND "submissionType" = 'ACTUAL'
        AND "tradeCategory" = ${REFERENCE_TRADE_CATEGORY}
        AND city = ${city}
    `;

    if (!row || row.sampleSize < WAGE_INDEX_MIN_SAMPLE_SIZE || row.averageAmount === null) {
      return { ratio: 1, usedLiveData: false, sampleSize: row?.sampleSize ?? 0, average: null };
    }

    const rawRatio = row.averageAmount / BASELINE_DAILY_WAGE_REFERENCE;
    // Aşırı uç/az örneklemli sapmaların tahmini bozmaması için makul bir aralıkta tutuyoruz.
    const ratio = Math.min(2, Math.max(0.5, rawRatio));
    return { ratio, usedLiveData: true, sampleSize: row.sampleSize, average: Math.round(row.averageAmount) };
  }

  private getScopeMultiplier(scope: ConstructionScope): number {
    switch (scope) {
      case "ROUGH":
        return ROUGH_CONSTRUCTION_SHARE;
      case "FINISHING":
        return FINISHING_SHARE;
      case "BOTH":
      default:
        return 1;
    }
  }

  async estimate(dto: CostEstimateDto): Promise<CostEstimateResult> {
    const {
      city,
      constructionScope,
      projectType,
      commercialType,
      blockCount,
      landArea,
      footprintArea,
      basementFloorCount,
      residentialArea,
      commercialArea,
      commonArea,
      retainingWallArea,
      poolArea,
    } = dto;
    const openLandArea = Math.max(landArea - footprintArea, 0);

    const totalArea = residentialArea + commercialArea + commonArea + retainingWallArea + poolArea;
    if (totalArea <= 0) {
      throw new BadRequestException("En az bir alan için değer girilmeli");
    }

    const cityMultiplier = CITY_MULTIPLIERS[city] ?? 1;
    const { ratio: wageRatio, usedLiveData, sampleSize, average } = await this.getLiveWageRatio(city);
    const wageAdjustment = 1 + (wageRatio - 1) * (LABOR_SHARE_PERCENT / 100);

    const costPerSqm = BASE_COST_PER_SQM * cityMultiplier * wageAdjustment;
    // Ticari seçiliyken konut çarpanı devre dışı, konut tiplerinden biri seçiliyken ticari çarpanı devre dışı — mixed-use girişlerde taraflı çarpan uygulanmaz.
    const residentialMultiplier = projectType === "COMMERCIAL" ? 1 : PROJECT_TYPE_MULTIPLIERS[projectType];
    const commercialMultiplier = projectType === "COMMERCIAL" ? COMMERCIAL_TYPE_MULTIPLIERS[commercialType] : 1;

    const residentialCost = residentialArea * costPerSqm * residentialMultiplier;
    const commercialCost = commercialArea * costPerSqm * commercialMultiplier;
    const commonAreaCost = commonArea * COMMON_AREA_FACTOR * costPerSqm;
    const retainingWallCost = retainingWallArea * RETAINING_WALL_COST_PER_SQM * cityMultiplier;
    const poolCost = poolArea * costPerSqm;
    const blockCost = blockCount * BLOCK_OVERHEAD_COST * cityMultiplier;

    const fullPointEstimate = residentialCost + commercialCost + commonAreaCost + retainingWallCost + poolCost + blockCost;
    const scopeMultiplier = this.getScopeMultiplier(constructionScope);
    const totalPointEstimate = fullPointEstimate * scopeMultiplier;
    const totalCostMin = Math.round(totalPointEstimate * (1 - RANGE_SPREAD));
    const totalCostMax = Math.round(totalPointEstimate * (1 + RANGE_SPREAD));
    const inflationScenarioCost = Math.round(totalCostMax * (1 + INFLATION_SCENARIO_BUFFER));
    const averageUnitPrice = totalArea > 0 ? Math.round(totalPointEstimate / totalArea) : 0;

    // İnce işçilik kapsamında donatı/beton dökülmez — bu kalemler yalnızca kaba işçilik içeren senaryolarda anlamlıdır.
    const includesStructuralMaterials = constructionScope !== "FINISHING";
    const steelTons = includesStructuralMaterials ? Math.round(((totalArea * STEEL_KG_PER_SQM) / 1000) * 10) / 10 : 0;
    const steelCost = Math.round(steelTons * STEEL_PRICE_PER_TON * cityMultiplier);
    const concreteVolume = includesStructuralMaterials ? Math.round(totalArea * CONCRETE_M3_PER_SQM * 10) / 10 : 0;
    const concreteCost = Math.round(concreteVolume * CONCRETE_PRICE_PER_M3 * cityMultiplier);

    // Hafriyat/temel kaba işçiliğe ait bir kalemdir — ince işçilik tek başına seçiliyse anlamsızdır.
    const excavationDepth = EXCAVATION_BASE_DEPTH_METERS + basementFloorCount * BASEMENT_FLOOR_DEPTH_METERS;
    const excavationVolume = includesStructuralMaterials ? Math.round(footprintArea * excavationDepth * 10) / 10 : 0;
    const excavationCost = Math.round(excavationVolume * EXCAVATION_COST_PER_M3 * cityMultiplier);
    // Çevre düzenlemesi/peyzaj ise tamamlama (ince iş) aşamasında yapılır — kaba işçilik tek başına seçiliyse anlamsızdır.
    const landscapingCost = constructionScope !== "ROUGH"
      ? Math.round(openLandArea * LANDSCAPING_COST_PER_SQM * cityMultiplier)
      : 0;

    return {
      city,
      constructionScope,
      projectType,
      commercialType,
      blockCount,
      landArea,
      footprintArea,
      basementFloorCount,
      openLandArea,
      residentialArea,
      commercialArea,
      commonArea,
      retainingWallArea,
      poolArea,
      residentialCost: Math.round(residentialCost),
      commercialCost: Math.round(commercialCost),
      commonAreaCost: Math.round(commonAreaCost),
      retainingWallCost: Math.round(retainingWallCost),
      poolCost: Math.round(poolCost),
      blockCost: Math.round(blockCost),
      totalArea,
      totalCostMin,
      totalCostMax,
      averageUnitPrice,
      steelTons,
      steelCost,
      concreteVolume,
      concreteCost,
      excavationVolume,
      excavationCost,
      landscapingCost,
      inflationScenarioCost,
      laborSharePercent: LABOR_SHARE_PERCENT,
      materialSharePercent: MATERIAL_SHARE_PERCENT,
      usedLiveWageData: usedLiveData,
      liveWageSampleSize: sampleSize,
      liveWageAverage: average,
    };
  }

  /// Bu araçta kaydetme eylemi doğrudan arşivlemektir — ayrı bir
  /// "kaydedilmemiş" liste yok. Sonuç, istemcinin gönderdiği değil,
  /// sunucunun o an yeniden hesapladığı değerdir (güvenilir kaynak).
  async saveEstimate(user: RequestUser, dto: SaveCostEstimateDto) {
    const { projectName, ...input } = dto;
    const result = await this.estimate(input);
    return this.prisma.costEstimate.create({
      data: {
        ownerId: user.id,
        projectName,
        input: input as unknown as Prisma.InputJsonValue,
        result: result as unknown as Prisma.InputJsonValue,
      },
    });
  }

  async updateEstimate(user: RequestUser, estimateId: string, dto: SaveCostEstimateDto) {
    await this.getOwnedEstimate(user, estimateId);
    const { projectName, ...input } = dto;
    const result = await this.estimate(input);
    return this.prisma.costEstimate.update({
      where: { id: estimateId },
      data: {
        projectName,
        input: input as unknown as Prisma.InputJsonValue,
        result: result as unknown as Prisma.InputJsonValue,
      },
    });
  }

  async listEstimates(user: RequestUser) {
    return this.prisma.costEstimate.findMany({
      where: { ownerId: user.id },
      orderBy: { createdAt: "desc" },
      take: 200,
      select: { id: true, projectName: true, result: true, createdAt: true },
    });
  }

  async getEstimate(user: RequestUser, estimateId: string) {
    return this.getOwnedEstimate(user, estimateId);
  }

  async deleteEstimate(user: RequestUser, estimateId: string) {
    await this.getOwnedEstimate(user, estimateId);
    await this.prisma.costEstimate.delete({ where: { id: estimateId } });
    return { success: true };
  }

  private async getOwnedEstimate(user: RequestUser, estimateId: string) {
    const estimate = await this.prisma.costEstimate.findUnique({ where: { id: estimateId } });
    if (!estimate) throw new NotFoundException("Maliyet hesabı bulunamadı");
    if (estimate.ownerId !== user.id) throw new ForbiddenException("Bu kayda erişim yetkiniz yok");
    return estimate;
  }
}
