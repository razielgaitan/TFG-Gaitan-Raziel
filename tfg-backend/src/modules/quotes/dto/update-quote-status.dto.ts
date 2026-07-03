import { IsEnum, IsNotEmpty } from 'class-validator';
import { EstadoPresupuesto } from '../domain/enums/estado-presupuesto.enum';

export class UpdateQuoteStatusDto {
  @IsEnum(EstadoPresupuesto)
  @IsNotEmpty()
  estado!: EstadoPresupuesto;
}
