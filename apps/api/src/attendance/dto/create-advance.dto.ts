import { IsDateString, IsInt, IsOptional, IsString, MaxLength, Min } from "class-validator";

export class CreateAdvanceDto {
  @IsInt()
  @Min(1)
  amount!: number;

  @IsDateString()
  date!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}
