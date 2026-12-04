import { BadRequestException, Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { CostEstimateDto } from "./dto/cost-estimate.dto";
import { CostEstimateResult, WAGE_INDEX_MIN_SAMPLE_SIZE } from "@imeceburada/shared";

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

  async estimate(dto: CostEstimateDto): Promise<CostEstimateResult> {
    const { city, blockCount, residentialArea, commercialArea, commonArea, retainingWallArea, poolArea } = dto;

    const totalArea = residentialArea + commercialArea + commonArea + retainingWallArea + poolArea;
    if (totalArea <= 0) {
      throw new BadRequestException("En az bir alan için değer girilmeli");
    }

    const cityMultiplier = CITY_MULTIPLIERS[city] ?? 1;
    const { ratio: wageRatio, usedLiveData, sampleSize, average } = await this.getLiveWageRatio(city);
    const wageAdjustment = 1 + (wageRatio - 1) * (LABOR_SHARE_PERCENT / 100);

    const costPerSqm = BASE_COST_PER_SQM * cityMultiplier * wageAdjustment;

    const residentialCost = residentialArea * costPerSqm;
    const commercialCost = commercialArea * costPerSqm;
    const commonAreaCost = commonArea * COMMON_AREA_FACTOR * costPerSqm;
    const retainingWallCost = retainingWallArea * RETAINING_WALL_COST_PER_SQM * cityMultiplier;
    const poolCost = poolArea * costPerSqm;
    const blockCost = blockCount * BLOCK_OVERHEAD_COST * cityMultiplier;

    const totalPointEstimate = residentialCost + commercialCost + commonAreaCost + retainingWallCost + poolCost + blockCost;
    const totalCostMin = Math.round(totalPointEstimate * (1 - RANGE_SPREAD));
    const totalCostMax = Math.round(totalPointEstimate * (1 + RANGE_SPREAD));
    const inflationScenarioCost = Math.round(totalCostMax * (1 + INFLATION_SCENARIO_BUFFER));
    const averageUnitPrice = totalArea > 0 ? Math.round(totalPointEstimate / totalArea) : 0;

    return {
      city,
      blockCount,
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
      inflationScenarioCost,
      laborSharePercent: LABOR_SHARE_PERCENT,
      materialSharePercent: MATERIAL_SHARE_PERCENT,
      usedLiveWageData: usedLiveData,
      liveWageSampleSize: sampleSize,
      liveWageAverage: average,
    };
  }
}
