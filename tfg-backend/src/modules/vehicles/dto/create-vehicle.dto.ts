import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsNumber,
  IsEmail,
  IsEnum,
  ValidateIf,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { VehicleBrand } from '../domain/enums/vehicle-brand.enum';

export class CreateVehicleDto {
  @IsString()
  @IsNotEmpty()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.toUpperCase().replace(/\s/g, '') : value,
  )
  patente!: string;

  @IsEnum(VehicleBrand)
  marca!: VehicleBrand;

  @IsString()
  @IsNotEmpty()
  modelo!: string;

  @IsNumber()
  @IsOptional()
  anio!: number;

  @IsString()
  @IsOptional()
  color?: string;

  @IsString()
  @IsOptional()
  numero_chasis?: string;

  // --- DATOS DEL CLIENTE ---

  @IsString()
  @IsOptional()
  cliente_id?: string;

  @ValidateIf((o: CreateVehicleDto) => !o.cliente_id)
  @IsString()
  @IsNotEmpty()
  clientName!: string;

  @ValidateIf((o: CreateVehicleDto) => !o.cliente_id)
  @IsString()
  @IsNotEmpty()
  clientPhone!: string;

  @IsString()
  @IsOptional()
  clientPhoneAux?: string;

  @ValidateIf((o: CreateVehicleDto) => !o.cliente_id)
  @IsEmail()
  @IsOptional()
  clientEmail?: string;
}
