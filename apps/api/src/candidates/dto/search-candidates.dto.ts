import { Type } from "class-transformer";
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from "class-validator";
import { AccountCategory, accountCategoriesForRole, EXCAVATION_MACHINE_TYPE_VALUES } from "@imeceburada/shared";

export class SearchCandidatesDto {
  @IsOptional()
  @IsString()
  tradeCategory?: string;

  /** Usta/Kalfa veya Teknik Kadro — kayıt sırasında seçilen üyelik türüne göre daraltma. */
  @IsOptional()
  @IsIn(accountCategoriesForRole("CANDIDATE"))
  accountCategory?: AccountCategory;

  @IsOptional()
  @IsString()
  city?: string;

  @IsOptional()
  @IsString()
  district?: string;

  /** Sadece tradeCategory "HAFRIYAT_OPERATORU" ile birlikte anlamlı bir filtre. */
  @IsOptional()
  @IsIn(EXCAVATION_MACHINE_TYPE_VALUES)
  machineSpecialty?: string;

  /** skills alanında (serbest metin) kısmi eşleşme araması — tüm mesleklerde kullanılabilir. */
  @IsOptional()
  @IsString()
  @MaxLength(60)
  skill?: string;

  /** Genel arama kutusu — ad, meslek ve yetenek alanlarında birlikte arar. */
  @IsOptional()
  @IsString()
  @MaxLength(60)
  q?: string;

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