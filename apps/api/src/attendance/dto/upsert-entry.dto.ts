import { IsIn, IsNumber, IsOptional, IsString, Max, Min } from "class-validator";
import { AttendanceStatus } from "@imeceburada/shared";

const ATTENDANCE_STATUS_VALUES: AttendanceStatus[] = ["PRESENT", "HALF_DAY", "ABSENT"];

/// worker.payUnit === DAILY ise `status`, HOURLY ise `hours` gönderilir — hangisinin
/// zorunlu olduğu AttendanceService.upsertEntry'de worker'ın birimine göre doğrulanır.
export class UpsertEntryDto {
  @IsOptional()
  @IsIn(ATTENDANCE_STATUS_VALUES)
  status?: AttendanceStatus;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(24)
  hours?: number;

  @IsOptional()
  @IsString()
  note?: string;
}
