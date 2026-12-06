import { IsString, Length } from "class-validator";

export class CreatePortfolioItemDto {
  @IsString()
  @Length(2, 80)
  title!: string;
}
