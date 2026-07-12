export interface Stage {
  id: string;
  tenantId: string;
  nombre: string;
  color: string;
  orden: number;
  es_predeterminada: boolean;
  es_bloqueante?: boolean;
  notifica_cliente?: boolean;
  encargado_id?: string | null;
  encargado?: { id: string; fullName: string } | null;
}

export interface CreateStageDto {
  nombre: string;
  color: string;
  orden: number;
  esPredeterminada?: boolean;
  esBloqueante?: boolean;
  notificaCliente?: boolean;
  encargadoId?: string | null;
  tiposTareaIds?: string[];
}

export interface UpdateStageDto {
  nombre?: string;
  color?: string;
  orden?: number;
  esPredeterminada?: boolean;
  esBloqueante?: boolean;
  notificaCliente?: boolean;
  encargadoId?: string | null;
  tiposTareaIds?: string[];
}

export interface ReorderStagesDto {
  stages: { id: string; order: number }[];
}

export interface Location {
  id: string;
  tenantId: string;
  nombre: string;
  direccion: string | null;
  descripcion: string | null;
  fecha_creacion: string;
  fecha_actualizacion: string;
}

export interface CreateLocationDto {
  nombre: string;
  direccion?: string;
  descripcion?: string;
}

export interface UpdateLocationDto {
  nombre?: string;
  direccion?: string;
  descripcion?: string;
}

export interface InspectionPoint {
  id: string;
  descripcion: string;
  orden: number;
  activo: boolean;
  fecha_creacion: string;
}

export interface CreateInspectionPointDto {
  descripcion: string;
  orden?: number;
}

export interface UpdateInspectionPointDto {
  descripcion?: string;
  orden?: number;
  activo?: boolean;
}