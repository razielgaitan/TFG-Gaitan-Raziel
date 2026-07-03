import { IsEmail, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateClientDto {
  @IsNotEmpty()
  @IsString()
  nombre_completo!: string;

  @IsNotEmpty()
  @IsString()
  telefono!: string;

  @IsOptional()
  @IsString()
  telefono_auxiliar?: string;

  @IsOptional()
  @IsEmail()
  correo?: string;

  @IsOptional()
  @IsString()
  domicilio?: string;

  @IsOptional()
  @IsString()
  localidad?: string;
}
