export type HousingType = "RESIDENTIAL" | "VILLA" | "COMMERCIAL";

/** Bir projedeki tek bir birim satırı — aynı projede birden fazla tip bir arada olabilir. */
export interface ResidentialUnit {
  housingType: HousingType;
  /** Bu tipin toplam alanı (m²). */
  area: number;
}

export interface CostEstimateInput {
  city: string;
  /** Projedeki tip/alan dağılımı (konut, villa, ticari) — en az bir satır. */
  residentialUnits: ResidentialUnit[];
  /** Ortak alanlar (merdiven, lobi vb.) (m²). */
  commonArea: number;
  /** İstinat duvarı alanı (m²) — eğimli arazi/bodrum kazısı olan projelerde. */
  retainingWallArea: number;
  floorCount: number;
  openParkingArea: number;
  hasPool: boolean;
}

export interface CostEstimateResult {
  city: string;
  /** Tüm residentialUnits satırlarının toplam alanı (m²). */
  unitsArea: number;
  commonArea: number;
  retainingWallArea: number;
  floorCount: number;
  openParkingArea: number;
  hasPool: boolean;
  /** Ağırlıklı ortalama m² maliyet aralığı (TL). */
  costPerSquareMeterMin: number;
  costPerSquareMeterMax: number;
  /** Tüm bileşenler (birimler + ortak + istinat + otopark + havuz) dahil toplam tahmini maliyet aralığı (TL). */
  totalCostMin: number;
  totalCostMax: number;
  laborSharePercent: number;
  materialSharePercent: number;
  /** Platformun kendi Ücret Endeksi'nden bu şehir için yeterli veri bulunup işçilik payına yansıtıldıysa true. */
  usedLiveWageData: boolean;
  liveWageSampleSize: number;
  liveWageAverage: number | null;
}
