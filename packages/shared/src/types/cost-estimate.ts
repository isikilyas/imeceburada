export type HousingType = "STUDIO" | "ONE_PLUS_ONE" | "TWO_PLUS_ONE" | "THREE_PLUS_ONE" | "FOUR_PLUS_ONE" | "VILLA";

/** Bir projedeki tek bir daire tipi satırı — aynı projede birden fazla daire tipi bir arada olabilir. */
export interface ResidentialUnit {
  housingType: HousingType;
  /** Bu daire tipinin toplam alanı (m²). */
  area: number;
}

export interface CostEstimateInput {
  city: string;
  /** Projedeki daire tipi/alan dağılımı — en az bir satır, ya da hiç konut yoksa boş dizi. */
  residentialUnits: ResidentialUnit[];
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
  /** Tüm residentialUnits satırlarının toplam alanı (m²). */
  residentialArea: number;
  commercialArea: number;
  commonArea: number;
  retainingWallArea: number;
  floorCount: number;
  openParkingArea: number;
  closedParkingArea: number;
  hasPool: boolean;
  /** Konut alanının ağırlıklı ortalama m² maliyet aralığı (TL). */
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
