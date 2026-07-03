import {
  IsBoolean,
  IsHexColor,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Min,
} from 'class-validator';

export class CreateStageDto {
  @IsNotEmpty()
  @IsString()
  nombre!: string;

  @IsHexColor()
  color!: string;

  @IsInt()
  @Min(0)
  orden!: number;

  @IsOptional()
  @IsBoolean()
  esPredeterminada?: boolean;

  @IsOptional()
  @IsBoolean()
  esBloqueante?: boolean;

  @IsOptional()
  @IsBoolean()
  notificaCliente?: boolean;

  @IsOptional()
  @IsUUID()
  encargadoId?: string | null;
}
