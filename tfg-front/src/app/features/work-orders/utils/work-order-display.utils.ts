import { WorkOrderPriority, WorkOrderStatus } from '../models/work-order.model';

export const STATUS_LABELS: Record<WorkOrderStatus, string> = {
  [WorkOrderStatus.RECIBIDO]:       'Recibido',
  [WorkOrderStatus.EN_REPARACION]:  'En reparación',
  [WorkOrderStatus.BLOQUEADO]:      'Bloqueado',
  [WorkOrderStatus.EN_REVISION]:    'En revisión',
  [WorkOrderStatus.REVISION_FINAL]: 'Revisión final',
  [WorkOrderStatus.FINALIZADO]:     'Finalizado',
  [WorkOrderStatus.CANCELADO]:      'Cancelado',
};

export const STATUS_ICONS: Record<WorkOrderStatus, string> = {
  [WorkOrderStatus.RECIBIDO]:       'ti-home',
  [WorkOrderStatus.EN_REPARACION]:  'ti-tool',
  [WorkOrderStatus.BLOQUEADO]:      'ti-lock',
  [WorkOrderStatus.EN_REVISION]:    'ti-eye',
  [WorkOrderStatus.REVISION_FINAL]: 'ti-circle-check',
  [WorkOrderStatus.FINALIZADO]:     'ti-check',
  [WorkOrderStatus.CANCELADO]:      'ti-x',
};

export const STATUS_STYLES: Record<WorkOrderStatus, string> = {
  [WorkOrderStatus.RECIBIDO]:       'color:#0891b2;background:#ecfeff;border-color:#a5f3fc',
  [WorkOrderStatus.EN_REPARACION]:  'color:#374151;background:#f0f2f5;border-color:#e5e7eb',
  [WorkOrderStatus.BLOQUEADO]:      'color:#dc2626;background:#fef2f2;border-color:#fecaca',
  [WorkOrderStatus.EN_REVISION]:    'color:#b45309;background:#fffbeb;border-color:#fde68a',
  [WorkOrderStatus.REVISION_FINAL]: 'color:#0d9488;background:#f0fdfa;border-color:#99f6e4',
  [WorkOrderStatus.FINALIZADO]:     'color:#15803d;background:#f0fdf4;border-color:#bbf7d0',
  [WorkOrderStatus.CANCELADO]:      'color:#dc2626;background:#fef2f2;border-color:#fecaca',
};

export const PRIORITY_LABELS: Record<WorkOrderPriority, string> = {
  [WorkOrderPriority.HIGH]:   'Alta',
  [WorkOrderPriority.MEDIUM]: 'Media',
  [WorkOrderPriority.LOW]:    'Baja',
};

export const PRIORITY_ICONS: Record<WorkOrderPriority, string> = {
  [WorkOrderPriority.HIGH]:   'ti-alert-triangle',
  [WorkOrderPriority.MEDIUM]: 'ti-minus',
  [WorkOrderPriority.LOW]:    'ti-arrow-down',
};

export const PRIORITY_STYLES: Record<WorkOrderPriority, string> = {
  [WorkOrderPriority.HIGH]:   'color:#dc2626;background:#fef2f2;border-color:#fecaca',
  [WorkOrderPriority.MEDIUM]: 'color:#1d4ed8;background:#eff6ff;border-color:#bfdbfe',
  [WorkOrderPriority.LOW]:    'color:#15803d;background:#f0fdf4;border-color:#bbf7d0',
};

export const PRIORITY_TAILWIND: Record<WorkOrderPriority, string> = {
  [WorkOrderPriority.HIGH]:   'text-red-700 bg-red-50 border-red-200',
  [WorkOrderPriority.MEDIUM]: 'text-blue-700 bg-blue-50 border-blue-200',
  [WorkOrderPriority.LOW]:    'text-green-700 bg-green-50 border-green-200',
};

export const FUEL_LABELS: Record<number, string> = {
  0:   'Vacío (0%)',
  25:  '1/4',
  50:  '1/2',
  75:  '3/4',
  100: 'Lleno (100%)',
};

const STATUS_FALLBACK = 'color:#64748b;background:#f8fafc;border-color:#e2e8f0';

export function getStatusLabel(status: string): string {
  return STATUS_LABELS[status as WorkOrderStatus] ?? status;
}

export function getStatusIcon(status: string): string {
  return STATUS_ICONS[status as WorkOrderStatus] ?? 'ti-help';
}

export function getStatusStyle(status: string): string {
  return STATUS_STYLES[status as WorkOrderStatus] ?? STATUS_FALLBACK;
}

export function getPriorityLabel(priority: string): string {
  return PRIORITY_LABELS[priority as WorkOrderPriority] ?? priority;
}

export function getPriorityIcon(priority: string): string {
  return PRIORITY_ICONS[priority as WorkOrderPriority] ?? 'ti-minus';
}

export function getPriorityStyle(priority: string): string {
  return PRIORITY_STYLES[priority as WorkOrderPriority] ?? STATUS_FALLBACK;
}

export function getPriorityTailwind(priority: string): string {
  return PRIORITY_TAILWIND[priority as WorkOrderPriority] ?? 'text-blue-700 bg-blue-50 border-blue-200';
}

export function getFuelLabel(level: number | string): string {
  const n = Number(level);
  return FUEL_LABELS[n] ?? `${n}%`;
}
