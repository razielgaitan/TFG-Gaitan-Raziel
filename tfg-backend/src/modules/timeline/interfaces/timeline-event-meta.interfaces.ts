export interface PresupuestoCreadoMeta {
  numero_presupuesto: string;
  patente?: string;
}

export interface PresupuestoEstadoCambiadoMeta {
  estado_anterior: string;
  estado_nuevo: string;
  numero_presupuesto: string;
}

export interface TurnoAgendadoMeta {
  fecha: string;
  hora?: string;
  tipo: string;
  patente?: string;
}

export interface OrdenCreadaMeta {
  numero_orden: number | null;
  patente: string | null;
  origen: 'presupuesto' | 'directo';
}

export interface EtapaCambiadaMeta {
  etapa_anterior: string;
  etapa_nueva: string;
  horas_trabajadas: number;
}

export interface OrdenBloqueadaMeta {
  motivo: string;
}

export interface TareaEnviadaARevisionMeta {
  tarea_id: string;
  tipo_tarea: string;
  etapa: string | null;
  urls_evidencia: string[];
}

export interface TareaRechazadaMeta {
  tarea_id: string;
  tipo_tarea: string;
  motivo_rechazo: string;
  etapa: string | null;
}

export interface OrdenFinalizadaMeta {
  numero_orden: number | null;
  notas_finales?: string;
}

export interface OrdenCanceladaMeta {
  motivo?: string;
}
