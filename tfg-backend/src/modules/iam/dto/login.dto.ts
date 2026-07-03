import { IsNotEmpty, IsString, MinLength } from 'class-validator';

export class LoginDto {
  @IsString()
  @IsNotEmpty({ message: 'El identificador es obligatorio' })
  identifier!: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(6, { message: 'La contraseña es obligatoria' })
  password!: string;
}
