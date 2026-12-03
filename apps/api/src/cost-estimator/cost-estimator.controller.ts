import { Body, Controller, Post, UseGuards } from "@nestjs/common";
import { CostEstimatorService } from "./cost-estimator.service";
import { CostEstimateDto } from "./dto/cost-estimate.dto";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { RolesGuard } from "../auth/guards/roles.guard";
import { Roles } from "../auth/decorators/roles.decorator";

@Controller("cost-estimator")
export class CostEstimatorController {
  constructor(private costEstimatorService: CostEstimatorService) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles("COMPANY")
  @Post()
  estimate(@Body() dto: CostEstimateDto) {
    return this.costEstimatorService.estimate(dto);
  }
}
