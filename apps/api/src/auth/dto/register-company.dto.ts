import { Transform } from "class-transformer";
import { IsEmail, IsIn, IsInt, IsOptional, IsString, Min, MinLength } from "class-validator";
import { AccountCategory, accountCategoriesForRole } from "@imeceburada/shared";

export class RegisterCompanyDto {
  @Transform(({ value }) => (typeof value === "string" ? value.trim().toLowerCase() : value))
  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(8)
  password!: string;

  @IsString()
  companyName!: string;

  @IsString()
  city!: string;

  @IsOptional()
  @IsString()
  district?: string;

  @IsOptional()
  @IsString()
  sector?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  maxSalaryOffer?: number;

  /**
   * Zorunlu — piyasa endeksine (ücret/fiyat) girilen verilerin doğruluğunu
   * korumak için her telefon numarası tek bir hesaba bağlıdır. Ayrıca
   * doğrulama kodu istenmez.
   */
  @IsString()
  @MinLength(10)
  phone!: string;

  /**
   * Opsiyonel — mobil uygulama henüz bu alanı göndermiyor (Aşama 6'da eklenecek);
   * boş geçilirse CompanyProfile.accountCategory kolonunun veritabanı
   * varsayılanı (ANA_FIRMA) kullanılır.
   */
  @IsOptional()
  @IsIn(accountCategoriesForRole("COMPANY"))
  accountCategory?: AccountCategory;
}
