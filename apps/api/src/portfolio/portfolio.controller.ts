import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";
import { FilesInterceptor } from "@nestjs/platform-express";
import { PortfolioService, MAX_PORTFOLIO_PHOTOS_PER_ITEM } from "./portfolio.service";
import { photoUploadOptions, finalizeUploadedImage } from "../common/photo-upload.util";
import { CreatePortfolioItemDto } from "./dto/create-portfolio-item.dto";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { RolesGuard } from "../auth/guards/roles.guard";
import { Roles } from "../auth/decorators/roles.decorator";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { RequestUser } from "../auth/types/request-user";

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("COMPANY", "SUBCONTRACTOR")
@Controller("portfolio")
export class PortfolioController {
  constructor(private portfolioService: PortfolioService) {}

  @Get("mine")
  findMine(@CurrentUser() user: RequestUser) {
    return this.portfolioService.findMine(user);
  }

  @Post()
  create(@CurrentUser() user: RequestUser, @Body() dto: CreatePortfolioItemDto) {
    return this.portfolioService.create(user, dto);
  }

  @Delete(":id")
  remove(@CurrentUser() user: RequestUser, @Param("id") id: string) {
    return this.portfolioService.remove(user, id);
  }

  @Post(":id/photos")
  @UseInterceptors(FilesInterceptor("photos", MAX_PORTFOLIO_PHOTOS_PER_ITEM, photoUploadOptions("portfolio")))
  uploadPhotos(
    @CurrentUser() user: RequestUser,
    @Param("id") id: string,
    @UploadedFiles() files: Express.Multer.File[],
  ) {
    if (!files?.length) throw new BadRequestException("Dosya bulunamadı");
    return this.portfolioService.addPhotos(
      user,
      id,
      files.map((file) => finalizeUploadedImage(file)),
    );
  }

  @Delete(":id/photos")
  removePhoto(@CurrentUser() user: RequestUser, @Param("id") id: string, @Body("url") url: string) {
    if (!url) throw new BadRequestException("Silinecek görsel belirtilmedi");
    return this.portfolioService.removePhoto(user, id, url);
  }
}
