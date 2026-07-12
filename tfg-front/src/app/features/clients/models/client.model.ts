export interface Client {
  id: string;
  tenantId: string;
  nombre_completo: string;
  telefono: string;
  telefono_auxiliar?: string | null;
  correo?: string;
  domicilio?: string;
  localidad?: string;
  fecha_creacion: string;
  fecha_actualizacion: string;
  vehiculos?: ClientVehicle[];
}

export interface ClientVehicle {
  id: string;
  patente: string;
  marca: string;
  modelo: string;
  anio: number;
  color: string;
}

export interface CreateClientDto {
  nombre_completo: string;
  telefono: string;
  telefono_auxiliar?: string;
  correo?: string;
  domicilio?: string;
  localidad?: string;
}

export interface ClientWorkOrder {
  id: string;
  createdAt: string;
  completedAt: string | null;
  description: string;
  stageId: string;
  stage: {
    id: string;
    name: string;
  };
  vehicleId: string;
  vehicle: {
    id: string;
    plate: string;
    brand: string;
    model: string;
    year: number;
  };
}

export interface UpdateClientDto {
  nombre_completo?: string;
  telefono?: string;
  telefono_auxiliar?: string;
  correo?: string;
  domicilio?: string;
  localidad?: string;
}

export interface ClientQueryParams {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
  search?: string;
}

