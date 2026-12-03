export type HousingType = "STUDIO" | "ONE_PLUS_ONE" | "TWO_PLUS_ONE" | "THREE_PLUS_ONE" | "FOUR_PLUS_ONE" | "VILLA";

export interface CostEstimateInput {
  city: string;
  /** Daire Alanı'nın hangi daire tipine göre fiyatlandırılacağı. */
  housingType: HousingType;
  /** Konut (daire) alanı (m²) — ticari alanla aynı projede birlikte bulunabilir. */
  residentialArea: number;
  /** Ticari/dükkan alanı (m²). */
  commercialArea: number;
  /** Ortak alanlar (merdiven, lobi vb.) (m²). */
  commonArea: number;
  /** İstinat duvarı alanı (m²) — eğimli arazi/bodrum kazısı olan projelerde. */
  retainingWallArea: number;
  floorCount: number;
  openParkingArea: number;
  closedParkingArea: number;
  hasPool: boolean;
}

export interface CostEstimateResult {
  city: string;
  housingType: HousingType;
  residentialArea: number;
  commercialArea: number;
  commonArea: number;
  retainingWallArea: number;
  floorCount: number;
  openParkingArea: number;
  closedParkingArea: number;
  hasPool: boolean;
  /** Baz alınan m² maliyet aralığı (TL) — konut alanı için. */
  costPerSquareMeterMin: number;
  costPerSquareMeterMax: number;
  /** Tüm bileşenler (konut + ticari + ortak + istinat + otopark + havuz) dahil toplam tahmini maliyet aralığı (TL). */
  totalCostMin: number;
  totalCostMax: number;
  laborSharePercent: number;
  materialSharePercent: number;
  /** Platformun kendi Ücret Endeksi'nden bu şehir için yeterli veri bulunup işçilik payına yansıtıldıysa true. */
  usedLiveWageData: boolean;
  liveWageSampleSize: number;
  liveWageAverage: number | null;
}
