import { IsNumber, IsString, Max, Min } from "class-validator";

export class CostEstimateDto {
  @IsString()
  city!: string;

  @IsNumber()
  @Min(0)
  @Max(50)
  blockCount: number = 0;

  @IsNumber()
  @Min(0)
  @Max(500_000)
  residentialArea: number = 0;

  @IsNumber()
  @Min(0)
  @Max(500_000)
  commercialArea: number = 0;

  @IsNumber()
  @Min(0)
  @Max(500_000)
  commonArea: number = 0;

  @IsNumber()
  @Min(0)
  @Max(500_000)
  retainingWallArea: number = 0;

  @IsNumber()
  @Min(0)
  @Max(500_000)
  poolArea: number = 0;
}
