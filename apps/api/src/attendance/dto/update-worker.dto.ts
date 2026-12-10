import { IsBoolean, IsIn, IsInt, IsOptional, IsString, Min, MinLength } from "class-validator";
import { PayUnit } from "@imeceburada/shared";

const PAY_UNIT_VALUES: PayUnit[] = ["DAILY", "HOURLY"];

export class UpdateWorkerDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  fullName?: string;

  @IsOptional()
  @IsString()
  tradeCategory?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  wageRate?: number;

  @IsOptional()
  @IsIn(PAY_UNIT_VALUES)
  payUnit?: PayUnit;

  @IsOptional()
  @IsBoolean()
  isArchived?: boolean;
}
