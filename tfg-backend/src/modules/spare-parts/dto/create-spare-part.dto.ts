import {
  IsBoolean,
  IsEnum,
  IsString,
  IsOptional,
  IsNumber,
  IsDateString,
  MaxLength,
  Min,
} from 'class-validator';
import { EstadoRepuesto } from '../domain/enums/part-status.enum';
import { CategoriaRepuesto } from '../domain/enums/categoria-repuesto.enum';

export class CreateSparePartDto {
  @IsString()
  @IsOptional()
  @MaxLength(200)
  descripcion?: string;

  @IsString()
  @IsOptional()
  @MaxLength(100)
  marca?: string;

  @IsNumber()
  @Min(1)
  @IsOptional()
  cantidad?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  precioUnitario?: number;

  @IsBoolean()
  @IsOptional()
  esBloqueante?: boolean;

  @IsBoolean()
  @IsOptional()
  separado?: boolean;

  @IsEnum(CategoriaRepuesto)
  @IsOptional()
  categoria?: CategoriaRepuesto;

  @IsEnum(EstadoRepuesto)
  @IsOptional()
  estado?: EstadoRepuesto;

  @IsDateString()
  @IsOptional()
  fechaEstimadaLlegada?: string;

  @IsDateString()
  @IsOptional()
  fechaRemito?: string;

  @IsString()
  @IsOptional()
  @MaxLength(100)
  nroRemito?: string;

  @IsString()
  @IsOptional()
  @MaxLength(200)
  proveedor?: string;

  @IsString()
  @IsOptional()
  @MaxLength(200)
  compania?: string;

  @IsString()
  @IsOptional()
  @MaxLength(100)
  nroSiniestro?: string;

  @IsString()
  @IsOptional()
  notas?: string;
}
