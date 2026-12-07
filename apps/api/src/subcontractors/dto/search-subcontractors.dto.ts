import { Type } from "class-transformer";
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from "class-validator";
import { AccountCategory, accountCategoriesForRole } from "@imeceburada/shared";

export class SearchSubcontractorsDto {
  @IsOptional()
  @IsString()
  tradeCategory?: string;

  /** Taşeron/Hafriyat-Nakliye/Proje-Mühendislik/İSG-Denetim/Peyzaj — üyelik türüne göre daraltma. */
  @IsOptional()
  @IsIn(accountCategoriesForRole("SUBCONTRACTOR"))
  accountCategory?: AccountCategory;

  /** Firma adında serbest metin araması. */
  @IsOptional()
  @IsString()
  @MaxLength(60)
  q?: string;

  @IsOptional()
  @IsString()
  city?: string;

  @IsOptional()
  @IsString()
  district?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  pageSize?: number = 20;
}