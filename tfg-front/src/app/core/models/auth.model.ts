export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  mustChangePassword?: boolean;
  user: {
    id: string;
    correo: string;
    rol: string;
    nombre_completo: string;
  };
}
