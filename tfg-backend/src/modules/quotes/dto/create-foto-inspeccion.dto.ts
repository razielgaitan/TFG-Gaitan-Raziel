import { IsNotEmpty, IsString, IsUrl } from 'class-validator';

export class CreateFotoInspeccionDto {
  @IsString()
  @IsNotEmpty()
  @IsUrl()
  url!: string;
}
