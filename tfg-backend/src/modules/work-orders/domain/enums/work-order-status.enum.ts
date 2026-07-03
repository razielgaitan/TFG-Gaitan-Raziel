export enum WorkOrderStatus {
  RECIBIDO = 'recibido',
  EN_REPARACION = 'en_reparacion',
  BLOQUEADO = 'bloqueado',
  LISTO_PARA_ENTREGA = 'listo_para_entrega',
  FINALIZADO = 'finalizado',
  CANCELADO = 'cancelado',
}

export const TERMINAL_WORK_ORDER_STATUSES: WorkOrderStatus[] = [
  WorkOrderStatus.FINALIZADO,
  WorkOrderStatus.CANCELADO,
];
