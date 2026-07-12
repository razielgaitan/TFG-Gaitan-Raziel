import { PartStatus } from '../../work-orders/models/work-order.model';

export interface RepuestoOrdenTrabajo {
  id: string;
  estado: string;
  vehiculo?: {
    patente: string;
    marca: string;
    modelo: string;
  };
}

export interface Repuesto {
  id: string;
  tenantId: string;
  orden_trabajo_id: string | null;
  orden_trabajo: RepuestoOrdenTrabajo | null;
  presupuesto_id: string | null;
  categoria_id: string | null;
  nro_repuesto: string | null;
  descripcion: string;
  marca: string | null;
  cantidad: string;
  precio_unitario: string;
  estado: PartStatus;
  es_bloqueante: boolean;
  separado: boolean;
  fecha_estimada_llegada: string | null;
  fecha_remito: string | null;
  nro_remito: string | null;
  proveedor: string | null;
  compania: string | null;
  nro_siniestro: string | null;
  notas: string | null;
  fecha_creacion: string;
  fecha_actualizacion: string;
}

export interface RepuestosPage {
  data: Repuesto[];
  total: number;
  page: number;
  limit: number;
}

export type RepuestoSortBy = 'nro_repuesto' | 'fecha_remito' | 'nro_siniestro';

export interface GetRepuestosDto {
  search?: string;
  estado?: PartStatus;
  categoria_id?: string;
  page?: number;
  limit?: number;
  sortBy?: RepuestoSortBy;
  sortOrder?: 'ASC' | 'DESC';
}

export type UpdateRepuestoDto = Partial<CreateRepuestoDto>;

export interface CreateRepuestoDto {
  descripcion: string;
  marca?: string;
  cantidad: number;
  precioUnitario?: number;
  estado?: PartStatus;
  esBloqueante?: boolean;
  separado?: boolean;
  nroRemito?: string;
  fechaRemito?: string;
  proveedor?: string;
  compania?: string;
  nroSiniestro?: string;
  notas?: string;
  categoriaId?: string;
  fechaEstimadaLlegada?: string;
}
