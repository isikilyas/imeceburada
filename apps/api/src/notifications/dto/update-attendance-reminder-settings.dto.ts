import { IsBoolean, IsIn, IsInt, IsOptional } from "class-validator";

export class UpdateAttendanceReminderSettingsDto {
  @IsOptional()
  @IsBoolean()
  enabled?: boolean;

  @IsOptional()
  @IsInt()
  @IsIn([17, 18])
  hour?: number;

  @IsOptional()
  @IsInt()
  @IsIn([0, 30])
  minute?: number;
}
