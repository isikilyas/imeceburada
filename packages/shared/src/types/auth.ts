import { AccountCategory, UserRole } from "./enums";

export interface AuthUser {
  id: string;
  email: string;
  role: UserRole;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface AuthResponse extends AuthTokens {
  user: AuthUser;
}

export interface RegisterCandidateInput {
  email: string;
  password: string;
  fullName: string;
  city: string;
  district?: string;
  phone: string;
  expectedSalaryMin?: number;
  /** Üyelik Türünü Seçin adımında seçilen tür — USTA_KALFA veya TEKNIK_KADRO. */
  accountCategory: AccountCategory;
}

export interface RegisterCompanyInput {
  email: string;
  password: string;
  companyName: string;
  maxSalaryOffer?: number;
  sector?: string;
  city: string;
  district?: string;
  phone: string;
  /** Üyelik Türünü Seçin adımında seçilen tür — ANA_FIRMA veya BIREYSEL_IS_VEREN. */
  accountCategory: AccountCategory;
}

export interface RegisterSupplierInput {
  email: string;
  password: string;
  companyName: string;
  city: string;
  district?: string;
  supplyCategories?: string[];
  phone: string;
  /** Üyelik Türünü Seçin adımında seçilen tür — şu an için her zaman TEDARIKCI. */
  accountCategory: AccountCategory;
}

export interface RegisterSubcontractorInput {
  email: string;
  password: string;
  companyName: string;
  city: string;
  district?: string;
  tradeCategories: string[];
  description?: string;
  phone: string;
  /** Üyelik Türünü Seçin adımında seçilen tür — TASERON/HAFRIYAT_NAKLIYE/PROJE_MUHENDISLIK/ISG_DENETIM/PEYZAJ. */
  accountCategory: AccountCategory;
}

export interface LoginInput {
  /** E-posta ya da telefon numarası olabilir. */
  identifier: string;
  password: string;
}
