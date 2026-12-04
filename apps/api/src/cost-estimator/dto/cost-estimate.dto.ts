import { IsIn, IsNumber, IsString, Max, Min } from "class-validator";
import {
  COMMERCIAL_TYPE_VALUES,
  CommercialType,
  CONSTRUCTION_SCOPE_VALUES,
  ConstructionScope,
  PROJECT_TYPE_VALUES,
  ProjectType,
} from "@imeceburada/shared";

export class CostEstimateDto {
  @IsString()
  city!: string;

  @IsIn(CONSTRUCTION_SCOPE_VALUES)
  constructionScope: ConstructionScope = "BOTH";

  @IsIn(PROJECT_TYPE_VALUES)
  projectType: ProjectType = "APARTMENT";

  @IsIn(COMMERCIAL_TYPE_VALUES)
  commercialType: CommercialType = "SHOP";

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
