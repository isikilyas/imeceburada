import { Body, Controller, Delete, Get, Param, Patch, Post, Put, Query, UseGuards } from "@nestjs/common";
import { AttendanceService } from "./attendance.service";
import { CreateSiteDto } from "./dto/create-site.dto";
import { UpdateSiteDto } from "./dto/update-site.dto";
import { CreateWorkerDto } from "./dto/create-worker.dto";
import { UpdateWorkerDto } from "./dto/update-worker.dto";
import { UpsertEntryDto } from "./dto/upsert-entry.dto";
import { CreateAdvanceDto } from "./dto/create-advance.dto";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { RolesGuard } from "../auth/guards/roles.guard";
import { Roles } from "../auth/decorators/roles.decorator";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { RequestUser } from "../auth/types/request-user";

/// Puantaj Defteri — işçi/ekip çalıştıran roller (COMPANY/SUBCONTRACTOR) ve kendi
/// çalıştığı günleri/saatleri birden fazla işveren için ayrı ayrı tutmak isteyen
/// bireysel kullanıcılar (CANDIDATE) kullanır; marketplace görünürlüğüyle ilgisi
/// olmadığı için üyelik kontrolü yok, her istekte sahiplik zinciri (şantiye ->
/// kullanıcı, çalışan -> şantiye) yeniden doğrulanır.
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("COMPANY", "SUBCONTRACTOR", "CANDIDATE")
@Controller("attendance")
export class AttendanceController {
  constructor(private attendanceService: AttendanceService) {}

  @Get("sites")
  listSites(@CurrentUser() user: RequestUser, @Query("archived") archived?: string) {
    return this.attendanceService.listSites(user, archived === "true");
  }

  @Post("sites")
  createSite(@CurrentUser() user: RequestUser, @Body() dto: CreateSiteDto) {
    return this.attendanceService.createSite(user, dto);
  }

  @Get("sites/:id")
  getSite(@CurrentUser() user: RequestUser, @Param("id") id: string, @Query("month") month?: string) {
    return this.attendanceService.getSite(user, id, month);
  }

  @Patch("sites/:id")
  updateSite(@CurrentUser() user: RequestUser, @Param("id") id: string, @Body() dto: UpdateSiteDto) {
    return this.attendanceService.updateSite(user, id, dto);
  }

  @Delete("sites/:id")
  deleteSite(@CurrentUser() user: RequestUser, @Param("id") id: string) {
    return this.attendanceService.deleteSite(user, id);
  }

  @Post("sites/:id/workers")
  createWorker(@CurrentUser() user: RequestUser, @Param("id") id: string, @Body() dto: CreateWorkerDto) {
    return this.attendanceService.createWorker(user, id, dto);
  }

  @Get("sites/:id/workers")
  listWorkers(@CurrentUser() user: RequestUser, @Param("id") id: string, @Query("archived") archived?: string) {
    return this.attendanceService.listWorkers(user, id, archived === "true");
  }

  @Get("workers/:id")
  getWorker(@CurrentUser() user: RequestUser, @Param("id") id: string, @Query("month") month?: string) {
    return this.attendanceService.getWorker(user, id, month);
  }

  @Patch("workers/:id")
  updateWorker(@CurrentUser() user: RequestUser, @Param("id") id: string, @Body() dto: UpdateWorkerDto) {
    return this.attendanceService.updateWorker(user, id, dto);
  }

  @Delete("workers/:id")
  deleteWorker(@CurrentUser() user: RequestUser, @Param("id") id: string) {
    return this.attendanceService.deleteWorker(user, id);
  }

  @Put("workers/:id/entries/:date")
  upsertEntry(
    @CurrentUser() user: RequestUser,
    @Param("id") id: string,
    @Param("date") date: string,
    @Body() dto: UpsertEntryDto,
  ) {
    return this.attendanceService.upsertEntry(user, id, date, dto);
  }

  @Delete("workers/:id/entries/:date")
  deleteEntry(@CurrentUser() user: RequestUser, @Param("id") id: string, @Param("date") date: string) {
    return this.attendanceService.deleteEntry(user, id, date);
  }

  @Post("workers/:id/advances")
  createAdvance(@CurrentUser() user: RequestUser, @Param("id") id: string, @Body() dto: CreateAdvanceDto) {
    return this.attendanceService.createAdvance(user, id, dto);
  }

  @Delete("advances/:id")
  deleteAdvance(@CurrentUser() user: RequestUser, @Param("id") id: string) {
    return this.attendanceService.deleteAdvance(user, id);
  }
}
