import { Controller, Get, Query, UseGuards } from "@nestjs/common";
import { CostEstimatorService } from "./cost-estimator.service";
import { CostEstimateQueryDto } from "./dto/cost-estimate-query.dto";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { RolesGuard } from "../auth/guards/roles.guard";
import { Roles } from "../auth/decorators/roles.decorator";

@Controller("cost-estimator")
export class CostEstimatorController {
  constructor(private costEstimatorService: CostEstimatorService) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles("COMPANY")
  @Get()
  estimate(@Query() query: CostEstimateQueryDto) {
    return this.costEstimatorService.estimate(query);
  }
}
