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
  /** Taşeronun kendi phoneVisible rızası VE görüntüleyenin üyelik türü (COMPANY/SUBCONTRACTOR) uygunsa dolu gelir. */
  phone?: string | null;
  /** Taşeronun telefonunu paylaşmaya rıza gösterip göstermediği — phone null olsa da bu true olabilir (görüntüleyenin üyelik türü uygun değilse). */
  phoneVisible: boolean;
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