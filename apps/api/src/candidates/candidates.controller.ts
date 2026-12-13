import { Controller, Get, Param, Query, UseGuards } from "@nestjs/common";
import { CandidatesService } from "./candidates.service";
import { SearchCandidatesDto } from "./dto/search-candidates.dto";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { RequestUser } from "../auth/types/request-user";

@Controller("candidates")
export class CandidatesController {
  constructor(private candidatesService: CandidatesService) {}

  /** Misafirler dahil herkese açık — sadece liste/özet alanları döner, telefon içermez. */
  @Get()
  search(@Query() query: SearchCandidatesDto) {
    return this.candidatesService.search(query);
  }

  /**
   * Detay — giriş yapan her üyelik türü görebilir; rol/üyelik bazlı yapay görüntüleme engeli yok.
   * İletişim bilgisi (telefon) ise sadece COMPANY/SUBCONTRACTOR'a döner (bkz. candidatesService.findOne).
   */
  @UseGuards(JwtAuthGuard)
  @Get(":id")
  findOne(@CurrentUser() user: RequestUser, @Param("id") id: string) {
    return this.candidatesService.findOne(id, user.role);
  }
}