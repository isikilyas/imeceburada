import { EmploymentType, JobStatus, ListingIntent } from "./enums";
import { PortfolioItemDto } from "./portfolio-item";

export interface JobPostingDto {
  id: string;
  companyId: string;
  companyName: string;
  companyVerified: boolean;
  title: string;
  listingType: ListingIntent;
  tradeCategory: string;
  city: string;
  district?: string | null;
  employmentType: EmploymentType;
  salaryMin?: number | null;
  salaryMax?: number | null;
  isUrgent: boolean;
  description: string;
  status: JobStatus;
  createdAt: string;
  averageRating?: number | null;
  reviewCount?: number;
  /** Sadece ilan detayında doldurulur (liste sorgusunda yok). */
  companyPortfolioItems?: PortfolioItemDto[];
}

export interface CreateJobInput {
  title: string;
  listingType: ListingIntent;
  tradeCategory: string;
  city: string;
  district?: string;
  employmentType: EmploymentType;
  salaryMin?: number;
  salaryMax?: number;
  isUrgent?: boolean;
  description: string;
}

export interface UpdateJobInput extends Partial<CreateJobInput> {
  status?: JobStatus;
}

export interface JobSearchQuery {
  listingType?: ListingIntent;
  tradeCategory?: string;
  city?: string;
  district?: string;
  employmentType?: EmploymentType;
  page?: number;
  pageSize?: number;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}