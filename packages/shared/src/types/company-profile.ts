import { AccountCategory } from "./enums";

export type CompanyAccountType = "INDIVIDUAL" | "COMPANY";

export interface CompanyProfileDto {
  id: string;
  accountType: CompanyAccountType;
  /** Kayıt sırasında seçilen üyelik türü — ANA_FIRMA veya BIREYSEL_IS_VEREN. */
  accountCategory: AccountCategory;
  companyName: string;
  sector?: string | null;
  maxSalaryOffer?: number | null;
  phone?: string | null;
  phoneVisible: boolean;
  phoneVerifiedAt?: string | null;
  city: string;
  district?: string | null;
  address?: string | null;
  description?: string | null;
  authorizedPersonName?: string | null;
  taxOffice?: string | null;
  taxNumber?: string | null;
  mersisNumber?: string | null;
  website?: string | null;
  companyEmail?: string | null;
  logoUrl?: string | null;
  membershipStatus: string;
  membershipExpiresAt?: string | null;
  notifyByEmail: boolean;
  hasActivityCertificate: boolean;
}

export interface UpdateCompanyProfileInput {
  accountType?: CompanyAccountType;
  companyName?: string;
  sector?: string;
  maxSalaryOffer?: number;
  city?: string;
  district?: string;
  address?: string;
  description?: string;
  authorizedPersonName?: string;
  taxOffice?: string;
  taxNumber?: string;
  mersisNumber?: string;
  website?: string;
  companyEmail?: string;
  phoneVisible?: boolean;
  notifyByEmail?: boolean;
  hasActivityCertificate?: boolean;
}
