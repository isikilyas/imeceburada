import { IsIn, IsNumber, IsString, Max, Min } from "class-validator";
import { CONSTRUCTION_SCOPE_VALUES, ConstructionScope } from "@imeceburada/shared";

export class CostEstimateDto {
  @IsString()
  city!: string;

  @IsIn(CONSTRUCTION_SCOPE_VALUES)
  constructionScope: ConstructionScope = "BOTH";

  @IsNumber()
  @Min(0)
  @Max(50)
  blockCount: number = 0;

  @IsNumber()
  @Min(0)
  @Max(2_000_000)
  landArea: number = 0;

  @IsNumber()
  @Min(0)
  @Max(500_000)
  footprintArea: number = 0;

  @IsNumber()
  @Min(0)
  @Max(10)
  basementFloorCount: number = 0;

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
