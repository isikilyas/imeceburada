import { Transform } from "class-transformer";
import { IsEmail, IsString, MinLength } from "class-validator";

export class RequestEmailChangeDto {
  @Transform(({ value }) => (typeof value === "string" ? value.trim().toLowerCase() : value))
  @IsEmail()
  newEmail!: string;

  @IsString()
  @MinLength(1)
  password!: string;
}
