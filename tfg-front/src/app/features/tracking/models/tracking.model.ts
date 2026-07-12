export interface TrackingVehiculo {
  marca: string;
  modelo: string;
  anio: number;
  color: string;
  patente: string;
}

export interface TrackingEtapaActual {
  nombre: string;
  orden: number;
  color: string;
}

export interface TrackingEtapaCumplida {
  nombre: string;
  fecha: string;
}

export interface TrackingResponse {
  vehiculo: TrackingVehiculo;
  etapa_actual: TrackingEtapaActual;
  fecha_ingreso: string;
  fecha_estimada_entrega: string | null;
  etapas: TrackingEtapaCumplida[];
}
