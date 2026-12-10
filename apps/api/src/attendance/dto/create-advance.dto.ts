import { IsDateString, IsInt, IsOptional, IsString, Min } from "class-validator";

export class CreateAdvanceDto {
  @IsInt()
  @Min(1)
  amount!: number;

  @IsDateString()
  date!: string;

  @IsOptional()
  @IsString()
  note?: string;
}
