import { Body, Controller, Delete, Get, Param, Post, Put, UseGuards } from "@nestjs/common";
import { CostEstimatorService } from "./cost-estimator.service";
import { CostEstimateDto } from "./dto/cost-estimate.dto";
import { SaveCostEstimateDto } from "./dto/save-cost-estimate.dto";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { RolesGuard } from "../auth/guards/roles.guard";
import { Roles } from "../auth/decorators/roles.decorator";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { RequestUser } from "../auth/types/request-user";

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("COMPANY")
@Controller("cost-estimator")
export class CostEstimatorController {
  constructor(private costEstimatorService: CostEstimatorService) {}

  @Post()
  estimate(@Body() dto: CostEstimateDto) {
    return this.costEstimatorService.estimate(dto);
  }

  @Post("estimates")
  saveEstimate(@CurrentUser() user: RequestUser, @Body() dto: SaveCostEstimateDto) {
    return this.costEstimatorService.saveEstimate(user, dto);
  }

  @Put("estimates/:id")
  updateEstimate(@CurrentUser() user: RequestUser, @Param("id") id: string, @Body() dto: SaveCostEstimateDto) {
    return this.costEstimatorService.updateEstimate(user, id, dto);
  }

  @Get("estimates")
  listEstimates(@CurrentUser() user: RequestUser) {
    return this.costEstimatorService.listEstimates(user);
  }

  @Get("estimates/:id")
  getEstimate(@CurrentUser() user: RequestUser, @Param("id") id: string) {
    return this.costEstimatorService.getEstimate(user, id);
  }

  @Delete("estimates/:id")
  deleteEstimate(@CurrentUser() user: RequestUser, @Param("id") id: string) {
    return this.costEstimatorService.deleteEstimate(user, id);
  }
}
