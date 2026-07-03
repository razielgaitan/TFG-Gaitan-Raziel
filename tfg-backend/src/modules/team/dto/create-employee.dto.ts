import {
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsString,
  IsStrongPassword,
  Matches,
} from 'class-validator';
import { UserRole } from 'src/modules/iam/domain/enums/user-role.enum';

export class CreateEmployeeDto {
  @IsNotEmpty()
  @IsString()
  nombreCompleto!: string;

  @IsNotEmpty()
  @IsEmail()
  correo!: string;

  @IsNotEmpty()
  @IsString()
  @Matches(/^[a-zA-Z0-9_.-]{3,30}$/, {
    message:
      'El nombre de usuario solo puede contener letras, números, guiones bajos, puntos y guiones (3-30 caracteres)',
  })
  nombreUsuario!: string;

  @IsNotEmpty()
  @IsStrongPassword(
    {
      minLength: 8,
      minLowercase: 1,
      minUppercase: 1,
      minNumbers: 1,
      minSymbols: 0,
    },
    {
      message:
        'La contraseña debe tener al menos 8 caracteres, una mayúscula, una minúscula y un número.',
    },
  )
  contrasena!: string;

  @IsNotEmpty()
  @IsEnum(UserRole)
  rol!: UserRole;
}
