import {
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import { CategoriaRepuesto } from 'src/modules/spare-parts/domain/enums/categoria-repuesto.enum';

export class CreateRepuestoPresupuestoDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  descripcion!: string;

  @IsString()
  @IsOptional()
  @MaxLength(100)
  marca?: string;

  @IsNumber()
  @Min(1)
  @IsOptional()
  cantidad?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  precioUnitario?: number;

  @IsEnum(CategoriaRepuesto)
  @IsOptional()
  categoria?: CategoriaRepuesto;
}
