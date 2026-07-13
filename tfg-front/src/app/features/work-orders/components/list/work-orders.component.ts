import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { WorkOrdersService } from '../../services/work-orders.service';
import { MatTableModule } from '@angular/material/table';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import {
  KanbanColumn, WorkOrder,
  KanbanWorkOrder, WorkOrderStatus, WorkOrderStage,
} from '../../models/work-order.model';
import {
  getStatusLabel, getStatusIcon, getStatusStyle,
  getPriorityLabel, getPriorityIcon, getPriorityTailwind,
} from '../../utils/work-order-display.utils';
import { TareaOrden } from '../../../tasks/models/tarea-orden.model';
import { UserRole } from '../../../../core/enums/user-role.enum';
import { MatDialog } from '@angular/material/dialog';
import { KanbanBoardComponent } from '../kanban-board/kanban-board.component';
import { OrderHistoryDialogComponent } from '../dialogs/order-history-dialog/order-history-dialog.component';
import { FinalizeOrderDialogComponent } from '../dialogs/finalize-order-dialog/finalize-order-dialog.component';
import { AvanzarEtapaDialogComponent } from '../../../tasks/components/avanzar-etapa-dialog/avanzar-etapa-dialog.component';
import { InspeccionFinalDialogComponent } from '../../../tasks/components/inspeccion-final-dialog/inspeccion-final-dialog.component';
import { AuthService } from '../../../../core/services/auth.service';
import { SnackbarService } from '../../../../core/services/snackbar.service';
import { TooltipDirective } from '../../../../common/directives/tooltip.directive';

@Component({
  selector: 'app-work-orders',
  standalone: true,
  imports: [
    CommonModule,
    MatTableModule,
    MatProgressSpinnerModule,
    KanbanBoardComponent,
    TooltipDirective,
  ],
  templateUrl: './work-orders.component.html',
  styleUrl: './work-orders.component.scss',
})
export class WorkOrdersComponent implements OnInit {
  private workOrdersService = inject(WorkOrdersService);
  private authService = inject(AuthService);
  private router = inject(Router);
  private dialog = inject(MatDialog);
  private notify = inject(SnackbarService);

  readonly canPrintAdminSheet = computed(() => this.authService.hasRole(UserRole.DUENO, UserRole.ADMINISTRADOR));

  displayedColumns: string[] = ['numero_orden', 'vehicle', 'client', 'insurance', 'status', 'priority', 'stage', 'actions'];

  private _orders = signal<WorkOrder[]>([]);
  searchQuery = signal('');
  _sortCol = signal<string>('date');
  _sortDir = signal<'asc' | 'desc'>('desc');

  // Filters
  _statusFilter = signal<string>('all');
  _priorityFilter = signal<string>('all');

  // Pagination
  _page = signal(1);
  _limit = signal(5);
  readonly limitOptions = [5, 10, 25, 50];

  // Dropdown open state
  showStatusDropdown = signal(false);
  showPriorityDropdown = signal(false);
  showLimitDropdown = signal(false);

  // Status options loaded from API
  statusOptions = signal<{ value: string; label: string }[]>([]);


  readonly priorityOptions = [
    { value: 'all',   label: 'Todas las prioridades' },
    { value: 'alta',  label: 'Alta' },
    { value: 'media', label: 'Media' },
    { value: 'baja',  label: 'Baja' },
  ];

  filteredSortedOrders = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const statusFilter = this._statusFilter();
    const priorityFilter = this._priorityFilter();

    let data = this._orders();

    if (q) {
      data = data.filter(o =>
        `${o.numero_orden ? '#' + o.numero_orden : ''} ${o.vehiculo.patente} ${o.vehiculo.marca} ${o.vehiculo.modelo} ${o.vehiculo.cliente?.nombre_completo ?? ''} ${o.etapa_actual?.nombre ?? ''}`
          .toLowerCase().includes(q)
      );
    }

    if (statusFilter !== 'all') {
      data = data.filter(o => (o.estado as string)?.toLowerCase() === statusFilter.toLowerCase());
    }

    if (priorityFilter !== 'all') {
      data = data.filter(o => o.prioridad === priorityFilter);
    }

    const col = this._sortCol();
    const dir = this._sortDir() === 'asc' ? 1 : -1;
    return [...data].sort((a, b) => {
      let va: string | number;
      let vb: string | number;
      switch (col) {
        case 'numero_orden': va = String(a.numero_orden ?? a.id);                                     vb = String(b.numero_orden ?? b.id);                                     break;
        case 'vehicle':     va = a.vehiculo?.patente?.toLowerCase() ?? '';                           vb = b.vehiculo?.patente?.toLowerCase() ?? '';                           break;
        case 'client':      va = a.vehiculo?.cliente?.nombre_completo?.toLowerCase() ?? '';          vb = b.vehiculo?.cliente?.nombre_completo?.toLowerCase() ?? '';          break;
        case 'priority':    va = a.prioridad ?? '';                                                  vb = b.prioridad ?? '';                                                  break;
        case 'stage':       va = a.etapa_actual?.nombre?.toLowerCase() ?? '';                        vb = b.etapa_actual?.nombre?.toLowerCase() ?? '';                        break;
        case 'status':      va = a.estado ?? '';                                                     vb = b.estado ?? '';                                                     break;
        case 'date':        va = a.fecha_creacion ?? '';                                             vb = b.fecha_creacion ?? '';                                             break;
        default:            va = '';                                                                 vb = '';
      }
      return va < vb ? -dir : va > vb ? dir : 0;
    });
  });

  readonly _total = computed(() => this.filteredSortedOrders().length);
  readonly _totalPages = computed(() => Math.max(1, Math.ceil(this._total() / this._limit())));
  readonly fromItem = computed(() => this._total() === 0 ? 0 : (this._page() - 1) * this._limit() + 1);
  readonly toItem = computed(() => Math.min(this._total(), this._page() * this._limit()));

  readonly paginatedOrders = computed(() => {
    const start = (this._page() - 1) * this._limit();
    return this.filteredSortedOrders().slice(start, start + this._limit());
  });

  readonly pageNumbers = computed(() => {
    const total = this._totalPages();
    const current = this._page();
    const pages: number[] = [];
    for (let i = Math.max(1, current - 2); i <= Math.min(total, current + 2); i++) {
      pages.push(i);
    }
    return pages;
  });

  sortBy(col: string) {
    if (this._sortCol() === col) {
      this._sortDir.update(d => d === 'asc' ? 'desc' : 'asc');
    } else {
      this._sortCol.set(col);
      this._sortDir.set('asc');
    }
    this._page.set(1);
  }

  sortIconForCol(col: string): string {
    if (this._sortCol() !== col) return 'ti-arrows-sort';
    return this._sortDir() === 'asc' ? 'ti-arrow-up' : 'ti-arrow-down';
  }

  isSortActive(col: string): boolean {
    return this._sortCol() === col;
  }

  isLoading = signal<boolean>(true);
  isPrinting = signal<string | null>(null);
  isPrintingAdmin = signal<string | null>(null);
  isCancelling = signal<string | null>(null);
  isRestoring = signal<string | null>(null);

  kanbanColumns = signal<KanbanColumn[]>([]);
  viewMode = signal<'list' | 'kanban'>('list');
  isLoadingKanban = signal(false);

  isValidatingMove = signal<string | null>(null);

  ngOnInit() {
    this.fetchOrders();
    this.fetchStatuses();
  }

  fetchStatuses() {
    this.workOrdersService.getStatuses().subscribe({
      next: (statuses) => {
        this.statusOptions.set([
          { value: 'all', label: 'Todos los estados' },
          ...statuses.map(s => ({
            value: s,
            label: this.getStatusLabel(s),
          })),
        ]);
      },
    });
  }

  // --- Filters ---

  setStatusFilter(value: string) {
    this._statusFilter.set(value);
    this._page.set(1);
    this.showStatusDropdown.set(false);
  }

  setPriorityFilter(value: string) {
    this._priorityFilter.set(value);
    this._page.set(1);
    this.showPriorityDropdown.set(false);
  }

  getCurrentStatusLabel(): string {
    return this.statusOptions().find(o => o.value === this._statusFilter())?.label ?? 'Todos los estados';
  }

  getCurrentPriorityLabel(): string {
    return this.priorityOptions.find(o => o.value === this._priorityFilter())?.label ?? 'Todas las prioridades';
  }

  openStatusDropdown() { this.showStatusDropdown.set(true); }
  closeStatusDropdown() { this.showStatusDropdown.set(false); }
  openPriorityDropdown() { this.showPriorityDropdown.set(true); }
  closePriorityDropdown() { this.showPriorityDropdown.set(false); }
  openLimitDropdown() { this.showLimitDropdown.set(true); }
  closeLimitDropdown() { this.showLimitDropdown.set(false); }

  // --- Pagination ---

  changePage(page: number) {
    if (page >= 1 && page <= this._totalPages()) {
      this._page.set(page);
    }
  }

  changeLimit(limit: number) {
    this._limit.set(limit);
    this._page.set(1);
    this.showLimitDropdown.set(false);
  }

  // --- View toggle ---

  toggleView(mode: 'list' | 'kanban') {
    this.viewMode.set(mode);
    if (mode === 'kanban') {
      this.loadKanbanData();
    }
  }

  loadKanbanData() {
    this.isLoadingKanban.set(true);
    this.workOrdersService.getKanbanBoard().subscribe({
      next: (data) => {
        this.kanbanColumns.set(data.sort((a, b) => a.order - b.order));
        this.isLoadingKanban.set(false);
      }
    });
  }

  onStageChange(event: { orderId: string, targetStageId: string, sourceStageId: string | null }) {
    this.isValidatingMove.set(event.orderId);

    this.workOrdersService.getTareasOrden(event.orderId).subscribe({
      next: (tasks: TareaOrden[]) => {
        this.isValidatingMove.set(null);
        const incomplete = tasks.filter(t =>
          ['pendiente', 'en_progreso', 'en_revision', 'rechazada'].includes(t.estado) &&
          t.tipo_tarea?.etapa_id === event.sourceStageId
        );
        if (incomplete.length > 0) {
          this.notify.error(
            `No se puede mover: hay ${incomplete.length} tarea(s) sin completar en la etapa actual.`,
            6000
          );
          this.loadKanbanData();
          return;
        }
        this.openStageChangeDialog(event.orderId, event.targetStageId);
      },
      error: () => {
        this.isValidatingMove.set(null);
        this.openStageChangeDialog(event.orderId, event.targetStageId);
      }
    });
  }

  private openStageChangeDialog(orderId: string, targetStageId: string) {
    const cols = this.kanbanColumns();
    const etapas: WorkOrderStage[] = cols.map(c => ({
      id: c.id,
      nombre: c.name,
      color: c.color,
      orden: c.order,
      tenantId: '',
      es_predeterminada: false,
      es_bloqueante: false,
      notifica_cliente: false,
      encargado_id: null,
      encargado: null,
    }));

    const etapaActualId = cols.find(c => c.workOrders.some(o => o.id === orderId))?.id ?? null;
    const lastStageId   = cols.reduce((max, c) => c.order > max.order ? c : max, cols[0])?.id;

    if (targetStageId === lastStageId) {
      const etapaDestino = etapas.find(e => e.id === targetStageId)!;
      this.dialog.open(InspeccionFinalDialogComponent, {
        width: '560px',
        maxWidth: '95vw',
        disableClose: true,
        autoFocus: false,
        panelClass: 'bg-transparent',
        data: { ordenId: orderId, etapaDestino },
      }).afterClosed().subscribe(() => this.loadKanbanData());
      return;
    }

    this.dialog.open(AvanzarEtapaDialogComponent, {
      width: '520px',
      maxWidth: '95vw',
      disableClose: true,
      autoFocus: false,
      panelClass: 'bg-transparent',
      data: { ordenId: orderId, etapaActualId, etapas, preselectedStageId: targetStageId, lastStageId },
    }).afterClosed().subscribe(() => {
      this.loadKanbanData();
    });
  }

  fetchOrders() {
    this.isLoading.set(true);
    this.workOrdersService.getOrders().subscribe({
      next: (data) => {
        this._orders.set(data);
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
      }
    });
  }

  applyFilter(event: Event) {
    this.searchQuery.set((event.target as HTMLInputElement).value ?? '');
    this._page.set(1);
  }

  clearSearch(input: HTMLInputElement) {
    input.value = '';
    this.searchQuery.set('');
    this._page.set(1);
  }

  printQR(orderId: string) {
    this.isPrinting.set(orderId);
    this.workOrdersService.printTravelerSheet(orderId).subscribe({
      next: () => this.isPrinting.set(null),
      error: () => {
        this.notify.error('Error al generar el PDF. Verificá la consola.');
        this.isPrinting.set(null);
      }
    });
  }

  printAdminSheet(orderId: string) {
    this.isPrintingAdmin.set(orderId);
    this.workOrdersService.printAdminSheet(orderId).subscribe({
      next: () => this.isPrintingAdmin.set(null),
      error: (err) => {
        this.isPrintingAdmin.set(null);
        const message = err.status === 403
          ? 'No tenés permiso para generar esta hoja'
          : err.status === 404
            ? 'Orden de trabajo no encontrada'
            : 'Error al generar la hoja administrativa.';
        this.notify.error(message, 6000);
      }
    });
  }

  openCreateDialog() {
    this.router.navigate(['/work-orders/nuevo']);
  }

  openHistory(order: any) {
    this.dialog.open(OrderHistoryDialogComponent, {
      width: '500px',
      maxWidth: '95vw',
      maxHeight: '90vh',
      data: {
        orderId: order.id,
        plate: order.patente,
        model: `${order.marca} ${order.modelo}`
      },
      autoFocus: false,
      panelClass: 'custom-dialog-container'
    });
  }

  openDetailPage(order: WorkOrder) {
    this.router.navigate(['/work-orders', order.id]);
  }

  openEditPage(order: WorkOrder) {
    if (!this.canEditOrder(order)) return;
    this.router.navigate(['/work-orders', order.id, 'editar']);
  }

  onFinalizeClick(order: KanbanWorkOrder) {
    this.dialog.open(FinalizeOrderDialogComponent, {
      maxWidth: '95vw',
      autoFocus: false,
      disableClose: true,
      panelClass: 'bg-transparent',
      data: order,
    }).afterClosed().subscribe((finalized: boolean) => {
      if (!finalized) return;
      if (this.viewMode() === 'kanban') {
        this.loadKanbanData();
      } else {
        this.fetchOrders();
      }
    });
  }

  private isTerminalStatus(status: string): boolean {
    const s = status?.toLowerCase();
    return s === WorkOrderStatus.CANCELADO || s === WorkOrderStatus.FINALIZADO;
  }

  canEditOrder(order: WorkOrder): boolean {
    return !this.isTerminalStatus(order.estado as string);
  }

  canCancelOrder(order: WorkOrder): boolean {
    return this.authService.hasRole(UserRole.DUENO, UserRole.ADMINISTRADOR) &&
      !this.isTerminalStatus(order.estado as string);
  }

  cancelOrder(order: WorkOrder): void {
    if (!window.confirm(`¿Confirmás que querés cancelar la orden #${order.numero_orden ?? ''}? Esta acción no se puede deshacer.`)) return;
    this.isCancelling.set(order.id);
    this.workOrdersService.changeStatus(order.id, { status: WorkOrderStatus.CANCELADO }).subscribe({
      next: () => {
        this.isCancelling.set(null);
        this.fetchOrders();
        this.notify.success('Orden cancelada.');
      },
      error: () => {
        this.isCancelling.set(null);
        this.notify.error('Error al cancelar la orden.');
      },
    });
  }

  canRestoreOrder(order: WorkOrder): boolean {
    return this.authService.hasRole(UserRole.DUENO, UserRole.ADMINISTRADOR) &&
      (order.estado as string)?.toLowerCase() === WorkOrderStatus.CANCELADO;
  }

  restoreOrder(order: WorkOrder): void {
    if (!window.confirm(`¿Confirmás que querés restaurar la orden #${order.numero_orden ?? ''}? Volverá al estado Recibido.`)) return;
    this.isRestoring.set(order.id);
    this.workOrdersService.changeStatus(order.id, { status: WorkOrderStatus.RECIBIDO }).subscribe({
      next: () => {
        this.isRestoring.set(null);
        this.fetchOrders();
        this.notify.success('Orden restaurada a Recibido.');
      },
      error: () => {
        this.isRestoring.set(null);
        this.notify.error('Error al restaurar la orden.');
      },
    });
  }

  parseLocalDate(dateStr: string): Date {
    const [y, m, d] = dateStr.split('T')[0].split('-').map(Number);
    return new Date(y, m - 1, d);
  }

  readonly getPriorityLabel = getPriorityLabel;
  readonly getPriorityClasses = getPriorityTailwind;
  readonly getPriorityIcon = getPriorityIcon;

  getDeliveryUrgency(order: WorkOrder): 'none' | 'ok' | 'urgent' | 'overdue' {
    if (!order.fecha_estimada_entrega) return 'none';
    const [y, m, d] = order.fecha_estimada_entrega.split('T')[0].split('-').map(Number);
    const delivery = new Date(y, m - 1, d);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const diffDays = Math.ceil((delivery.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays < 0) return 'overdue';
    if (diffDays <= 3) return 'urgent';
    return 'ok';
  }

  getDeliveryTooltip(order: WorkOrder): string {
    if (!order.fecha_estimada_entrega) return '';
    const [y, m, d] = order.fecha_estimada_entrega.split('T')[0].split('-').map(Number);
    const delivery = new Date(y, m - 1, d);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const diffDays = Math.ceil((delivery.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    const urgency = this.getDeliveryUrgency(order);
    if (urgency === 'overdue') return `Fecha de entrega vencida hace ${Math.abs(diffDays)} día(s)`;
    if (urgency === 'urgent') return diffDays === 0 ? '¡Entrega para hoy!' : `${diffDays} día(s) para la entrega`;
    return '';
  }

  readonly getStatusLabel = getStatusLabel;
  readonly getStatusTablerIcon = getStatusIcon;
  readonly getStatusInlineStyle = getStatusStyle;

}
