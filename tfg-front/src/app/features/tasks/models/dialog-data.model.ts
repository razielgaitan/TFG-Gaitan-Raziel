import { TareaOrden } from './tarea-orden.model';
import { WorkOrderStage, PuntoInspeccion } from '../../work-orders/models/work-order.model';

export interface AvanzarEtapaData {
  ordenId: string;
  etapaActualId: string | null;
  etapas: WorkOrderStage[];
  preselectedStageId?: string;
  lastStageId?: string;
}

export interface FinalizarTareaData {
  tarea: TareaOrden;
  ordenId: string;
}

export interface RevisarTareaData {
  tarea: TareaOrden;
}

export interface InspeccionFinalData {
  ordenId: string;
  etapaDestino: WorkOrderStage;
}

export interface PuntoLocal extends PuntoInspeccion {
  notaLocal: string;
}
