import {
  IsString,
  IsOptional,
  IsNumber,
  IsEnum,
  IsUUID,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { VehicleBrand } from '../domain/enums/vehicle-brand.enum';

export class UpdateVehicleDto {
  @IsString()
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.toUpperCase().replace(/\s/g, '') : value,
  )
  patente?: string;

  @IsEnum(VehicleBrand)
  @IsOptional()
  marca?: VehicleBrand;

  @IsString()
  @IsOptional()
  modelo?: string;

  @IsNumber()
  @IsOptional()
  anio?: number;

  @IsString()
  @IsOptional()
  color?: string;

  @IsString()
  @IsOptional()
  numero_chasis?: string;

  @IsUUID()
  @IsOptional()
  cliente_id?: string;
}
