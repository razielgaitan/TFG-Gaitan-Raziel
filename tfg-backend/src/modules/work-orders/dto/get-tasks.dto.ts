import { IsEnum, IsOptional, IsUUID } from 'class-validator';
import { EstadoTarea } from '../domain/enums/estado-tarea.enum';

export class GetTasksDto {
  @IsUUID()
  @IsOptional()
  workOrderId?: string;

  @IsUUID()
  @IsOptional()
  stageId?: string;

  @IsEnum(EstadoTarea)
  @IsOptional()
  estado?: EstadoTarea;
}
