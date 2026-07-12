export interface Vehicle {
  id: string;
  tenantId: string;
  patente: string;
  marca: string;
  modelo: string;
  anio: number;
  color: string;
  numero_chasis: string | null;
  cliente_id: string;
  fecha_creacion: string;
  fecha_actualizacion: string;
  cliente: {
    id: string;
    nombre_completo: string;
    telefono: string;
    correo: string;
  } | null;
}

export interface VehicleQueryParams {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
  search?: string;
}

export interface UpdateVehicleDto {
  patente?: string;
  marca?: string;
  modelo?: string;
  anio?: number;
  color?: string;
  numero_chasis?: string | null;
  cliente_id?: string;
}

export interface ClientOption {
  id: string;
  fullName: string;
  phone: string;
}

export interface VehicleDialogData {
  preselectedClientId?: string;
  preselectedClientName?: string;
}