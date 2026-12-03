export interface CostEstimateInput {
  city: string;
  /** Toplam daire alanı (m²). */
  residentialArea: number;
  /** Ortak alanlar (merdiven, lobi vb.) (m²). */
  commonArea: number;
  /** İstinat duvarı alanı (m²) — eğimli arazi/bodrum kazısı olan projelerde. */
  retainingWallArea: number;
  openParkingArea: number;
  hasPool: boolean;
}

export interface CostEstimateResult {
  city: string;
  residentialArea: number;
  commonArea: number;
  retainingWallArea: number;
  openParkingArea: number;
  hasPool: boolean;
  /** Ağırlıklı ortalama m² maliyet aralığı (TL). */
  costPerSquareMeterMin: number;
  costPerSquareMeterMax: number;
  /** Tüm bileşenler (daire + ortak + istinat + otopark + havuz) dahil toplam tahmini maliyet aralığı (TL). */
  totalCostMin: number;
  totalCostMax: number;
  laborSharePercent: number;
  materialSharePercent: number;
  /** Platformun kendi Ücret Endeksi'nden bu şehir için yeterli veri bulunup işçilik payına yansıtıldıysa true. */
  usedLiveWageData: boolean;
  liveWageSampleSize: number;
  liveWageAverage: number | null;
}
