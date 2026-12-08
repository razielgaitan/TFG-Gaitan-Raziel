export enum WorkOrderPriority {
  HIGH = 'alta',
  MEDIUM = 'media',
  LOW = 'baja',
}

export enum VehicleItem {
  CRIQUE = 'crique',
  RUEDA_AUXILIO = 'rueda_auxilio',
  LLAVE_RUEDA = 'llave_rueda',
  MATAFUEGO = 'matafuego',
  BALIZA = 'baliza',
  RADIO = 'radio',
  HERRAMIENTAS = 'herramientas',
  ENCENDEDOR = 'encendedor',
  ANTENA = 'antena',
  PATENTES = 'patentes',
  ESPEJOS_EXT = 'espejos_ext',
  CUBRE_ALFOMBRAS = 'cubre_alfombras',
  GNC = 'gnc',
  PORTA_TABLA = 'porta_tabla',
  CUBRE_ASIENTOS = 'cubre_asientos',
}

export const VEHICLE_ITEM_LABELS: Record<VehicleItem, string> = {
  [VehicleItem.CRIQUE]: 'Crique',
  [VehicleItem.RUEDA_AUXILIO]: 'Rueda de auxilio',
  [VehicleItem.LLAVE_RUEDA]: 'Llave de rueda',
  [VehicleItem.MATAFUEGO]: 'Matafuego',
  [VehicleItem.BALIZA]: 'Baliza',
  [VehicleItem.RADIO]: 'Radio',
  [VehicleItem.HERRAMIENTAS]: 'Herramientas',
  [VehicleItem.ENCENDEDOR]: 'Encendedor',
  [VehicleItem.ANTENA]: 'Antena',
  [VehicleItem.PATENTES]: 'Patentes',
  [VehicleItem.ESPEJOS_EXT]: 'Espejos exteriores',
  [VehicleItem.CUBRE_ALFOMBRAS]: 'Cubre alfombras',
  [VehicleItem.GNC]: 'GNC',
  [VehicleItem.PORTA_TABLA]: 'Porta tabla',
  [VehicleItem.CUBRE_ASIENTOS]: 'Cubre asientos',
};

export enum PersonalItem {
  DINERO = 'dinero',
  GPS = 'gps',
  PENDRIVE = 'pendrive',
  CD = 'cd',
  MAQUINA_FOTOS = 'maquina_fotos',
  CELULAR = 'celular',
  LLAVES = 'llaves',
  LENTES = 'lentes',
  PAPELES_IMPORTANTES = 'papeles_importantes',
  CARGADORES = 'cargadores',
  PERFUMES = 'perfumes',
  OTROS = 'otros',
}

export const PERSONAL_ITEM_LABELS: Record<PersonalItem, string> = {
  [PersonalItem.DINERO]: 'Dinero',
  [PersonalItem.GPS]: 'GPS',
  [PersonalItem.PENDRIVE]: 'Pendrive',
  [PersonalItem.CD]: 'CD',
  [PersonalItem.MAQUINA_FOTOS]: 'Máquina de fotos',
  [PersonalItem.CELULAR]: 'Celular',
  [PersonalItem.LLAVES]: 'Llaves / Llaveros',
  [PersonalItem.LENTES]: 'Lentes / Anteojos',
  [PersonalItem.PAPELES_IMPORTANTES]: 'Papeles importantes',
  [PersonalItem.CARGADORES]: 'Cargadores',
  [PersonalItem.PERFUMES]: 'Perfumes',
  [PersonalItem.OTROS]: 'Otros',
};

export enum WorkOrderStatus {
  RECIBIDO = 'recibido',
  EN_REPARACION = 'en_reparacion',
  BLOQUEADO = 'bloqueado',
  EN_REVISION = 'en_revision',
  REVISION_FINAL = 'revision_final',
  FINALIZADO = 'finalizado',
  CANCELADO = 'cancelado',
}

export interface WorkOrder {
  id: string;
  numero_orden?: number;
  etapa_actual: {
    id: string;
    nombre: string;
    color: string;
    orden: number;
    es_predeterminada: boolean;
    es_bloqueante: boolean;
    notifica_cliente: boolean;
    encargado_id: string | null;
    fecha_creacion: string;
    fecha_actualizacion: string;
  } | null;
  etapa_actual_id: string | null;
  nivel_combustible: number | string;
  kilometraje: number;
  descripcion: string | null;
  fecha_estimada_entrega: string | null;
  vehiculo: {
    id: string;
    patente: string;
    marca: string;
    modelo: string;
    anio: number;
    color: string;
    numero_chasis: string | null;
    cliente: {
      id: string;
      nombre_completo: string;
      telefono: string;
      telefono_auxiliar?: string | null;
      correo: string;
      domicilio?: string;
      localidad?: string | null;
      fecha_creacion: string;
      fecha_actualizacion: string;
    } | null;
    cliente_id: string;
    fecha_creacion: string;
    fecha_actualizacion: string;
  };
  vehiculo_id: string;
  fecha_creacion: string;
  fecha_actualizacion: string;
  fecha_finalizacion: string | null;
  compania_seguro: string | null;
  numero_siniestro: string | null;
  es_siniestro: boolean;
  tarjeta_verde?: boolean;
  ubicacion_actual_id: string | null;
  ubicacion_actual?: { id: string; nombre: string } | null;
  prioridad: WorkOrderPriority;
  estado: string;
  elementos_vehiculo?: VehicleItem[];
  vehiculo_lavado?: boolean;
  creado_por?: string;
  creadoPor?: {
    id: string;
    nombre_completo: string;
    correo: string;
    nombre_usuario: string;
    rol: string;
    activo: boolean;
    ultimo_inicio_sesion: string | null;
    passwordResetExpiresAt: string | null;
    fecha_creacion: string;
    fecha_actualizacion: string;
    fecha_eliminacion: string | null;
  };
  presupuesto_id?: string | null;
  elementos_personales?: PersonalItem[];
  repuestosItems?: CreateOrderRepuestoItem[];
}

export enum PartStatus {
  PENDIENTE = 'pendiente',
  EN_CAMINO = 'en_camino',
  EN_TALLER = 'en_taller',
}

export enum PartCategory {
  mecanico = 'mecanico',
  chapa = 'chapa',
  cristales = 'cristales',
  electrico = 'electrico',
  tapiceria = 'tapiceria',
}

export const PART_CATEGORY_LABELS: Record<PartCategory, string> = {
  [PartCategory.mecanico]: 'Mecánico',
  [PartCategory.chapa]: 'Chapa',
  [PartCategory.cristales]: 'Cristales',
  [PartCategory.electrico]: 'Eléctrico',
  [PartCategory.tapiceria]: 'Tapicería',
};

export const PART_STATUS_LABELS: Record<PartStatus, string> = {
  [PartStatus.PENDIENTE]: 'Pendiente',
  [PartStatus.EN_CAMINO]: 'En camino',
  [PartStatus.EN_TALLER]: 'En taller',
};

export interface CreateOrderRepuestoItem {
  descripcion: string;
  marca?: string;
  cantidad?: number;
  precioUnitario?: number;
  categoria?: PartCategory;
}

export interface CreateWorkOrderTareaItem {
  piezaId: string;
  tipoTareaId: string;
}

export interface UpdateWorkOrderStatusDto {
  status: WorkOrderStatus;
  notes?: string;
}

export interface WorkOrderJobEntry {
  vehicleSectionId: string;
  partName: string;
  taskTypeId: string;
}

export interface SetWorkOrderJobsDto {
  jobs: WorkOrderJobEntry[];
}

export interface CreateWorkOrderDto {
  vehiculo_id: string;
  prioridad?: WorkOrderPriority;
  descripcion?: string;
  fecha_estimada_entrega?: string;
  nivel_combustible?: number;
  kilometraje?: number;
  tarjeta_verde?: boolean;
  vehiculo_lavado?: boolean;
  es_siniestro?: boolean;
  compania_seguro?: string;
  numero_siniestro?: string;
  elementos_vehiculo?: VehicleItem[];
  elementos_personales?: PersonalItem[];
  ubicacion_actual_id?: string;
  creado_por?: string;
  presupuesto_id?: string | null;
  repuestosItems?: CreateOrderRepuestoItem[];
  tareasItems?: CreateWorkOrderTareaItem[];
}

export interface FromQuoteData {
  presupuesto_id: string;
  numero_presupuesto?: string;
  vehiculo_id: string;
  es_siniestro?: boolean;
  compania_seguro?: string;
  numero_siniestro?: string;
  repuesto_items?: Array<{ descripcion: string; marca?: string; cantidad: number; precio_unitario: number }>;
  tareas?: Array<{ pieza_id: string; tipo_tarea_id: string }>;
}

export interface FromWorkOrderData {
  orden_trabajo_id: string;
  vehiculo_id: string;
  es_siniestro?: boolean;
  compania_seguro?: string;
  numero_siniestro?: string;
  repuesto_items?: Array<{ descripcion: string; marca?: string; cantidad?: number; precio_unitario?: number; categoria?: string }>;
}

export interface UpdateWorkOrderDto {
  descripcion?: string;
  nivel_combustible?: number;
  kilometraje?: number;
  fecha_estimada_entrega?: string;
  es_siniestro?: boolean;
  compania_seguro?: string;
  numero_siniestro?: string;
  prioridad?: WorkOrderPriority;
  elementos_vehiculo?: VehicleItem[];
  elementos_personales?: PersonalItem[];
  vehiculo_lavado?: boolean;
  tarjeta_verde?: boolean;
  ubicacion_actual_id?: string | null;
}

export interface ClientOption {
  id: string;
  fullName: string;
  phone: string;
  email?: string;
}

export interface CreateVehicleDto {
  patente: string;
  marca: string;
  modelo: string;
  anio?: number;
  color?: string;
  numero_chasis?: string;
  cliente_id?: string;
  clientName?: string;
  clientPhone?: string;
  clientPhoneAux?: string;
  clientEmail?: string;
}

export interface VehicleResponse {
  id: string;
  tenantId: string;
  patente: string;
  marca: string;
  modelo: string;
  anio: number;
  color: string;
  numero_chasis: string | null;
  cliente_id: string;
  cliente: {
    id: string;
    nombre_completo: string;
    telefono: string;
    correo: string;
  } | null;
  fecha_creacion: string;
  fecha_actualizacion: string;
}

export interface WorkOrderStage {
  id: string;
  tenantId: string;
  nombre: string;
  color: string;
  orden: number;
  es_predeterminada: boolean;
  es_bloqueante: boolean;
  notifica_cliente: boolean;
  encargado_id: string | null;
  encargado: { id: string; nombre_completo: string } | null;
}

export interface KanbanWorkOrder {
  id: string;
  numero_orden?: number;
  patente: string;
  marca: string;
  modelo: string;
  estado: string;
  prioridad: WorkOrderPriority;
  es_siniestro: boolean;
  nivel_combustible: number;
  fecha_estimada_entrega: string | null;
  fecha_actualizacion: string;
  ubicacion_actual: { id: string; nombre: string } | null;
  tiene_repuestos_bloqueantes: boolean;
}

export interface KanbanColumn {
  id: string;
  name: string;
  color: string;
  order: number;
  workOrders: KanbanWorkOrder[];
}

export enum TipoEvento {
  ORDEN_CREADA = 'ORDEN_CREADA',
  ETAPA_CAMBIADA = 'ETAPA_CAMBIADA',
  ORDEN_BLOQUEADA = 'ORDEN_BLOQUEADA',
  TAREA_ENVIADA_A_REVISION = 'TAREA_ENVIADA_A_REVISION',
  TAREA_RECHAZADA = 'TAREA_RECHAZADA',
  ORDEN_FINALIZADA = 'ORDEN_FINALIZADA',
  ORDEN_CANCELADA = 'ORDEN_CANCELADA',
  PRESUPUESTO_CREADO = 'PRESUPUESTO_CREADO',
  PRESUPUESTO_ESTADO_CAMBIADO = 'PRESUPUESTO_ESTADO_CAMBIADO',
  TURNO_AGENDADO = 'TURNO_AGENDADO',
}

export interface WorkOrderTimelineEvent {
  _id: string;
  orden_trabajo_id: string | null;
  actor_id: string | null;
  tipo_evento: string;
  es_publico: boolean;
  metadata: Record<string, any>;
  created_at: string;
  actor_nombre: string | null;
}

export interface PuntoInspeccion {
  config_id: string;
  descripcion: string;
  orden: number;
  resultado: 'PENDIENTE' | 'APROBADO' | 'RECHAZADO' | 'NO_APLICA';
  nota: string | null;
  resuelto_por_id: string | null;
  fecha_resolucion: string | null;
}

export interface InspeccionFinal {
  id: string;
  orden_trabajo_id: string;
  completada: boolean;
  completada_por_id: string | null;
  fecha_completada: string | null;
  puntos: PuntoInspeccion[];
}
