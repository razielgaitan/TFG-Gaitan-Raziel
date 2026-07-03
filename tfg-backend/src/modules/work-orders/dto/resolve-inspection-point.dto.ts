import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { ResultadoPunto } from '../domain/enums/resultado-punto.enum';

export class ResolveInspectionPointDto {
  @IsEnum(ResultadoPunto)
  resultado!: ResultadoPunto;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  nota?: string;
}
