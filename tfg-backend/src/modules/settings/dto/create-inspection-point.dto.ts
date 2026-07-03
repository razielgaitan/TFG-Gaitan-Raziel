import { IsInt, IsOptional, IsString, Min, MaxLength } from 'class-validator';

export class CreateInspectionPointDto {
  @IsString()
  @MaxLength(300)
  descripcion!: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  orden?: number;
}
