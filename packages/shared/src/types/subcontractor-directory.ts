import { PortfolioItemDto } from "./portfolio-item";

export interface SubcontractorDirectoryEntryDto {
  id: string;
  companyName: string;
  city: string;
  district?: string | null;
  tradeCategories: string[];
  description?: string | null;
}

export interface SubcontractorDirectoryDetailDto extends SubcontractorDirectoryEntryDto {
  phone?: string | null;
  portfolioItems: PortfolioItemDto[];
}

export interface SubcontractorDirectorySearchQuery {
  tradeCategory?: string;
  city?: string;
  district?: string;
  page?: number;
  pageSize?: number;
}