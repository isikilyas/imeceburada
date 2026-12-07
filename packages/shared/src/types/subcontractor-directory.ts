import { AccountCategory } from "./enums";
import { PortfolioItemDto } from "./portfolio-item";

export interface SubcontractorDirectoryEntryDto {
  id: string;
  companyName: string;
  city: string;
  district?: string | null;
  tradeCategories: string[];
  accountCategory: AccountCategory;
  description?: string | null;
}

export interface SubcontractorDirectoryDetailDto extends SubcontractorDirectoryEntryDto {
  phone?: string | null;
  portfolioItems: PortfolioItemDto[];
}

export interface SubcontractorDirectorySearchQuery {
  tradeCategory?: string;
  /** Taşeron/Hafriyat-Nakliye/Proje-Mühendislik/İSG-Denetim/Peyzaj — üyelik türüne göre daraltma. */
  accountCategory?: AccountCategory;
  city?: string;
  district?: string;
  /** Genel arama kutusu — firma adı, açıklama ve meslek dalında birlikte arar. */
  q?: string;
  page?: number;
  pageSize?: number;
}