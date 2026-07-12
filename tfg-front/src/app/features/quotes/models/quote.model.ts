export enum QuoteStatus {
  DRAFT    = 'borrador',
  APPROVED = 'aprobado',
  REJECTED = 'rechazado',
}

export const QUOTE_STATUS_LABELS: Record<QuoteStatus, string> = {
  [QuoteStatus.DRAFT]:    'Borrador',
  [QuoteStatus.APPROVED]: 'Aprobado',
  [QuoteStatus.REJECTED]: 'Rechazado',
};

export const SORT_FIELD_MAP: Record<string, string | null> = {
  quoteNumber: 'numero_presupuesto',
  vehicle: null,
  client: null,
  status: null,
  total: 'importe_total',
  date: 'fecha_creacion',
};

export const STATUS_BADGE: Record<QuoteStatus, { bg: string; color: string }> = {
  [QuoteStatus.DRAFT]: { bg: '#f1f5f9', color: '#64748b' },
  [QuoteStatus.APPROVED]: { bg: '#f0fdf4', color: '#16a34a' },
  [QuoteStatus.REJECTED]: { bg: '#fff1f2', color: '#e11d48' },
};

export interface QuoteJob {
  piezaId: string;
  tipoTareaId: string;
}

export interface QuoteTareaItem {
  id: string;
  pieza_id: string;
  tipo_tarea_id: string;
}

export interface QuoteFoto {
  id: string;
  presupuesto_id: string;
  url: string;
  signedUrl: string;
  fecha_creacion: string;
}

export interface QuotePart {
  id: string;
  descripcion: string;
  marca: string | null;
  cantidad: number;
  precio_unitario: string | null;
  nro_repuesto: string | null;
  categoria: string | null;
  estado: string | null;
  es_bloqueante: boolean;
  separado: boolean;
  fecha_estimada_llegada: string | null;
  proveedor: string | null;
  notas: string | null;
  fecha_creacion: string;
}

export interface Quote {
  id: string;
  tenantId: string;
  numero_presupuesto: string;
  vehiculo_id: string;
  vehiculo: {
    id: string;
    patente: string;
    marca: string;
    modelo: string;
    anio: number;
    color: string;
    cliente: { id: string; nombre_completo: string; telefono: string } | null;
  };
  creado_por: string | null;
  creadoPor: { id: string; nombre_completo: string; rol: string } | null;
  estado: QuoteStatus;
  es_siniestro: boolean;
  compania_seguro: string | null;
  numero_siniestro: string | null;
  numero_cleas: string | null;
  plazo_validez: number;
  mo_chapa: string;
  mo_mecanica: string;
  pintura: string;
  repuestos: string;
  varios: string;
  importe_total: string;
  observaciones: string | null;
  jobs: QuoteJob[];
  repuesto_items?: QuotePart[];
  orden_trabajo_id?: string | null;
  orden_trabajo?: { id: string; numero_orden: number } | null;
  fecha_creacion: string;
  fecha_actualizacion: string;
}

export interface QuoteListItem {
  id: string;
  numero_presupuesto: string;
  fecha_creacion: string;
  vehiculo: {
    patente: string;
    marca: string;
    modelo: string;
    cliente: { nombre_completo: string } | null;
  };
  estado: QuoteStatus;
  importe_total: string;
  es_siniestro: boolean;
  orden_trabajo_id?: string | null;
  orden_trabajo?: { id: string; numero_orden: number } | null;
}

export interface CreateQuoteDto {
  vehiculoId: string;
  creadoPor?: string;
  esSiniestro?: boolean;
  companiaSeguro?: string;
  numeroSiniestro?: string;
  numeroCleas?: string;
  plazoValidez?: number;
  moChapa?: number;
  moMecanica?: number;
  pintura?: number;
  repuestos?: number;
  varios?: number;
  observaciones?: string;
  repuestoItems?: CreateQuotePartDto[];
  fotosTempKeys?: string[];
  ordenTrabajoId?: string;
}

export interface UpdateQuoteDto {
  creadoPor?: string;
  esSiniestro?: boolean;
  companiaSeguro?: string;
  numeroSiniestro?: string;
  numeroCleas?: string;
  plazoValidez?: number;
  moChapa?: number;
  moMecanica?: number;
  pintura?: number;
  repuestos?: number;
  varios?: number;
  observaciones?: string;
  fotosTempKeys?: string[];
}

export interface CreateQuotePartDto {
  descripcion: string;
  marca?: string;
  cantidad?: number;
  precioUnitario?: number;
  categoria?: string;
}

export interface UpdateQuotePartDto {
  descripcion?: string;
  marca?: string;
  cantidad?: number;
  precioUnitario?: number;
  categoria?: string;
}

export interface PhotoEntry {
  tempKey: string | null;
  previewUrl: string;
  uploading: boolean;
  deleting: boolean;
  error: boolean;
  existingId?: string;
}

export interface TipoTareaMatriz {
  id: string;
  nombre: string;
  abreviatura: string;
  orden: number;
}

export interface SeccionMatriz {
  id: string;
  nombre: string;
  orden: number;
  piezas: { id: string; nombre: string }[];
}

export interface MatrizPresupuestoResponse {
  tipos_tarea: TipoTareaMatriz[];
  secciones: SeccionMatriz[];
}

export interface SetQuoteTareasDto {
  tareas: { piezaId: string; tipoTareaId: string }[];
}

export interface UpdateQuoteStatusDto {
  estado: QuoteStatus;
}

export interface QuotesQueryDto {
  status?: QuoteStatus;
  vehicleId?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface PaginatedQuotesResponse {
  data: QuoteListItem[];
  total: number;
  page: number;
  limit: number;
}
