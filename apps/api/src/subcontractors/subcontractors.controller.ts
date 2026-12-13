import { Controller, Get, Param, Query, UseGuards } from "@nestjs/common";
import { SubcontractorsService } from "./subcontractors.service";
import { SearchSubcontractorsDto } from "./dto/search-subcontractors.dto";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { RequestUser } from "../auth/types/request-user";

@Controller("subcontractors")
export class SubcontractorsController {
  constructor(private subcontractorsService: SubcontractorsService) {}

  /** Misafirler dahil herkese açık — sadece liste/özet alanları döner, telefon içermez. */
  @Get()
  search(@Query() query: SearchSubcontractorsDto) {
    return this.subcontractorsService.search(query);
  }

  /**
   * Detay — giriş yapan her üyelik türü görebilir; rol/üyelik bazlı yapay görüntüleme engeli yok.
   * İletişim bilgisi (telefon) ise sadece COMPANY/SUBCONTRACTOR'a döner (bkz. subcontractorsService.findOne).
   */
  @UseGuards(JwtAuthGuard)
  @Get(":id")
  findOne(@CurrentUser() user: RequestUser, @Param("id") id: string) {
    return this.subcontractorsService.findOne(id, user.role);
  }
}