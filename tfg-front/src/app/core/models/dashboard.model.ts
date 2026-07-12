export interface ResumenEtapa {
  etapaId: string;
  etapaNombre: string;
  etapaColor: string;
  cantidad: number;
}

export interface ResumenMes {
  mes: string;
  cantidad: number;
}

export interface DashboardResumen {
  ordenesActivas: number;
  ordenesActivasPorEtapa: ResumenEtapa[];
  ordenesFinalizadasPorMes: ResumenMes[];
}

export interface OperarioMetricas {
  operarioId: string;
  operarioNombre: string;
  tareasAprobadas: number;
  tareasRechazadas: number;
  total: number;
  porcentajeAprobacion: number;
  porcentajeRechazo: number;
}
