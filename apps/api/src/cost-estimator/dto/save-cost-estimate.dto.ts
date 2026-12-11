import { IsString, MinLength } from "class-validator";
import { CostEstimateDto } from "./cost-estimate.dto";

export class SaveCostEstimateDto extends CostEstimateDto {
  @IsString()
  @MinLength(2)
  projectName!: string;
}
