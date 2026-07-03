import { Transform } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
} from 'class-validator';
import { PrioridadOrdenTrabajo } from '../domain/enums/prioridad-orden-trabajo.enum';
import { InsuranceCompany } from '../domain/enums/insurance-company.enum';
import { ElementoVehiculo } from '../domain/enums/vehicle-item.enum';
import { ElementoPersonal } from '../domain/enums/personal-item.enum';

export class UpdateWorkOrderDto {
  @IsOptional()
  @IsString()
  descripcion?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  nivel_combustible?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  kilometraje?: number;

  @IsOptional()
  @IsDateString()
  fecha_estimada_entrega?: string;

  @IsOptional()
  @IsBoolean()
  es_siniestro?: boolean;

  @IsOptional()
  @IsEnum(InsuranceCompany)
  compania_seguro?: InsuranceCompany;

  @IsOptional()
  @IsString()
  numero_siniestro?: string;

  @IsEnum(PrioridadOrdenTrabajo)
  @IsOptional()
  prioridad?: PrioridadOrdenTrabajo;

  @IsArray()
  @IsEnum(ElementoVehiculo, { each: true })
  @IsOptional()
  elementos_vehiculo?: ElementoVehiculo[];

  @IsArray()
  @IsEnum(ElementoPersonal, { each: true })
  @IsOptional()
  elementos_personales?: ElementoPersonal[];

  @IsBoolean()
  @IsOptional()
  vehiculo_lavado?: boolean;

  @Transform(({ value }: { value: unknown }) => {
    if (value === 'true') return true;
    if (value === 'false') return false;
    return value;
  })
  @IsBoolean()
  @IsOptional()
  tarjeta_verde?: boolean;

  @IsUUID()
  @IsOptional()
  ubicacion_actual_id?: string;

  @IsUUID()
  @IsOptional()
  creado_por?: string;
}
