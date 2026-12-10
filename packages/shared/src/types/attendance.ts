import { AttendanceStatus, PayUnit } from "./enums";

export interface AttendanceSummaryDto {
  presentDays: number;
  halfDays: number;
  absentDays: number;
  effectiveDays: number;
  totalHours: number;
  totalAdvances: number;
  grossEntitlement: number | null;
  netEntitlement: number | null;
}

export interface ConstructionSiteDto {
  id: string;
  ownerId: string;
  name: string;
  city: string;
  district?: string | null;
  address?: string | null;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
  _count?: { workers: number };
}

export interface AttendanceWorkerDto {
  id: string;
  siteId: string;
  fullName: string;
  tradeCategory?: string | null;
  wageRate?: number | null;
  payUnit: PayUnit;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AttendanceWorkerWithSummaryDto extends AttendanceWorkerDto {
  summary: AttendanceSummaryDto;
}

export interface ConstructionSiteDetailDto extends ConstructionSiteDto {
  workers: AttendanceWorkerWithSummaryDto[];
}

export interface AttendanceEntryDto {
  id: string;
  workerId: string;
  date: string;
  status?: AttendanceStatus | null;
  hours?: number | null;
  note?: string | null;
}

export interface AttendanceAdvanceDto {
  id: string;
  workerId: string;
  amount: number;
  date: string;
  note?: string | null;
}

export interface AttendanceWorkerDetailDto extends AttendanceWorkerDto {
  site: ConstructionSiteDto;
  entries: AttendanceEntryDto[];
  advances: AttendanceAdvanceDto[];
  summary: AttendanceSummaryDto;
}

export interface CreateSiteInput {
  name: string;
  city: string;
  district?: string;
  address?: string;
}

export interface CreateWorkerInput {
  fullName: string;
  tradeCategory?: string;
  wageRate?: number;
  payUnit?: PayUnit;
}
