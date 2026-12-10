import { IsInt, IsOptional, IsString, Min, MinLength } from "class-validator";

export class CreateWorkerDto {
  @IsString()
  @MinLength(2)
  fullName!: string;

  @IsOptional()
  @IsString()
  tradeCategory?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  dailyWage?: number;
}
