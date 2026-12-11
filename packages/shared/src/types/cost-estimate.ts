export const CONSTRUCTION_SCOPE_VALUES = ["ROUGH", "FINISHING", "BOTH"] as const;
export type ConstructionScope = (typeof CONSTRUCTION_SCOPE_VALUES)[number];

export const PROJECT_TYPE_VALUES = ["APARTMENT", "VILLA", "DETACHED_HOUSE", "COMMERCIAL"] as const;
export type ProjectType = (typeof PROJECT_TYPE_VALUES)[number];

export const COMMERCIAL_TYPE_VALUES = ["SHOP", "OFFICE", "WAREHOUSE", "FACTORY", "OTHER"] as const;
export type CommercialType = (typeof COMMERCIAL_TYPE_VALUES)[number];

export interface CostEstimateInput {
  city: string;
  /** Hesaplamanın kaba işçilik, ince işçilik veya ikisini birden mi kapsadığı. */
  constructionScope: ConstructionScope;
  /** Proje tipi (daire, villa, müstakil ev veya ticari alan) — birim maliyeti bu tipe göre değişir. */
  projectType: ProjectType;
  /** Proje tipi "COMMERCIAL" ise ticari alanın türü (dükkan, ofis, depo, fabrika, diğer). */
  commercialType: CommercialType;
  /** Projedeki bina/blok sayısı — her ek blok kendi yangın merdiveni, personel merdiveni ve asansörünü gerektirir. */
  blockCount: number;
  /** Arsanın toplam yüzölçümü (m²) — binanın kendisi değil, projenin üzerine inşa edildiği arazi. */
  landArea: number;
  /** Binanın arsaya oturduğu taban alanı (m²) — toplam inşaat alanından (katlar toplamından) farklıdır; hafriyat/temel maliyetini belirler. */
  footprintArea: number;
  /** Projedeki bodrum kat sayısı — hafriyat derinliğini (ve dolayısıyla hacmini) belirler. */
  basementFloorCount: number;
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
  constructionScope: ConstructionScope;
  projectType: ProjectType;
  commercialType: CommercialType;
  blockCount: number;
  landArea: number;
  footprintArea: number;
  basementFloorCount: number;
  /** Arsadan bina tabanının kapladığı alan çıkarıldığında kalan açık/peyzaj alanı (m²). */
  openLandArea: number;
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
  /** Tahmini demir (donatı) ihtiyacı (ton) ve karşılık gelen maliyeti (TL) — kaba işçilik kapsam dışındaysa 0. */
  steelTons: number;
  steelCost: number;
  /** Tahmini hazır beton ihtiyacı (m³) ve karşılık gelen maliyeti (TL) — kaba işçilik kapsam dışındaysa 0. */
  concreteVolume: number;
  concreteCost: number;
  /** Oturum alanına göre tahmini hafriyat hacmi (m³) ve karşılık gelen hafriyat+temel maliyeti (TL) — kaba işçilik kapsam dışındaysa 0. */
  excavationVolume: number;
  excavationCost: number;
  /** Açık/peyzaj alanına göre tahmini çevre düzenleme maliyeti (TL) — kaba işçilik tek başına seçiliyse 0 (bu bir ince iş/tamamlama kalemidir). */
  landscapingCost: number;
  /** Türkiye'deki yüksek enflasyon ortamını hesaba katan, olası üst senaryo maliyeti (TL). Bir tahmindir, garanti değildir. */
  inflationScenarioCost: number;
  laborSharePercent: number;
  materialSharePercent: number;
  /** Platformun kendi Ücret Endeksi'nden bu şehir için yeterli veri bulunup işçilik payına yansıtıldıysa true. */
  usedLiveWageData: boolean;
  liveWageSampleSize: number;
  liveWageAverage: number | null;
}

export interface CostEstimateRecordDto {
  id: string;
  projectName: string;
  result: CostEstimateResult;
  createdAt: string;
}

export interface CostEstimateDetailDto extends CostEstimateRecordDto {
  input: CostEstimateInput;
  updatedAt: string;
}
