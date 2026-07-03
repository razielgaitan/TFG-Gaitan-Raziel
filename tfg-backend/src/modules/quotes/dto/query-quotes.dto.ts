import {
  IsDateString,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { EstadoPresupuesto } from '../domain/enums/estado-presupuesto.enum';

export enum QuotesSortBy {
  FECHA_CREACION = 'fecha_creacion',
  IMPORTE_TOTAL = 'importe_total',
  NUMERO_PRESUPUESTO = 'numero_presupuesto',
}

export enum SortOrder {
  ASC = 'ASC',
  DESC = 'DESC',
}

export class QueryQuotesDto {
  @IsEnum(EstadoPresupuesto)
  @IsOptional()
  estado?: EstadoPresupuesto;

  @IsUUID()
  @IsOptional()
  vehiculoId?: string;

  @IsString()
  @IsOptional()
  search?: string;

  @IsDateString()
  @IsOptional()
  fechaDesde?: string;

  @IsDateString()
  @IsOptional()
  fechaHasta?: string;

  @IsEnum(QuotesSortBy)
  @IsOptional()
  sortBy?: QuotesSortBy;

  @IsEnum(SortOrder)
  @IsOptional()
  sortOrder?: SortOrder;

  @IsInt()
  @Min(1)
  @Type(() => Number)
  @IsOptional()
  page?: number;

  @IsInt()
  @Min(1)
  @Type(() => Number)
  @IsOptional()
  limit?: number;
}
