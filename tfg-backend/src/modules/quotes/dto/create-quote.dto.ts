import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { InsuranceCompany } from 'src/modules/work-orders/domain/enums/insurance-company.enum';
import { CreateRepuestoPresupuestoDto } from './create-repuesto-presupuesto.dto';

export class CreateQuoteDto {
  @IsUUID()
  @IsOptional()
  vehiculoId?: string;

  @IsUUID()
  @IsOptional()
  ordenTrabajoId?: string;

  @IsUUID()
  @IsNotEmpty()
  creadoPor!: string;

  @IsBoolean()
  @IsOptional()
  esSiniestro?: boolean;

  @IsEnum(InsuranceCompany)
  @IsOptional()
  companiaSeguro?: InsuranceCompany;

  @IsString()
  @IsOptional()
  numeroSiniestro?: string;

  @IsString()
  @IsOptional()
  numeroCleas?: string;

  @IsInt()
  @Min(1)
  @IsOptional()
  plazoValidez?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  moChapa?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  moMecanica?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  pintura?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  repuestos?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  varios?: number;

  @IsString()
  @IsOptional()
  observaciones?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateRepuestoPresupuestoDto)
  @IsOptional()
  repuestoItems?: CreateRepuestoPresupuestoDto[];

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  fotosTempKeys?: string[];
}
