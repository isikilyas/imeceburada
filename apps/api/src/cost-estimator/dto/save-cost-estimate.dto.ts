import { Transform } from "class-transformer";
import { IsString, MaxLength, MinLength } from "class-validator";
import { CostEstimateDto } from "./cost-estimate.dto";

export class SaveCostEstimateDto extends CostEstimateDto {
  @IsString()
  @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
  @MinLength(2)
  @MaxLength(150)
  projectName!: string;
}
