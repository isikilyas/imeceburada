import { Controller, Get, Param, Query, UseGuards } from "@nestjs/common";
import { CandidatesService } from "./candidates.service";
import { SearchCandidatesDto } from "./dto/search-candidates.dto";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";

@Controller("candidates")
export class CandidatesController {
  constructor(private candidatesService: CandidatesService) {}

  /** Misafirler dahil herkese açık — sadece liste/özet alanları döner, telefon içermez. */
  @Get()
  search(@Query() query: SearchCandidatesDto) {
    return this.candidatesService.search(query);
  }

  /** Detay (telefon dahil) — giriş yapan her üyelik türü görebilir; rol/üyelik bazlı yapay engel yok. */
  @UseGuards(JwtAuthGuard)
  @Get(":id")
  findOne(@Param("id") id: string) {
    return this.candidatesService.findOne(id);
  }
}