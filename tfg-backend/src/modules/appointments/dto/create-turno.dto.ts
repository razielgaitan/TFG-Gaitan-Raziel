import {
  IsDateString,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
} from 'class-validator';
import { PrioridadTurno } from '../domain/enums/prioridad-turno.enum';
import { TipoTurno } from '../domain/enums/tipo-turno.enum';

export class CreateTurnoDto {
  @IsDateString()
  fecha!: string;

  @IsOptional()
  @IsString()
  @Matches(/^\d{2}:\d{2}$/, { message: 'hora debe tener formato HH:MM' })
  hora?: string;

  @IsString()
  @IsOptional()
  observaciones?: string;

  @IsEnum(PrioridadTurno)
  @IsOptional()
  prioridad?: PrioridadTurno;

  @IsEnum(TipoTurno)
  tipo!: TipoTurno;

  @IsUUID()
  @IsNotEmpty()
  vehiculo_id!: string;
}
