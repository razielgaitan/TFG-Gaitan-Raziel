import {
  IsArray,
  IsBoolean,
  IsDate,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { PrioridadOrdenTrabajo } from '../domain/enums/prioridad-orden-trabajo.enum';
import { InsuranceCompany } from '../domain/enums/insurance-company.enum';
import { ElementoVehiculo } from '../domain/enums/vehicle-item.enum';
import { ElementoPersonal } from '../domain/enums/personal-item.enum';
import { CreateRepuestoOrdenDto } from './create-repuesto-orden.dto';
import { CreateTareaOrdenDto } from './create-tarea-orden.dto';

export class CreateWorkOrderDto {
  @IsUUID()
  @IsNotEmpty()
  vehiculo_id!: string;

  @IsEnum(PrioridadOrdenTrabajo)
  @IsOptional()
  prioridad?: PrioridadOrdenTrabajo;

  @IsString()
  @IsOptional()
  descripcion?: string;

  @IsOptional()
  @IsDate()
  @Type(() => Date)
  fecha_estimada_entrega?: Date;

  @IsNumber()
  @IsOptional()
  @Min(0)
  @Max(100)
  nivel_combustible?: number;

  @IsNumber()
  @IsOptional()
  @Min(0)
  kilometraje?: number;

  @IsEnum(InsuranceCompany)
  @IsOptional()
  compania_seguro?: InsuranceCompany;

  @IsString()
  @IsOptional()
  numero_siniestro?: string;

  @IsBoolean()
  @IsOptional()
  es_siniestro?: boolean;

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

  @IsUUID()
  @IsOptional()
  presupuesto_id?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateRepuestoOrdenDto)
  @IsOptional()
  repuestosItems?: CreateRepuestoOrdenDto[];

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateTareaOrdenDto)
  @IsOptional()
  tareasItems?: CreateTareaOrdenDto[];
}
