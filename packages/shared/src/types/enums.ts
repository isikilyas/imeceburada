export type UserRole = "CANDIDATE" | "COMPANY" | "SUPPLIER" | "SUBCONTRACTOR" | "ADMIN";

/**
 * Kayıt ekranındaki "Üyelik Türünü Seçin" adımının 10 bağımsız üyelik türü.
 * Her biri tek bir UserRole'e bağlanır (bkz. ACCOUNT_CATEGORIES'teki legacyRole) —
 * tablo/izin yapısı hâlâ UserRole'e göre işliyor, bu sadece o rolün hangi
 * alt-türü olduğunu ayırt eder (kayıt alanları, panel metni, taksonomi
 * varsayılanları ve arama filtreleri için).
 */
export type AccountCategory =
  | "ANA_FIRMA"
  | "BIREYSEL_IS_VEREN"
  | "TASERON"
  | "HAFRIYAT_NAKLIYE"
  | "PROJE_MUHENDISLIK"
  | "ISG_DENETIM"
  | "PEYZAJ"
  | "USTA_KALFA"
  | "TEKNIK_KADRO"
  | "TEDARIKCI";

export type EmploymentType = "FULL_TIME" | "PART_TIME" | "DAILY" | "SALARIED" | "CONTRACT";

export type JobStatus = "ACTIVE" | "CLOSED";

export type ApplicationStatus = "PENDING" | "REVIEWED" | "ACCEPTED" | "REJECTED";

export type WagePeriod = "DAILY" | "MONTHLY" | "HOURLY";

/** Adayın Hesabım panelinde belirttiği maaş beklentisinin hangi birime göre olduğu. */
export type ExpectedRatePeriod =
  | "DAILY"
  | "HOURLY"
  | "MONTHLY"
  | "PER_SQUARE_METER"
  | "PER_LINEAR_METER"
  | "LUMP_SUM";

export const EXPECTED_RATE_PERIODS: { value: ExpectedRatePeriod; label: string }[] = [
  { value: "DAILY", label: "Yevmiye" },
  { value: "HOURLY", label: "Saatlik" },
  { value: "MONTHLY", label: "Maaş" },
  { value: "PER_SQUARE_METER", label: "Metrekare" },
  { value: "PER_LINEAR_METER", label: "Metretül" },
  { value: "LUMP_SUM", label: "Götürü / Proje Bazı" },
];

/** Bir fiyat/ücret gönderiminin gerçekten ödenen bir tutarı mı yoksa bir teklif/beklentiyi mi yansıttığı. */
export type PriceSubmissionType = "ACTUAL" | "OFFER";

export const PRICE_SUBMISSION_TYPES: { value: PriceSubmissionType; label: string }[] = [
  { value: "ACTUAL", label: "Gerçekleşen / Ödenen" },
  { value: "OFFER", label: "Teklif / Beklenti" },
];

/** Yevmiye/Maaş Bilgisi Paylaş formunda bildirilen ücretin kime ait olduğu. */
export type WageSubjectType = "INDIVIDUAL" | "TEAM" | "EQUIPMENT";

export const WAGE_SUBJECT_TYPES: { value: WageSubjectType; label: string }[] = [
  { value: "INDIVIDUAL", label: "Kişi" },
  { value: "TEAM", label: "Ekip" },
  { value: "EQUIPMENT", label: "Ekipman" },
];

export type ExperienceLevel = "JUNIOR" | "MID" | "SENIOR";

/** Adayın şu an iş kabul edip etmediği — dizinde ve WhatsApp iletişim butonunda kullanılır. */
export type AvailabilityStatus = "AVAILABLE" | "BUSY";

export const AVAILABILITY_STATUSES: { value: AvailabilityStatus; label: string }[] = [
  { value: "AVAILABLE", label: "Müsaitim" },
  { value: "BUSY", label: "Şu An Çalışıyorum" },
];

export const EXPERIENCE_LEVELS: { value: ExperienceLevel; label: string }[] = [
  { value: "JUNIOR", label: "0-2 yıl" },
  { value: "MID", label: "3-6 yıl" },
  { value: "SENIOR", label: "7+ yıl" },
];

export const EMPLOYMENT_TYPES: { value: EmploymentType; label: string }[] = [
  { value: "FULL_TIME", label: "Tam Zamanlı" },
  { value: "PART_TIME", label: "Yarı Zamanlı" },
  { value: "DAILY", label: "Yevmiyeli" },
  { value: "SALARIED", label: "Maaşlı" },
  { value: "CONTRACT", label: "Sözleşmeli / Proje Bazlı" },
];

export const WAGE_PERIODS: { value: WagePeriod; label: string }[] = [
  { value: "DAILY", label: "Günlük" },
  { value: "MONTHLY", label: "Aylık" },
  { value: "HOURLY", label: "Saatlik" },
];

export type EquipmentStatus = "AVAILABLE" | "RENTED" | "SOLD" | "INACTIVE";

export const EQUIPMENT_STATUSES: { value: EquipmentStatus; label: string }[] = [
  { value: "AVAILABLE", label: "Müsait" },
  { value: "RENTED", label: "Kirada" },
  { value: "SOLD", label: "Satıldı" },
  { value: "INACTIVE", label: "Pasif" },
];

/** Ekipman ilanının kiralık mı yoksa satılık mı olduğu — fiyat alanları ve durum etiketleri buna göre değişir. */
export type EquipmentListingType = "RENT" | "SALE";

export const EQUIPMENT_LISTING_TYPES: { value: EquipmentListingType; label: string }[] = [
  { value: "RENT", label: "Kiralık" },
  { value: "SALE", label: "Satılık" },
];

export type SiteRequestType = "WORKER" | "EQUIPMENT" | "SUBCONTRACTOR" | "MATERIAL";

export const SITE_REQUEST_TYPES: { value: SiteRequestType; label: string }[] = [
  { value: "WORKER", label: "Usta / İşçi" },
  { value: "EQUIPMENT", label: "İş Makinesi" },
  { value: "SUBCONTRACTOR", label: "Taşeron" },
  { value: "MATERIAL", label: "Malzeme" },
];

export type SiteRequestStatus = "OPEN" | "CLOSED";

export type SiteRequestResponseStatus = "PENDING" | "ACCEPTED" | "REJECTED";

export type WorkPreference =
  | "DAILY"
  | "DAY_WAGE"
  | "MONTHLY"
  | "PERMANENT"
  | "PROJECT_BASED"
  | "TEMPORARY"
  | "TEAM";

/** İş arayan personelin birden fazla seçebileceği çalışma şekli tercihleri. */
export const WORK_PREFERENCES: { value: WorkPreference; label: string }[] = [
  { value: "DAILY", label: "Günlük iş arıyorum" },
  { value: "DAY_WAGE", label: "Yevmiyeli iş arıyorum" },
  { value: "MONTHLY", label: "Aylık iş arıyorum" },
  { value: "PERMANENT", label: "Sürekli iş arıyorum" },
  { value: "PROJECT_BASED", label: "Proje bazlı iş arıyorum" },
  { value: "TEMPORARY", label: "Geçici iş arıyorum" },
  { value: "TEAM", label: "Ekip olarak iş arıyorum" },
];

export const WORK_PREFERENCE_VALUES = WORK_PREFERENCES.map((w) => w.value) as [string, ...string[]];

export type ListingIntent =
  | "PERSONNEL"
  | "TEAM"
  | "SUBCONTRACTOR"
  | "SUB_SUBCONTRACTOR"
  | "SPECIALIST_FIRM"
  | "SERVICE";

/** Firma ilan oluştururken "Ne arıyorsunuz?" sorusuna verdiği cevap. */
export const LISTING_INTENTS: { value: ListingIntent; label: string }[] = [
  { value: "PERSONNEL", label: "Personel Arıyorum" },
  { value: "TEAM", label: "Ekip Arıyorum" },
  { value: "SUBCONTRACTOR", label: "Taşeron Firma Arıyorum" },
  { value: "SUB_SUBCONTRACTOR", label: "Alt Taşeron Arıyorum" },
  { value: "SPECIALIST_FIRM", label: "Uzman Firma Arıyorum" },
  { value: "SERVICE", label: "Hizmet Arıyorum" },
];

export const LISTING_INTENT_VALUES = LISTING_INTENTS.map((l) => l.value) as [string, ...string[]];

/** PERSONNEL/TEAM ilanlarına aday, diğerlerine (taşeron/uzman firma/hizmet) taşeron firma başvurur. */
export const CANDIDATE_LISTING_TYPES: ListingIntent[] = ["PERSONNEL", "TEAM"];

/**
 * Puantaj Defteri'nde bir çalışan/ekip için tek bir günün yevmiye çarpanı —
 * 0: gelmedi, 0,5: yarım gün, 1: tam gün, 1,5/2: fazla mesai/çift yevmiye.
 */
export type AttendanceDayCount = 0 | 0.5 | 1 | 1.5 | 2;

export const ATTENDANCE_DAY_COUNTS: { value: AttendanceDayCount; label: string }[] = [
  { value: 0, label: "Gelmedi" },
  { value: 0.5, label: "Yarım Gün" },
  { value: 1, label: "Tam Gün" },
  { value: 1.5, label: "1,5 Yevmiye" },
  { value: 2, label: "Çift Yevmiye" },
];

export type PayUnit = "DAILY" | "HOURLY";

export const PAY_UNITS: { value: PayUnit; label: string }[] = [
  { value: "DAILY", label: "Yevmiye (Gün)" },
  { value: "HOURLY", label: "Saat" },
];
