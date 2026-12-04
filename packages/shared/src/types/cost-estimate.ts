export interface CostEstimateInput {
  city: string;
  /** Projedeki bina/blok sayısı — her ek blok kendi yangın merdiveni, personel merdiveni ve asansörünü gerektirir. */
  blockCount: number;
  /** Daire (konut) alanı (m²). */
  residentialArea: number;
  /** Dükkan (ticari) alanı (m²). */
  commercialArea: number;
  /** Ortak alanlar (merdiven, lobi vb.) (m²). */
  commonArea: number;
  /** İstinat duvarı alanı (m²) — eğimli arazi/bodrum kazısı olan projelerde. */
  retainingWallArea: number;
  /** Havuz alanı (m²). */
  poolArea: number;
}

export interface CostEstimateResult {
  city: string;
  blockCount: number;
  residentialArea: number;
  commercialArea: number;
  commonArea: number;
  retainingWallArea: number;
  poolArea: number;
  /** Her alan kaleminin kendi maliyeti (TL) — form satırlarının yanında gösterilir. */
  residentialCost: number;
  commercialCost: number;
  commonAreaCost: number;
  retainingWallCost: number;
  poolCost: number;
  /** Blok sayısının getirdiği yangın merdiveni + personel merdiveni + asansör toplam maliyeti (TL). */
  blockCost: number;
  /** Tüm alan kalemlerinin toplamı (m²). */
  totalArea: number;
  /** Tüm bileşenler dahil toplam tahmini maliyet aralığı (TL). */
  totalCostMin: number;
  totalCostMax: number;
  /** Toplam maliyetin toplam alana bölünmüş hali (TL/m²) — projenin ortalama birim fiyatı. */
  averageUnitPrice: number;
  /** Türkiye'deki yüksek enflasyon ortamını hesaba katan, olası üst senaryo maliyeti (TL). Bir tahmindir, garanti değildir. */
  inflationScenarioCost: number;
  laborSharePercent: number;
  materialSharePercent: number;
  /** Platformun kendi Ücret Endeksi'nden bu şehir için yeterli veri bulunup işçilik payına yansıtıldıysa true. */
  usedLiveWageData: boolean;
  liveWageSampleSize: number;
  liveWageAverage: number | null;
}
