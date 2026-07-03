import { IsString, IsUUID, IsOptional } from 'class-validator';

export class CreateTaskDto {
  @IsUUID()
  @IsOptional()
  workOrderId?: string;

  @IsUUID()
  @IsOptional()
  presupuestoId?: string;

  @IsString()
  @IsOptional()
  descripcion?: string;
}
