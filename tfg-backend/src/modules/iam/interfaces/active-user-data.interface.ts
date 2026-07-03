import { UserRole } from '../domain/enums/user-role.enum';

export interface ActiveUserData {
  sub: string;
  correo: string;
  nombre_completo: string;
  rol: UserRole;
}
