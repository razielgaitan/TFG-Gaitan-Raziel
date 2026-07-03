import { OmitType, PartialType } from '@nestjs/mapped-types';
import { IsNotEmpty, IsString, Matches } from 'class-validator';
import { CreateEmployeeDto } from './create-employee.dto';

export class UpdateEmployeeDto extends PartialType(
  OmitType(CreateEmployeeDto, ['nombreUsuario', 'contrasena'] as const),
) {
  @IsNotEmpty()
  @IsString()
  @Matches(/^[a-zA-Z0-9_.-]{3,30}$/, {
    message:
      'El nombre de usuario solo puede contener letras, números, guiones bajos, puntos y guiones (3-30 caracteres)',
  })
  nombreUsuario!: string;
}
