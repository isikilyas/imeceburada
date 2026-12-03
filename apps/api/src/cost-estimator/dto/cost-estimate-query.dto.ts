import { Transform, Type } from "class-transformer";
import { IsBoolean, IsIn, IsNumber, IsString, Max, Min } from "class-validator";
import { HousingType } from "@imeceburada/shared";

const HOUSING_TYPE_VALUES: HousingType[] = ["STUDIO", "ONE_PLUS_ONE", "TWO_PLUS_ONE", "THREE_PLUS_ONE", "FOUR_PLUS_ONE", "VILLA"];

export class CostEstimateQueryDto {
  @IsString()
  city!: string;

  @IsIn(HOUSING_TYPE_VALUES)
  housingType!: HousingType;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(500_000)
  residentialArea: number = 0;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(500_000)
  commercialArea: number = 0;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(500_000)
  commonArea: number = 0;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(500_000)
  retainingWallArea: number = 0;

  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(200)
  floorCount: number = 1;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(100_000)
  openParkingArea: number = 0;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(100_000)
  closedParkingArea: number = 0;

  @Transform(({ value }) => value === "true" || value === true)
  @IsBoolean()
  hasPool: boolean = false;
}
