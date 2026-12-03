export type HousingType = "STUDIO" | "ONE_PLUS_ONE" | "TWO_PLUS_ONE" | "THREE_PLUS_ONE" | "FOUR_PLUS_ONE" | "VILLA";

export type ParkingType = "NONE" | "OPEN" | "CLOSED";

export interface CostEstimateInput {
  city: string;
  housingType: HousingType;
  /** Bağımsız bölümün kullanım alanı (m²). */
  usableArea: number;
  /** Binanın ortak alanları (merdiven, lobi, vb.) içindeki payı (m²). */
  commonArea: number;
  parkingType: ParkingType;
}

export interface CostEstimateResult {
  city: string;
  housingType: HousingType;
  parkingType: ParkingType;
  usableArea: number;
  commonArea: number;
  /** Baz alınan m² maliyet aralığı (TL), şehir çarpanı uygulanmış halde. */
  costPerSquareMeterMin: number;
  costPerSquareMeterMax: number;
  /** Kullanım alanı + ortak alan + otopark toplamına göre hesaplanan toplam maliyet aralığı (TL). */
  totalCostMin: number;
  totalCostMax: number;
  laborSharePercent: number;
  materialSharePercent: number;
  /** Platformun kendi Ücret Endeksi'nden bu şehir için yeterli veri bulunup işçilik payına yansıtıldıysa true. */
  usedLiveWageData: boolean;
  liveWageSampleSize: number;
  liveWageAverage: number | null;
}
