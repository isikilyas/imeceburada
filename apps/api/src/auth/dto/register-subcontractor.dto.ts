import { Transform } from "class-transformer";
import { ArrayMinSize, IsArray, IsEmail, IsIn, IsOptional, IsString, Length, MinLength } from "class-validator";
import { AccountCategory, accountCategoriesForRole } from "@imeceburada/shared";

export class RegisterSubcontractorDto {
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

  @IsArray()
  @ArrayMinSize(1)
  @IsString({ each: true })
  @Length(2, 60, { each: true })
  tradeCategories!: string[];

  @IsOptional()
  @IsString()
  description?: string;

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
   * boş geçilirse SubcontractorProfile.accountCategory kolonunun veritabanı
   * varsayılanı (TASERON) kullanılır.
   */
  @IsOptional()
  @IsIn(accountCategoriesForRole("SUBCONTRACTOR"))
  accountCategory?: AccountCategory;
}
