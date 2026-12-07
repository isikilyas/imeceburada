import { AccountCategory, UserRole } from "../types/enums";

export interface AccountCategoryOption {
  value: AccountCategory;
  label: string;
  description: string;
  icon: string;
  /** Hangi mevcut hesap türüne (tablo/izin yapısına) bağlandığı — şema/izin değişmedi. */
  legacyRole: UserRole;
}

/**
 * Kayıt ekranındaki "Üyelik Türünü Seçin" adımının 10 kartı. Sıra, kullanıcının
 * verdiği liste sırasıyla aynıdır.
 */
export const ACCOUNT_CATEGORIES: AccountCategoryOption[] = [
  {
    value: "ANA_FIRMA",
    label: "İş Veren / Müteahhit / Ana Firma",
    description: "Proje yürütüyor, ilan açıp usta/taşeron/tedarikçi arıyorsunuz.",
    icon: "🏢",
    legacyRole: "COMPANY",
  },
  {
    value: "TASERON",
    label: "Taşeron Firmalar",
    description: "Belirli bir işi anahtar teslim üstleniyor, ilanlara başvuruyorsunuz.",
    icon: "🧰",
    legacyRole: "SUBCONTRACTOR",
  },
  {
    value: "USTA_KALFA",
    label: "Usta / Kalfa / Saha Personeli",
    description: "Kendi adınıza iş arıyorsunuz.",
    icon: "🔨",
    legacyRole: "CANDIDATE",
  },
  {
    value: "TEDARIKCI",
    label: "Tedarikçi / Üretici / Nalbur",
    description: "İnşaat malzemesi satıyor ya da kiralıyorsunuz.",
    icon: "📦",
    legacyRole: "SUPPLIER",
  },
  {
    value: "HAFRIYAT_NAKLIYE",
    label: "Hafriyat / Zemin / Nakliye / İş Makinesi & Ekipman",
    description: "Hafriyat, nakliye veya iş makinesi/operatör hizmeti veriyorsunuz.",
    icon: "🚜",
    legacyRole: "SUBCONTRACTOR",
  },
  {
    value: "TEKNIK_KADRO",
    label: "Teknik Kadro (Mimar / Mühendis / Tekniker / Şantiye Şefi)",
    description: "Teknik ofis ya da saha yönetimi pozisyonunda iş arıyorsunuz.",
    icon: "📐",
    legacyRole: "CANDIDATE",
  },
  {
    value: "PROJE_MUHENDISLIK",
    label: "Proje / Mühendislik / Danışmanlık Ofisleri",
    description: "Proje, mühendislik veya danışmanlık hizmeti veriyorsunuz.",
    icon: "🏛️",
    legacyRole: "SUBCONTRACTOR",
  },
  {
    value: "ISG_DENETIM",
    label: "İSG / Yapı Denetim / Test & Laboratuvar",
    description: "İş güvenliği, yapı denetimi veya laboratuvar/test hizmeti veriyorsunuz.",
    icon: "🦺",
    legacyRole: "SUBCONTRACTOR",
  },
  {
    value: "PEYZAJ",
    label: "Peyzaj / Çevre Düzenleme / Dış Mekan",
    description: "Peyzaj, bahçe veya dış mekan düzenleme hizmeti veriyorsunuz.",
    icon: "🌳",
    legacyRole: "SUBCONTRACTOR",
  },
  {
    value: "BIREYSEL_IS_VEREN",
    label: "Bireysel İş Veren / Tadilat & Mülk Sahibi",
    description: "Kendi evinizde/mülkünüzde küçük bir iş yaptıracaksınız — firma değilsiniz.",
    icon: "🏠",
    legacyRole: "COMPANY",
  },
];

export const ACCOUNT_CATEGORY_VALUES = ACCOUNT_CATEGORIES.map((c) => c.value) as [AccountCategory, ...AccountCategory[]];

/** Bir UserRole'ün kayıt ekranında hangi üyelik türü kartlarını gösterebileceği (ör. DTO doğrulaması için). */
export function accountCategoriesForRole(role: UserRole): AccountCategory[] {
  return ACCOUNT_CATEGORIES.filter((c) => c.legacyRole === role).map((c) => c.value);
}

/**
 * Her üyelik türü için kayıt ekranındaki meslek/branş seçiminde hangi
 * TRADE_FIELDS "Alan"larının (bkz. tradeCategories.ts) öncelikli/varsayılan
 * gösterileceği — kategori seçimi mesleği daraltır, engellemez (kullanıcı
 * isterse yine de "Diğer / Listede Yok" ile başka bir şey seçebilir).
 * İş Veren/Bireysel İş Veren ilan açtığı için kendi mesleğini seçmez (boş);
 * Tedarikçi malzeme taksonomisini (MATERIAL_TYPES) kullanır, TRADE_FIELDS'i değil.
 */
export const ACCOUNT_CATEGORY_TRADE_FIELDS: Record<AccountCategory, string[]> = {
  ANA_FIRMA: [],
  BIREYSEL_IS_VEREN: [],
  TEDARIKCI: [],
  TASERON: [
    "Kaba Yapı",
    "İnce Yapı",
    "Dış Cephe",
    "Mekanik Tesisat",
    "Elektrik",
    "Doğrama ve Montaj",
    "Metal ve Çelik İşleri",
    "Ahşap ve Marangozluk",
    "İzolasyon ve Yalıtım",
    "Özel Sistemler",
  ],
  HAFRIYAT_NAKLIYE: ["Hafriyat ve Altyapı", "İş Makineleri ve Operatörler", "Nakliye ve Lojistik"],
  PROJE_MUHENDISLIK: ["İdari, Mali ve Proje Yönetimi", "Teknik ve Şantiye Personeli", "Harita ve Ölçüm"],
  ISG_DENETIM: ["İş Sağlığı, Güvenliği ve Kalite", "Yapı Denetim"],
  PEYZAJ: ["Peyzaj ve Çevre Düzenleme"],
  USTA_KALFA: [
    "Kaba Yapı",
    "İnce Yapı",
    "Dış Cephe",
    "Mekanik Tesisat",
    "Elektrik",
    "Doğrama ve Montaj",
    "Metal ve Çelik İşleri",
    "Ahşap ve Marangozluk",
    "İzolasyon ve Yalıtım",
    "Yardımcı Personel",
  ],
  TEKNIK_KADRO: ["Teknik ve Şantiye Personeli", "Harita ve Ölçüm"],
};
