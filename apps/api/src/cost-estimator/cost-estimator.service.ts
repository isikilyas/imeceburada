import { BadRequestException, Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { CostEstimateDto } from "./dto/cost-estimate.dto";
import { CostEstimateResult, HousingType, WAGE_INDEX_MIN_SAMPLE_SIZE } from "@imeceburada/shared";

/** Genel inşaat işçiliğini temsil eden referans meslek — canlı ücret verisiyle karşılaştırma için kullanılır. */
const REFERENCE_TRADE_CATEGORY = "INSAAT_ISCISI";

/** 2026 Türkiye için kaba baz m² maliyeti (TL), orta kalite işçilik+malzeme dahil — konut alanı için. */
const RESIDENTIAL_BASE_COST_PER_SQM: Record<HousingType, number> = {
  STUDIO: 15000,
  ONE_PLUS_ONE: 16000,
  TWO_PLUS_ONE: 17000,
  THREE_PLUS_ONE: 18500,
  FOUR_PLUS_ONE: 20500,
  VILLA: 23000,
};

const COMMERCIAL_BASE_COST_PER_SQM = 17000;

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

/** İstinat duvarları hafriyat + betonarme + su yalıtımı gerektirdiğinden normal m² maliyetinden belirgin yüksektir. */
const RETAINING_WALL_COST_PER_SQM = 12000;
const OPEN_PARKING_COST_PER_SQM = 2000;
const CLOSED_PARKING_COST_PER_SQM = 9000;
const POOL_FLAT_COST = 400_000;

const LABOR_SHARE_PERCENT = 35;
const MATERIAL_SHARE_PERCENT = 65;

/** Ulusal ortalama günlük inşaat işçiliği referansı (TL) — canlı veriyle oranlama için baz alınır. */
const BASELINE_DAILY_WAGE_REFERENCE = 1400;

const RANGE_SPREAD = 0.1; // ±%10

interface ReferenceWageRow {
  averageAmount: number | null;
  sampleSize: number;
}

/** Kat sayısı arttıkça temel/strüktür/asansör maliyeti m² başına artar. */
function floorMultiplier(floorCount: number): number {
  if (floorCount <= 4) return 1;
  if (floorCount <= 8) return 1.05;
  if (floorCount <= 15) return 1.12;
  return 1.2;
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

  async estimate(dto: CostEstimateDto): Promise<CostEstimateResult> {
    const { city, residentialUnits, commercialArea, commonArea, retainingWallArea, floorCount, openParkingArea, closedParkingArea, hasPool } = dto;

    const residentialArea = residentialUnits.reduce((sum, u) => sum + u.area, 0);
    if (residentialArea <= 0 && commercialArea <= 0) {
      throw new BadRequestException("Konut veya ticari alandan en az biri 0'dan büyük olmalı");
    }

    const cityMultiplier = CITY_MULTIPLIERS[city] ?? 1;
    const { ratio: wageRatio, usedLiveData, sampleSize, average } = await this.getLiveWageRatio(city);
    const wageAdjustment = 1 + (wageRatio - 1) * (LABOR_SHARE_PERCENT / 100);
    const fMultiplier = floorMultiplier(floorCount);

    const adjustedCommercialCostPerSqm = COMMERCIAL_BASE_COST_PER_SQM * cityMultiplier * fMultiplier * wageAdjustment;

    // Her daire tipi kendi birim maliyetiyle hesaplanır, sonra toplanır — tek bir
    // "ortalama" tipe indirgenmez, bu yüzden karma tip projelerde de isabetli kalır.
    const residentialCost = residentialUnits.reduce((sum, unit) => {
      const perSqm = RESIDENTIAL_BASE_COST_PER_SQM[unit.housingType] * cityMultiplier * fMultiplier * wageAdjustment;
      return sum + unit.area * perSqm;
    }, 0);

    const weightedResidentialCostPerSqm = residentialArea > 0 ? residentialCost / residentialArea : adjustedCommercialCostPerSqm;
    const costPerSquareMeterMin = Math.round(weightedResidentialCostPerSqm * (1 - RANGE_SPREAD));
    const costPerSquareMeterMax = Math.round(weightedResidentialCostPerSqm * (1 + RANGE_SPREAD));

    // Ortak alan, hangi kullanım baskınsa onun ağırlıklı birim maliyetiyle fiyatlandırılır.
    const dominantCostPerSqm = residentialArea >= commercialArea ? weightedResidentialCostPerSqm : adjustedCommercialCostPerSqm;

    const commercialCost = commercialArea * adjustedCommercialCostPerSqm;
    const commonAreaCost = commonArea * COMMON_AREA_FACTOR * dominantCostPerSqm;
    const retainingWallCost = retainingWallArea * RETAINING_WALL_COST_PER_SQM * cityMultiplier;
    const parkingCost =
      openParkingArea * OPEN_PARKING_COST_PER_SQM * cityMultiplier + closedParkingArea * CLOSED_PARKING_COST_PER_SQM * cityMultiplier;
    const poolCost = hasPool ? POOL_FLAT_COST * cityMultiplier : 0;

    const totalPointEstimate = residentialCost + commercialCost + commonAreaCost + retainingWallCost + parkingCost + poolCost;
    const totalCostMin = Math.round(totalPointEstimate * (1 - RANGE_SPREAD));
    const totalCostMax = Math.round(totalPointEstimate * (1 + RANGE_SPREAD));

    return {
      city,
      residentialArea,
      commercialArea,
      commonArea,
      retainingWallArea,
      floorCount,
      openParkingArea,
      closedParkingArea,
      hasPool,
      costPerSquareMeterMin,
      costPerSquareMeterMax,
      totalCostMin,
      totalCostMax,
      laborSharePercent: LABOR_SHARE_PERCENT,
      materialSharePercent: MATERIAL_SHARE_PERCENT,
      usedLiveWageData: usedLiveData,
      liveWageSampleSize: sampleSize,
      liveWageAverage: average,
    };
  }
}
