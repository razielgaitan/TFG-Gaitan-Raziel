import { UserRole } from '../../../core/enums/user-role.enum';

export interface Employee {
  id: string;
  tenantId: string;
  nombre_completo: string;
  correo: string;
  nombre_usuario: string | null;
  rol: string;
  activo: boolean;
  fecha_creacion: string;
  fecha_actualizacion: string;
  ultimo_inicio_sesion: string | null;
}

export interface CreateEmployeeDto {
  nombreCompleto: string;
  correo: string;
  nombreUsuario: string;
  contrasena?: string;
  rol: UserRole;
}