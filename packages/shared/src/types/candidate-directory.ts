import { AccountCategory, AvailabilityStatus, ExpectedRatePeriod } from "./enums";

export interface CandidateDirectoryEntryDto {
  id: string;
  fullName: string;
  city: string;
  district?: string | null;
  experienceYears: number;
  primaryTradeCategory?: string | null;
  accountCategory: AccountCategory;
  skills: string[];
  workPreferences: string[];
  machineSpecialties: string[];
  availabilityStatus: AvailabilityStatus;
  photoUrl?: string | null;
}

export interface CandidateDirectoryDetailDto extends CandidateDirectoryEntryDto {
  /** Adayın kendi phoneVisible rızası VE görüntüleyenin üyelik türü (COMPANY/SUBCONTRACTOR) uygunsa dolu gelir. */
  phone?: string | null;
  /** Adayın telefonunu paylaşmaya rıza gösterip göstermediği — phone null olsa da bu true olabilir (görüntüleyenin üyelik türü uygun değilse). */
  phoneVisible: boolean;
  expectedSalaryMin?: number | null;
  expectedSalaryPeriod?: ExpectedRatePeriod | null;
  averageRating?: number | null;
  reviewCount?: number;
  /** Sadece availabilityStatus BUSY iken anlamlı. */
  availableFrom?: string | null;
}

export interface CandidateDirectorySearchQuery {
  tradeCategory?: string;
  /** Usta/Kalfa veya Teknik Kadro — kayıt sırasında seçilen üyelik türüne göre daraltma. */
  accountCategory?: AccountCategory;
  city?: string;
  district?: string;
  /** Sadece tradeCategory "HAFRIYAT_OPERATORU" iken anlamlı bir filtre. */
  machineSpecialty?: string;
  /** skills alanında (serbest metin) kısmi eşleşme araması — tüm mesleklerde kullanılabilir. */
  skill?: string;
  /** Genel arama kutusu — ad, meslek ve yetenek alanlarında birlikte arar. */
  q?: string;
  page?: number;
  pageSize?: number;
}