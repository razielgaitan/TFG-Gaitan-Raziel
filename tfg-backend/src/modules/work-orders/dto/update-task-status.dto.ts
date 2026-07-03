import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { EstadoTarea } from '../domain/enums/estado-tarea.enum';

export class UpdateTaskStatusDto {
  @IsEnum(EstadoTarea)
  estado!: EstadoTarea;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  motivo_rechazo?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  comentario?: string;
}
