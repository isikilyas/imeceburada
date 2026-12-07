import { Transform } from "class-transformer";
import { IsEmail, IsIn, IsInt, IsOptional, IsString, Min, MinLength } from "class-validator";
import { AccountCategory, accountCategoriesForRole } from "@imeceburada/shared";

export class RegisterCandidateDto {
  @Transform(({ value }) => (typeof value === "string" ? value.trim().toLowerCase() : value))
  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(8)
  password!: string;

  @IsString()
  fullName!: string;

  @IsString()
  city!: string;

  @IsOptional()
  @IsString()
  district?: string;

  /**
   * Zorunlu — piyasa endeksine (ücret/fiyat) girilen verilerin doğruluğunu
   * korumak için her telefon numarası tek bir hesaba bağlıdır. Ayrıca
   * doğrulama kodu istenmez.
   */
  @IsString()
  @MinLength(10)
  phone!: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  expectedSalaryMin?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  expectedSalaryMax?: number;

  /**
   * Opsiyonel — mobil uygulama henüz bu alanı göndermiyor (Aşama 6'da eklenecek);
   * boş geçilirse CandidateProfile.accountCategory kolonunun veritabanı
   * varsayılanı (USTA_KALFA) kullanılır.
   */
  @IsOptional()
  @IsIn(accountCategoriesForRole("CANDIDATE"))
  accountCategory?: AccountCategory;
}
