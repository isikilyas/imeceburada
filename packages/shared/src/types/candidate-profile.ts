import { AccountCategory, AvailabilityStatus, ExpectedRatePeriod } from "./enums";

export interface CandidateProfileDto {
  id: string;
  /** Kayıt sırasında seçilen üyelik türü — USTA_KALFA veya TEKNIK_KADRO. */
  accountCategory: AccountCategory;
  fullName: string;
  phone?: string | null;
  phoneVisible: boolean;
  city: string;
  district?: string | null;
  address?: string | null;
  bio?: string | null;
  experienceYears: number;
  expectedSalaryMin?: number | null;
  expectedSalaryPeriod?: ExpectedRatePeriod | null;
  skills: string[];
  workPreferences: string[];
  primaryTradeCategory?: string | null;
  /** Sadece primaryTradeCategory "HAFRIYAT_OPERATORU" iken anlamlı — uzman olunan hafriyat makineleri. */
  machineSpecialties: string[];
  isPublic: boolean;
  photoUrl?: string | null;
  photoVisible: boolean;
  availabilityStatus: AvailabilityStatus;
  /** Sadece BUSY durumundayken anlamlı — hangi tarihten itibaren müsait olunacağı. */
  availableFrom?: string | null;
  notifyByEmail: boolean;
  hasProfessionalQualificationCert: boolean;
  hasMasterCraftsmanCert: boolean;
  hasOshCert: boolean;
  serviceRadiusKm?: number | null;
  /** Opsiyonel PDF özgeçmiş — yüklenmemişse null. */
  resumeFileName?: string | null;
  resumeUploadedAt?: string | null;
}

export interface UpdateCandidateProfileInput {
  fullName?: string;
  phone?: string;
  phoneVisible?: boolean;
  city?: string;
  district?: string;
  address?: string;
  bio?: string;
  experienceYears?: number;
  expectedSalaryMin?: number;
  expectedSalaryPeriod?: ExpectedRatePeriod;
  skills?: string[];
  workPreferences?: string[];
  primaryTradeCategory?: string;
  machineSpecialties?: string[];
  isPublic?: boolean;
  photoVisible?: boolean;
  availabilityStatus?: AvailabilityStatus;
  availableFrom?: string;
  notifyByEmail?: boolean;
  hasProfessionalQualificationCert?: boolean;
  hasMasterCraftsmanCert?: boolean;
  hasOshCert?: boolean;
  serviceRadiusKm?: number;
}
