export interface AppointmentVehicle {
  id: string;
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
    telefono_auxiliar: string | null;
    correo: string;
    domicilio: string | null;
    localidad: string | null;
  } | null;
}

export interface Appointment {
  id: string;
  fecha: string;
  hora?: string;
  observaciones: string | null;
  prioridad: string;
  tipo: string;
  estado: 'confirmado' | 'cancelado';
  vehiculo_id: string;
  vehiculo: AppointmentVehicle;
  fecha_cancelacion: string | null;
  fecha_creacion: string;
  fecha_actualizacion: string;
}

export interface AppointmentListResponse {
  data: Appointment[];
  total: number;
  page: number;
  limit: number;
}

export interface CreateTurnoDto {
  fecha: string;
  hora?: string;
  tipo: string;
  vehiculo_id: string;
  prioridad?: string;
  observaciones?: string;
}

export interface UpdateTurnoDto {
  fecha?: string;
  hora?: string;
  tipo?: string;
  prioridad?: string;
  observaciones?: string;
}

export interface CalendarDay {
  date: Date;
  day: number;
  isCurrentMonth: boolean;
  isToday: boolean;
  isPast: boolean;
  isWeekend: boolean;
  appointments: Appointment[];
}

export interface CreateTurnoDialogData {
  fecha: string;
  label: string;
}
