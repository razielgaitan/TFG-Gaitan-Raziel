import {
  IsDateString,
  IsEnum,
  IsInt,
  IsOptional,
  Max,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { EstadoTurno } from '../domain/enums/estado-turno.enum';
import { TipoTurno } from '../domain/enums/tipo-turno.enum';

export class QueryTurnosDto {
  @IsEnum(EstadoTurno)
  @IsOptional()
  estado?: EstadoTurno;

  @IsEnum(TipoTurno)
  @IsOptional()
  tipo?: TipoTurno;

  @IsDateString()
  @IsOptional()
  desde?: string;

  @IsDateString()
  @IsOptional()
  hasta?: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  page?: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(200)
  @IsOptional()
  limit?: number;
}
