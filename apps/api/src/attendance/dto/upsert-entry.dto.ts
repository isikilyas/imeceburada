import { IsIn, IsNumber, IsOptional, IsString, Max, MaxLength, Min } from "class-validator";
import { AttendanceDayCount } from "@imeceburada/shared";

const ATTENDANCE_DAY_COUNT_VALUES: AttendanceDayCount[] = [0, 0.5, 1, 1.5, 2];

/// worker.payUnit === DAILY ise `dayCount`, HOURLY ise `hours` gönderilir — hangisinin
/// zorunlu olduğu AttendanceService.upsertEntry'de worker'ın birimine göre doğrulanır.
export class UpsertEntryDto {
  @IsOptional()
  @IsIn(ATTENDANCE_DAY_COUNT_VALUES)
  dayCount?: AttendanceDayCount;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(24)
  hours?: number;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}
