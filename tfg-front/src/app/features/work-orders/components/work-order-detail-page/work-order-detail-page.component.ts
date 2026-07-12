import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { SnackbarService } from '../../../../core/services/snackbar.service';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, forkJoin, of } from 'rxjs';

import { WorkOrdersService } from '../../services/work-orders.service';
import { QuotesService } from '../../../quotes/services/quotes.service';
import { Quote } from '../../../quotes/models/quote.model';
import {
  FromWorkOrderData,
  PART_CATEGORY_LABELS,
  PartCategory,
  PersonalItem,
  PERSONAL_ITEM_LABELS,
  TipoEvento,
  WorkOrderTimelineEvent,
  VehicleItem,
  VEHICLE_ITEM_LABELS,
  WorkOrder,
} from '../../models/work-order.model';
import {
  getStatusLabel, getStatusStyle,
  getPriorityLabel, getPriorityStyle,
  getFuelLabel,
} from '../../utils/work-order-display.utils';
import { TooltipDirective } from '../../../../common/directives/tooltip.directive';

@Component({
  selector: 'app-work-order-detail-page',
  standalone: true,
  imports: [CommonModule, MatProgressSpinnerModule, TooltipDirective],
  templateUrl: './work-order-detail-page.component.html',
  styleUrl: './work-order-detail-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WorkOrderDetailPageComponent {
  private route = inject(ActivatedRoute);
  router = inject(Router);
  private workOrdersSvc = inject(WorkOrdersService);
  private quotesSvc = inject(QuotesService);
  private notify = inject(SnackbarService);
  private destroyRef = inject(DestroyRef);

  private orderId = this.route.snapshot.paramMap.get('id')!;

  isLoading = signal(true);
  isPrinting = signal(false);
  order = signal<WorkOrder | null>(null);
  quote = signal<Quote | null>(null);
  timeline = signal<WorkOrderTimelineEvent[]>([]);

  openVehiculo = signal(true);
  openEstado = signal(true);
  openIngreso = signal(true);
  openSeguro = signal(true);
  openObjetos = signal(false);
  openRepuestos = signal(true);
  openDescripcion = signal(true);
  openPresupuesto = signal(true);
  openTimeline = signal(false);

  toggleVehiculo() { this.openVehiculo.update(v => !v); }
  toggleEstado() { this.openEstado.update(v => !v); }
  toggleIngreso() { this.openIngreso.update(v => !v); }
  toggleSeguro() { this.openSeguro.update(v => !v); }
  toggleObjetos() { this.openObjetos.update(v => !v); }
  toggleRepuestos() { this.openRepuestos.update(v => !v); }
  toggleDescripcion() { this.openDescripcion.update(v => !v); }
  togglePresupuesto() { this.openPresupuesto.update(v => !v); }
  toggleTimeline() { this.openTimeline.update(v => !v); }

  readonly VEHICLE_ITEM_LABELS = VEHICLE_ITEM_LABELS;
  readonly PERSONAL_ITEM_LABELS = PERSONAL_ITEM_LABELS;

  getCategoryLabel(value: string | null | undefined): string {
    if (!value) return '—';
    return PART_CATEGORY_LABELS[value as PartCategory] ?? value;
  }

  readonly getStatusLabel = getStatusLabel;
  readonly getStatusStyle = getStatusStyle;
  readonly getPriorityLabel = getPriorityLabel;
  readonly getPriorityStyle = getPriorityStyle;
  readonly getFuelLabel = getFuelLabel;

  readonly timelineConfig: Partial<Record<TipoEvento, { icon: string; bg: string; color: string }>> = {
    [TipoEvento.ORDEN_CREADA]: { icon: 'ti-plus', bg: '#dcfce7', color: '#16a34a' },
    [TipoEvento.ETAPA_CAMBIADA]: { icon: 'ti-arrows-right-left', bg: '#dbeafe', color: '#2563eb' },
    [TipoEvento.ORDEN_BLOQUEADA]: { icon: 'ti-lock', bg: '#fef9c3', color: '#ca8a04' },
    [TipoEvento.TAREA_ENVIADA_A_REVISION]: { icon: 'ti-eye', bg: '#f3e8ff', color: '#7c3aed' },
    [TipoEvento.TAREA_RECHAZADA]: { icon: 'ti-x', bg: '#fee2e2', color: '#dc2626' },
    [TipoEvento.ORDEN_FINALIZADA]: { icon: 'ti-check', bg: '#dcfce7', color: '#16a34a' },
    [TipoEvento.ORDEN_CANCELADA]: { icon: 'ti-ban', bg: '#fef2f2', color: '#dc2626' },
    [TipoEvento.PRESUPUESTO_CREADO]: { icon: 'ti-receipt', bg: '#dbeafe', color: '#2563eb' },
    [TipoEvento.PRESUPUESTO_ESTADO_CAMBIADO]: { icon: 'ti-receipt', bg: '#fffbeb', color: '#b45309' },
    [TipoEvento.TURNO_AGENDADO]: { icon: 'ti-calendar', bg: '#f0fdfa', color: '#0d9488' },
  };

  private readonly timelineDefault = { icon: 'ti-circle', bg: '#f1f5f9', color: '#64748b' };

  getTimelineConfig(tipo: string) {
    return this.timelineConfig[tipo as TipoEvento] ?? this.timelineDefault;
  }

  getTimelineTitle(event: WorkOrderTimelineEvent): string {
    const m = event.metadata ?? {};
    switch (event.tipo_evento as TipoEvento) {
      case TipoEvento.ORDEN_CREADA:
        return m['numero_orden']
          ? `Orden #${m['numero_orden']} creada ${m['origen'] === 'presupuesto' ? 'desde presupuesto' : 'directamente'}`
          : `Orden creada ${m['origen'] === 'presupuesto' ? 'desde presupuesto' : 'directamente'}`;
      case TipoEvento.ETAPA_CAMBIADA: return `Etapa cambiada a ${m['etapa_nueva'] ?? ''}`;
      case TipoEvento.ORDEN_BLOQUEADA: return 'Orden bloqueada';
      case TipoEvento.TAREA_ENVIADA_A_REVISION: return `Tarea "${m['tipo_tarea'] ?? ''}" enviada a revisión`;
      case TipoEvento.TAREA_RECHAZADA: return `Tarea "${m['tipo_tarea'] ?? ''}" rechazada`;
      case TipoEvento.ORDEN_FINALIZADA: return 'Orden finalizada';
      case TipoEvento.ORDEN_CANCELADA: return 'Orden cancelada';
      case TipoEvento.PRESUPUESTO_CREADO: return m['numero_presupuesto'] ? `Presupuesto #${m['numero_presupuesto']} creado` : 'Presupuesto creado';
      case TipoEvento.PRESUPUESTO_ESTADO_CAMBIADO: return `Presupuesto ${m['estado_nuevo'] ? '→ ' + m['estado_nuevo'] : 'actualizado'}`;
      case TipoEvento.TURNO_AGENDADO: return 'Turno agendado';
      default: return event.tipo_evento;
    }
  }

  getTimelineDetail(event: WorkOrderTimelineEvent): string | null {
    const m = event.metadata ?? {};
    switch (event.tipo_evento as TipoEvento) {
      case TipoEvento.ETAPA_CAMBIADA:
        return m['etapa_anterior'] != null
          ? `${m['etapa_anterior']} → ${m['etapa_nueva']}${m['horas_trabajadas'] ? ' · ' + m['horas_trabajadas'] + 'hs trabajadas' : ''}`
          : null;
      case TipoEvento.ORDEN_BLOQUEADA: return m['motivo'] ?? null;
      case TipoEvento.TAREA_ENVIADA_A_REVISION: return m['etapa'] ? `Etapa: ${m['etapa']}` : null;
      case TipoEvento.TAREA_RECHAZADA: return m['motivo_rechazo'] ?? null;
      case TipoEvento.ORDEN_FINALIZADA: return m['notas_finales'] ?? null;
      case TipoEvento.ORDEN_CANCELADA: return m['motivo'] ?? null;
      case TipoEvento.PRESUPUESTO_ESTADO_CAMBIADO: return m['estado_anterior'] ? `${m['estado_anterior']} → ${m['estado_nuevo']}` : null;
      case TipoEvento.TURNO_AGENDADO: return m['fecha_turno'] ?? null;
      default: return null;
    }
  }

  getTimelineImages(event: WorkOrderTimelineEvent): string[] {
    const urls = event.metadata?.['urls_evidencia'];
    return Array.isArray(urls) ? urls : [];
  }

  openImage(url: string): void {
    window.open(url, '_blank', 'noopener');
  }

  isTerminal = computed(() => {
    const s = (this.order()?.estado as string)?.toLowerCase();
    return s === 'cancelado' || s === 'finalizado' || s === 'delivered' || s === 'not_finished';
  });

  vehicleItems = computed(() =>
    (this.order()?.elementos_vehiculo ?? []) as VehicleItem[]
  );

  personalItems = computed(() =>
    (this.order()?.elementos_personales ?? []) as PersonalItem[]
  );

  hasItems = computed(() =>
    this.vehicleItems().length > 0 || this.personalItems().length > 0
  );

  hasParts = computed(() => (this.order()?.repuestosItems?.length ?? 0) > 0);

  timelineReversed = computed(() => [...this.timeline()].reverse());

  constructor() {
    forkJoin({
      order: this.workOrdersSvc.getOrderById(this.orderId),
      timeline: this.workOrdersSvc.getTimeline(this.orderId).pipe(catchError(() => of([]))),
    }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: ({ order, timeline }) => {
        this.order.set(order);
        this.timeline.set(timeline);
        this.isLoading.set(false);
        if (order.presupuesto_id) {
          this.quotesSvc.getById(order.presupuesto_id)
            .pipe(takeUntilDestroyed(this.destroyRef), catchError(() => of(null)))
            .subscribe(q => this.quote.set(q));
        }
      },
      error: () => {
        this.notify.error('Error al cargar la orden.');
        this.router.navigate(['/work-orders']);
      },
    });
  }

  goBack(): void { this.router.navigate(['/work-orders']); }
  goEdit(): void { this.router.navigate(['/work-orders', this.orderId, 'editar']); }

  generateQuote(): void {
    const o = this.order();
    if (!o) return;
    const fromWorkOrder: FromWorkOrderData = {
      orden_trabajo_id: o.id,
      vehiculo_id: o.vehiculo_id,
      es_siniestro: o.es_siniestro,
      ...(o.compania_seguro && { compania_seguro: o.compania_seguro }),
      ...(o.numero_siniestro && { numero_siniestro: o.numero_siniestro }),
      ...(o.repuestosItems?.length && {
        repuesto_items: o.repuestosItems.map(p => ({
          descripcion: p.descripcion,
          marca: p.marca ?? '',
          cantidad: p.cantidad ?? 1,
          precio_unitario: p.precioUnitario ?? 0,
          categoria: p.categoria ?? '',
        })),
      }),
    };
    this.router.navigate(['/quotes/nuevo'], { state: { fromWorkOrder } });
  }

  print(): void {
    if (this.isPrinting()) return;
    this.isPrinting.set(true);
    this.workOrdersSvc.printTravelerSheet(this.orderId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => this.isPrinting.set(false),
        error: () => {
          this.isPrinting.set(false);
          this.notify.error('Error al generar el PDF.');
        },
      });
  }
}
