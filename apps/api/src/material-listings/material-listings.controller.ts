import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";
import { FilesInterceptor } from "@nestjs/platform-express";
import { MaterialListingsService, MAX_MATERIAL_LISTING_PHOTOS } from "./material-listings.service";
import { photoUploadOptions, finalizeUploadedImage } from "../common/photo-upload.util";
import { CreateMaterialListingDto } from "./dto/create-material-listing.dto";
import { UpdateMaterialListingDto } from "./dto/update-material-listing.dto";
import { SearchMaterialListingsDto } from "./dto/search-material-listings.dto";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { RolesGuard } from "../auth/guards/roles.guard";
import { Roles } from "../auth/decorators/roles.decorator";
import { MembershipGuard } from "../membership/guards/membership.guard";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { RequestUser } from "../auth/types/request-user";

@Controller("material-listings")
export class MaterialListingsController {
  constructor(private materialListingsService: MaterialListingsService) {}

  @Get()
  search(@Query() query: SearchMaterialListingsDto) {
    return this.materialListingsService.search(query);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles("SUPPLIER")
  @Get("mine")
  findMine(@CurrentUser() user: RequestUser) {
    return this.materialListingsService.findMine(user);
  }

  /** Detay — misafir kullanıcı içerik/iletişim göremesin diye giriş zorunlu. */
  @UseGuards(JwtAuthGuard)
  @Get(":id")
  findOne(@Param("id") id: string) {
    return this.materialListingsService.findOne(id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard, MembershipGuard)
  @Roles("SUPPLIER")
  @Post()
  create(@CurrentUser() user: RequestUser, @Body() dto: CreateMaterialListingDto) {
    return this.materialListingsService.create(user, dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles("SUPPLIER")
  @Patch(":id")
  update(@CurrentUser() user: RequestUser, @Param("id") id: string, @Body() dto: UpdateMaterialListingDto) {
    return this.materialListingsService.update(user, id, dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles("SUPPLIER")
  @Delete(":id")
  remove(@CurrentUser() user: RequestUser, @Param("id") id: string) {
    return this.materialListingsService.remove(user, id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles("SUPPLIER")
  @Post(":id/photos")
  @UseInterceptors(FilesInterceptor("photos", MAX_MATERIAL_LISTING_PHOTOS, photoUploadOptions("materials")))
  uploadPhotos(
    @CurrentUser() user: RequestUser,
    @Param("id") id: string,
    @UploadedFiles() files: Express.Multer.File[],
  ) {
    if (!files?.length) throw new BadRequestException("Dosya bulunamadı");
    return this.materialListingsService.addPhotos(
      user,
      id,
      files.map((file) => finalizeUploadedImage(file)),
    );
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles("SUPPLIER")
  @Delete(":id/photos")
  removePhoto(@CurrentUser() user: RequestUser, @Param("id") id: string, @Body("url") url: string) {
    if (!url) throw new BadRequestException("Silinecek görsel belirtilmedi");
    return this.materialListingsService.removePhoto(user, id, url);
  }
}