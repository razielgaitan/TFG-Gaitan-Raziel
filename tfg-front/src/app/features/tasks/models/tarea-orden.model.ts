export interface TareaSeccion {
  id: string;
  nombre: string;
  orden: number;
  fecha_creacion: string;
  fecha_actualizacion: string;
}

export interface TareaPieza {
  id: string;
  nombre: string;
  seccion_id: string;
  seccion: TareaSeccion;
  orden: number;
  fecha_creacion: string;
  fecha_actualizacion: string;
}

export interface TareaTipoTarea {
  id: string;
  nombre: string;
  abreviatura: string;
  color: string;
  orden: number;
  etapa_id: string | null;
  fecha_creacion: string;
  fecha_actualizacion: string;
}

export interface TareaUsuario {
  id: string;
  nombre_completo: string;
  nombre_usuario: string;
  rol: string;
}

export interface TareaOrden {
  id: string;
  orden_trabajo_id: string;
  presupuesto_id: string | null;
  tipo_tarea_id: string | null;
  tipo_tarea: TareaTipoTarea | null;
  pieza_id: string | null;
  pieza: TareaPieza | null;
  asignado_por: string | null;
  asignado_por_usuario: TareaUsuario | null;
  operario_id: string | null;
  operario: TareaUsuario | null;
  revisado_por: TareaUsuario | null;
  estado: string;
  descripcion: string | null;
  motivo_rechazo: string | null;
  inicio_ejecucion: string | null;
  fin_ejecucion: string | null;
  tiempo_ejecucion: number | null;
  urls_evidencia: string[] | null;
  fecha_revision: string | null;
  fecha_creacion: string;
  fecha_actualizacion: string;
}

export interface GrupoSeccion {
  seccion: TareaSeccion;
  tareas: TareaOrden[];
}
