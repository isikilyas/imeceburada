import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { CostEstimateQueryDto } from "./dto/cost-estimate-query.dto";
import { CostEstimateResult, WAGE_INDEX_MIN_SAMPLE_SIZE } from "@imeceburada/shared";

/** Genel inşaat işçiliğini temsil eden referans meslek — canlı ücret verisiyle karşılaştırma için kullanılır. */
const REFERENCE_TRADE_CATEGORY = "INSAAT_ISCISI";

/** 2026 Türkiye için kaba baz m² maliyeti (TL), orta kalite işçilik+malzeme dahil. */
const BASE_COST_PER_SQM: Record<string, number> = {
  STUDIO: 15000,
  ONE_PLUS_ONE: 16000,
  TWO_PLUS_ONE: 17000,
  THREE_PLUS_ONE: 18500,
  FOUR_PLUS_ONE: 20500,
  VILLA: 23000,
};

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

const PARKING_FLAT_COST: Record<string, number> = {
  NONE: 0,
  OPEN: 50_000,
  CLOSED: 150_000,
};

const LABOR_SHARE_PERCENT = 35;
const MATERIAL_SHARE_PERCENT = 65;

/** Ulusal ortalama günlük inşaat işçiliği referansı (TL) — canlı veriyle oranlama için baz alınır. */
const BASELINE_DAILY_WAGE_REFERENCE = 1400;

const RANGE_SPREAD = 0.1; // ±%10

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

  async estimate(query: CostEstimateQueryDto): Promise<CostEstimateResult> {
    const { city, housingType, usableArea, commonArea, parkingType } = query;
    const baseCost = BASE_COST_PER_SQM[housingType];
    const cityMultiplier = CITY_MULTIPLIERS[city] ?? 1;
    const { ratio: wageRatio, usedLiveData, sampleSize, average } = await this.getLiveWageRatio(city);

    const adjustedCostPerSqm = baseCost * cityMultiplier * (1 + (wageRatio - 1) * (LABOR_SHARE_PERCENT / 100));

    const costPerSquareMeterMin = Math.round(adjustedCostPerSqm * (1 - RANGE_SPREAD));
    const costPerSquareMeterMax = Math.round(adjustedCostPerSqm * (1 + RANGE_SPREAD));

    const weightedArea = usableArea + commonArea * COMMON_AREA_FACTOR;
    const parkingCost = PARKING_FLAT_COST[parkingType];

    const totalCostMin = Math.round(weightedArea * costPerSquareMeterMin + parkingCost * (1 - RANGE_SPREAD));
    const totalCostMax = Math.round(weightedArea * costPerSquareMeterMax + parkingCost * (1 + RANGE_SPREAD));

    return {
      city,
      housingType,
      parkingType,
      usableArea,
      commonArea,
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
