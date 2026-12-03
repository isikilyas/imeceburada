import { Module } from "@nestjs/common";
import { CostEstimatorService } from "./cost-estimator.service";
import { CostEstimatorController } from "./cost-estimator.controller";

@Module({
  controllers: [CostEstimatorController],
  providers: [CostEstimatorService],
})
export class CostEstimatorModule {}
