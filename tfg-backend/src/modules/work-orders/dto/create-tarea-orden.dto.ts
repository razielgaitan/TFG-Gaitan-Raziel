import { IsNotEmpty, IsUUID } from 'class-validator';

export class CreateTareaOrdenDto {
  @IsUUID()
  @IsNotEmpty()
  piezaId!: string;

  @IsUUID()
  @IsNotEmpty()
  tipoTareaId!: string;
}
