import { IsIn, IsOptional, IsString } from "class-validator";
import { AttendanceStatus } from "@imeceburada/shared";

const ATTENDANCE_STATUS_VALUES: AttendanceStatus[] = ["PRESENT", "HALF_DAY", "ABSENT"];

export class UpsertEntryDto {
  @IsIn(ATTENDANCE_STATUS_VALUES)
  status!: AttendanceStatus;

  @IsOptional()
  @IsString()
  note?: string;
}
