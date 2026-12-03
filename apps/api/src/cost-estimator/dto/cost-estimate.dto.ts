import { Type } from "class-transformer";
import { ArrayMaxSize, IsArray, IsBoolean, IsIn, IsNumber, IsString, Max, Min, ValidateNested } from "class-validator";
import { HousingType } from "@imeceburada/shared";

const HOUSING_TYPE_VALUES: HousingType[] = ["RESIDENTIAL", "VILLA", "COMMERCIAL"];

export class ResidentialUnitDto {
  @IsIn(HOUSING_TYPE_VALUES)
  housingType!: HousingType;

  @IsNumber()
  @Min(0)
  @Max(500_000)
  area!: number;
}

export class CostEstimateDto {
  @IsString()
  city!: string;

  @IsArray()
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => ResidentialUnitDto)
  residentialUnits: ResidentialUnitDto[] = [];

  @IsNumber()
  @Min(0)
  @Max(500_000)
  commonArea: number = 0;

  @IsNumber()
  @Min(0)
  @Max(500_000)
  retainingWallArea: number = 0;

  @IsNumber()
  @Min(1)
  @Max(200)
  floorCount: number = 1;

  @IsNumber()
  @Min(0)
  @Max(100_000)
  openParkingArea: number = 0;

  @IsBoolean()
  hasPool: boolean = false;
}
