import { IsOptional, IsString, MinLength } from "class-validator";

export class CreateSiteDto {
  @IsString()
  @MinLength(2)
  name!: string;

  @IsString()
  city!: string;

  @IsOptional()
  @IsString()
  district?: string;

  @IsOptional()
  @IsString()
  address?: string;
}
