import { IsBoolean, IsEmail, IsIn, IsInt, IsOptional, IsString, Min, MaxLength } from "class-validator";
import { CompanyAccountType } from "@prisma/client";

export class UpdateCompanyProfileDto {
  @IsOptional()
  @IsIn(["INDIVIDUAL", "COMPANY"])
  accountType?: CompanyAccountType;

  @IsOptional()
  @IsString()
  companyName?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  maxSalaryOffer?: number;

  @IsOptional()
  @IsBoolean()
  phoneVisible?: boolean;

  @IsOptional()
  @IsString()
  city?: string;

  @IsOptional()
  @IsString()
  district?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  address?: string;

  @IsOptional()
  @IsString()
  sector?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;

  @IsOptional()
  @IsString()
  authorizedPersonName?: string;

  @IsOptional()
  @IsString()
  taxOffice?: string;

  @IsOptional()
  @IsString()
  taxNumber?: string;

  @IsOptional()
  @IsString()
  mersisNumber?: string;

  @IsOptional()
  @IsString()
  website?: string;

  @IsOptional()
  @IsEmail()
  companyEmail?: string;

  @IsOptional()
  @IsBoolean()
  notifyByEmail?: boolean;

  @IsOptional()
  @IsBoolean()
  hasActivityCertificate?: boolean;
}
