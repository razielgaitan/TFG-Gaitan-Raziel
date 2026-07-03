import {
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  IsInt,
  Min,
  Max,
} from 'class-validator';
import { Type } from 'class-transformer';
import { EstadoRepuesto } from '../domain/enums/part-status.enum';

export enum SortOrderRepuesto {
  ASC = 'ASC',
  DESC = 'DESC',
}

export enum SortByRepuesto {
  NRO_REPUESTO = 'nro_repuesto',
  FECHA_REMITO = 'fecha_remito',
  NRO_SINIESTRO = 'nro_siniestro',
}

export class QuerySparePartsDto {
  @IsString()
  @IsOptional()
  search?: string;

  @IsEnum(EstadoRepuesto)
  @IsOptional()
  estado?: EstadoRepuesto;

  @IsUUID()
  @IsOptional()
  workOrderId?: string;

  @IsUUID()
  @IsOptional()
  presupuestoId?: string;

  @IsEnum(SortByRepuesto)
  @IsOptional()
  sortBy?: SortByRepuesto;

  @IsEnum(SortOrderRepuesto)
  @IsOptional()
  sortOrder?: SortOrderRepuesto;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  page?: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  @IsOptional()
  limit?: number;
}
