import { Type } from "class-transformer";
import { IsIn, IsNumber, IsString, Max, Min } from "class-validator";
import { HousingType, ParkingType } from "@imeceburada/shared";

const HOUSING_TYPE_VALUES: HousingType[] = ["STUDIO", "ONE_PLUS_ONE", "TWO_PLUS_ONE", "THREE_PLUS_ONE", "FOUR_PLUS_ONE", "VILLA"];
const PARKING_TYPE_VALUES: ParkingType[] = ["NONE", "OPEN", "CLOSED"];

export class CostEstimateQueryDto {
  @IsString()
  city!: string;

  @IsIn(HOUSING_TYPE_VALUES)
  housingType!: HousingType;

  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(5000)
  usableArea!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(5000)
  commonArea!: number;

  @IsIn(PARKING_TYPE_VALUES)
  parkingType!: ParkingType;
}
