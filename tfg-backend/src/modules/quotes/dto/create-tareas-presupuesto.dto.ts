import { Type } from 'class-transformer';
import { ArrayMinSize, IsArray, IsUUID, ValidateNested } from 'class-validator';

export class TareaMatrizItemDto {
  @IsUUID()
  piezaId!: string;

  @IsUUID()
  tipoTareaId!: string;
}

export class CreateTareasPresupuestoDto {
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => TareaMatrizItemDto)
  tareas!: TareaMatrizItemDto[];
}
