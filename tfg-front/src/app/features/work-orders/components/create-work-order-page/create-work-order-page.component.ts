import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { SnackbarService } from '../../../../core/services/snackbar.service';
import { catchError, forkJoin, of } from 'rxjs';

import { AuthService } from '../../../../core/services/auth.service';
import { INSURANCE_COMPANIES } from '../../models/insurance-company.enum';
import {
  CreateOrderRepuestoItem,
  CreateWorkOrderDto,
  CreateWorkOrderTareaItem,
  FromQuoteData,
  PartCategory,
  PART_CATEGORY_LABELS,
  PersonalItem,
  PERSONAL_ITEM_LABELS,
  VehicleItem,
  VEHICLE_ITEM_LABELS,
  VehicleResponse,
  WorkOrderPriority,
} from '../../models/work-order.model';
import { WorkOrdersService } from '../../services/work-orders.service';
import { VehicleDialogComponent } from '../../../vehicles/components/dialogs/vehicle-dialog/vehicle-dialog.component';
import { TeamService } from '../../../team/services/team.service';
import { Employee } from '../../../team/models/team.model';
import { ROLE_LABELS } from '../../../../core/constants';
import { SettingsService } from '../../../settings/services/settings.service';
import { Location } from '../../../settings/models/settings.model';
import { SeccionMatriz, TipoTareaMatriz } from '../../../quotes/models/quote.model';
import { QuotesService } from '../../../quotes/services/quotes.service';
import { LaborMatrixComponent } from '../../../../common/components/labor-matrix/labor-matrix.component';

interface PartRow {
  name: string;
  brand: string;
  quantity: number;
  unitPrice: number;
  categoria: string;
}

@Component({
  selector: 'app-create-work-order-page',
  standalone: true,
  imports: [CommonModule, MatProgressSpinnerModule, LaborMatrixComponent],
  templateUrl: './create-work-order-page.component.html',
  styleUrl: './create-work-order-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CreateWorkOrderPageComponent implements OnInit {
  private router        = inject(Router);
  private dialog        = inject(MatDialog);
  private destroyRef    = inject(DestroyRef);
  private workOrdersSvc = inject(WorkOrdersService);
  private teamSvc       = inject(TeamService);
  private settingsSvc   = inject(SettingsService);
  private quotesSvc     = inject(QuotesService);
  private authSvc       = inject(AuthService);
  private notify        = inject(SnackbarService);

  private laborMatrixRef = viewChild(LaborMatrixComponent);

  // ── State ──────────────────────────────────────────────────────────────
  isLoading  = signal(true);
  isSaving   = signal(false);
  submitted  = signal(false);

  vehicleError = computed(() =>
    this.submitted() && !this.selectedVehicle()
      ? 'Seleccioná un vehículo para continuar.'
      : null
  );

  receiverError = computed(() =>
    this.submitted() && !this.receivedById()
      ? 'Seleccioná quién recibe el vehículo.'
      : null
  );

  dateError = computed(() => {
    if (!this.estimatedDeliveryDate()) return null;
    const [y, m, d] = this.estimatedDeliveryDate().split('-').map(Number);
    const delivery = new Date(y, m - 1, d);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return delivery < today ? 'La fecha no puede ser anterior a hoy.' : null;
  });

  validationErrors = computed(() =>
    [this.vehicleError(), this.receiverError(), this.dateError()]
      .filter(Boolean) as string[]
  );

  isFormValid = computed(() =>
    !!this.selectedVehicle() && !!this.receivedById() && !this.dateError()
  );

  // ── From quote ─────────────────────────────────────────────────────────
  fromQuote = signal<FromQuoteData | null>(null);

  // ── Data ───────────────────────────────────────────────────────────────
  vehicleOptions    = signal<VehicleResponse[]>([]);
  eligibleReceivers = signal<Employee[]>([]);

  readonly allInsuranceCompanies = INSURANCE_COMPANIES;
  readonly partCategories = Object.entries(PART_CATEGORY_LABELS).map(([value, label]) => ({ value, label }));
  readonly vehicleItemsList = Object.values(VehicleItem).map(v => ({
    value: v,
    label: VEHICLE_ITEM_LABELS[v],
  }));

  readonly personalItemsList = Object.values(PersonalItem).map(v => ({
    value: v,
    label: PERSONAL_ITEM_LABELS[v],
  }));

  readonly priorities = [
    { value: WorkOrderPriority.HIGH,   label: 'Alta' },
    { value: WorkOrderPriority.MEDIUM, label: 'Media' },
    { value: WorkOrderPriority.LOW,    label: 'Baja' },
  ];

  // ── Accordion ──────────────────────────────────────────────────────────
  openIngreso   = signal(true);
  openOperativo = signal(true);
  openSeguro    = signal(true);
  openParts     = signal(true);

  toggleIngreso()   { this.openIngreso.update(v => !v); }
  toggleOperativo() { this.openOperativo.update(v => !v); }
  toggleSeguro()    { this.openSeguro.update(v => !v); }
  toggleParts()     { this.openParts.update(v => !v); }

  // ── Vehicle dropdown ───────────────────────────────────────────────────
  showVehicleDropdown = signal(false);
  vehicleSearchTerm   = signal('');
  selectedVehicle     = signal<VehicleResponse | null>(null);

  filteredVehicles = computed(() => {
    const term = this.vehicleSearchTerm().toLowerCase().trim();
    const all  = this.vehicleOptions();
    if (!term) return all.slice(0, 30);
    return all.filter(v =>
      v.patente.toLowerCase().includes(term) ||
      v.marca.toLowerCase().includes(term) ||
      v.modelo.toLowerCase().includes(term) ||
      (v.cliente?.nombre_completo ?? '').toLowerCase().includes(term)
    );
  });

  onVehicleInput(event: Event) {
    this.vehicleSearchTerm.set((event.target as HTMLInputElement).value);
    this.showVehicleDropdown.set(true);
    if (this.selectedVehicle()) this.clearVehicle();
  }
  onVehicleFocus() { this.showVehicleDropdown.set(true); }
  closeVehicleDropdownDelayed() { setTimeout(() => this.showVehicleDropdown.set(false), 150); }

  selectVehicle(v: VehicleResponse) {
    this.resetAutoQuote();
    this.selectedVehicle.set(v);
    this.showVehicleDropdown.set(false);
    this.vehicleSearchTerm.set('');
    if (this.fromQuote()?.vehiculo_id !== v.id) this.loadPendingQuote(v.id);
  }

  clearVehicle() {
    this.resetAutoQuote();
    this.selectedVehicle.set(null);
  }

  private matriz: { secciones: any[]; tipos_tarea: any[] } | null = null;
  private autoQuote = false;

  private loadPendingQuote(vehicleId: string) {
    this.workOrdersSvc.getPendingQuote(vehicleId).pipe(
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: ({ presupuesto }) => {
        if (!presupuesto || this.selectedVehicle()?.id !== vehicleId) return;
        this.autoQuote = true;
        this.fromQuote.set(presupuesto);
        this.applyQuote(presupuesto);
      },
      // Si falla la consulta, el back igualmente aplica el presupuesto pendiente al crear la orden.
      error: () => {},
    });
  }

  private resetAutoQuote() {
    if (!this.autoQuote) return;
    const fq = this.fromQuote();
    this.autoQuote = false;
    this.fromQuote.set(null);
    this.parts.set([]);
    this._initialMarkedCells.set(new Set<string>());
    if (fq?.es_siniestro) {
      this.isInsuranceClaim.set(false);
      this.insuranceCompany.set('');
      this.claimNumber.set('');
    }
  }

  private applyQuote(fq: FromQuoteData) {
    if (fq.es_siniestro) {
      this.isInsuranceClaim.set(true);
      this.insuranceCompany.set(fq.compania_seguro ?? '');
      this.claimNumber.set(fq.numero_siniestro ?? '');
    }
    if (fq.repuesto_items?.length) {
      this.parts.set(fq.repuesto_items.map(p => ({
        name: p.descripcion, brand: p.marca ?? '', quantity: p.cantidad, unitPrice: p.precio_unitario, categoria: '',
      })));
    }
    if (fq.tareas?.length && this.matriz) {
      const validPiezaIds = new Set(this.matriz.secciones.flatMap((s: any) => s.piezas.map((p: any) => p.id)));
      const validTaskIds  = new Set(this.matriz.tipos_tarea.map((t: any) => t.id));
      const keys = new Set(
        fq.tareas
          .filter(j => validPiezaIds.has(j.pieza_id) && validTaskIds.has(j.tipo_tarea_id))
          .map(j => `${j.pieza_id}||${j.tipo_tarea_id}`)
      );
      this._initialMarkedCells.set(keys);
    }
  }

  openNewVehicleDialog() {
    this.showVehicleDropdown.set(false);
    this.dialog.open(VehicleDialogComponent, {
      width: '580px', maxWidth: '95vw', disableClose: true, autoFocus: false,
    }).afterClosed().pipe(takeUntilDestroyed(this.destroyRef)).subscribe((newVehicle: VehicleResponse) => {
      if (newVehicle) {
        this.vehicleOptions.update(list => [newVehicle, ...list]);
        this.selectVehicle(newVehicle);
      }
    });
  }

  // ── Form fields ────────────────────────────────────────────────────────
  mileage        = signal<number | null>(null);
  fuelLevel      = signal(50);
  tarjetaVerde   = signal(false);
  vehiculoLavado = signal(false);
  selectedVehicleItems  = signal<Set<VehicleItem>>(new Set());
  selectedPersonalItems = signal<Set<PersonalItem>>(new Set());

  estimatedDeliveryDate = signal('');
  descripcion   = signal('');
  priority      = signal<WorkOrderPriority>(WorkOrderPriority.MEDIUM);
  receivedById  = signal<string | null>(null);

  isInsuranceClaim = signal(false);
  insuranceCompany = signal('');
  claimNumber      = signal('');

  // ── Priority dropdown ──────────────────────────────────────────────────
  showPriorityDropdown = signal(false);
  togglePriorityDropdown() { this.showPriorityDropdown.update(v => !v); }
  closePriorityDropdownDelayed() { setTimeout(() => this.showPriorityDropdown.set(false), 150); }

  getPriorityLabel(v: WorkOrderPriority): string {
    return this.priorities.find(p => p.value === v)?.label ?? v;
  }

  selectPriority(v: WorkOrderPriority) {
    this.priority.set(v);
    this.showPriorityDropdown.set(false);
  }

  // ── Receiver dropdown ──────────────────────────────────────────────────
  showReceiverDropdown = signal(false);
  toggleReceiverDropdown() { this.showReceiverDropdown.update(v => !v); }
  closeReceiverDropdownDelayed() { setTimeout(() => this.showReceiverDropdown.set(false), 150); }

  selectedReceiver = computed(() =>
    this.eligibleReceivers().find(r => r.id === this.receivedById()) ?? null
  );

  receiverLabel(r: Employee): string {
    return `${r.nombre_completo} (${(ROLE_LABELS as Record<string, string>)[r.rol] ?? r.rol})`;
  }

  selectReceiver(r: Employee | null) {
    this.receivedById.set(r?.id ?? null);
    this.showReceiverDropdown.set(false);
  }

  // ── Location dropdown ──────────────────────────────────────────────────
  locations            = signal<Location[]>([]);
  currentLocationId    = signal<string | null>(null);
  showLocationDropdown = signal(false);

  selectedLocation = computed(() =>
    this.locations().find(l => l.id === this.currentLocationId()) ?? null
  );

  toggleLocationDropdown()       { this.showLocationDropdown.update(v => !v); }
  closeLocationDropdownDelayed() { setTimeout(() => this.showLocationDropdown.set(false), 150); }

  selectLocation(l: Location | null) {
    this.currentLocationId.set(l?.id ?? null);
    this.showLocationDropdown.set(false);
  }

  // ── Insurance dropdown ─────────────────────────────────────────────────
  showInsuranceDropdown     = signal(false);
  insuranceSearch           = signal('');
  insuranceHighlightedIndex = signal(-1);

  closeInsuranceDropdownDelayed() { setTimeout(() => this.showInsuranceDropdown.set(false), 150); }

  filteredInsurance = computed(() => {
    const term = this.insuranceSearch().toLowerCase().trim();
    if (!term) return this.allInsuranceCompanies;
    return this.allInsuranceCompanies.filter(c => c.toLowerCase().includes(term));
  });

  onInsuranceFocus() {
    this.showInsuranceDropdown.set(true);
    this.insuranceHighlightedIndex.set(-1);
  }

  onInsuranceInput(event: Event) {
    const val = (event.target as HTMLInputElement).value;
    this.insuranceSearch.set(val);
    this.insuranceCompany.set(val);
    this.insuranceHighlightedIndex.set(-1);
    this.showInsuranceDropdown.set(true);
  }

  onInsuranceKeydown(event: KeyboardEvent, input: HTMLInputElement) {
    const items = this.filteredInsurance();
    if (!this.showInsuranceDropdown()) {
      if (event.key === 'ArrowDown') { event.preventDefault(); this.onInsuranceFocus(); }
      return;
    }
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        this.insuranceHighlightedIndex.update(i => Math.min(i + 1, items.length - 1));
        this._scrollInsuranceIntoView(this.insuranceHighlightedIndex());
        break;
      case 'ArrowUp':
        event.preventDefault();
        this.insuranceHighlightedIndex.update(i => Math.max(i - 1, 0));
        this._scrollInsuranceIntoView(this.insuranceHighlightedIndex());
        break;
      case 'Enter':
        event.preventDefault();
        const idx = this.insuranceHighlightedIndex();
        if (idx >= 0 && idx < items.length) this.selectInsurance(items[idx]);
        break;
      case 'Escape':
        event.preventDefault();
        this.showInsuranceDropdown.set(false);
        this.insuranceHighlightedIndex.set(-1);
        input.blur();
        break;
    }
  }

  private _scrollInsuranceIntoView(index: number) {
    setTimeout(() => {
      document.getElementById('wo-insurance-opts')
        ?.querySelectorAll('button')[index]
        ?.scrollIntoView({ block: 'nearest' });
    }, 0);
  }

  selectInsurance(company: string) {
    this.insuranceCompany.set(company);
    this.insuranceSearch.set('');
    this.showInsuranceDropdown.set(false);
    this.insuranceHighlightedIndex.set(-1);
  }

  toggleInsuranceClaim() {
    const next = !this.isInsuranceClaim();
    this.isInsuranceClaim.set(next);
    if (!next) {
      this.insuranceCompany.set('');
      this.claimNumber.set('');
      this.insuranceSearch.set('');
    }
  }

  // ── Vehicle items ──────────────────────────────────────────────────────
  isVehicleItemSelected(item: VehicleItem): boolean {
    return this.selectedVehicleItems().has(item);
  }

  toggleVehicleItem(item: VehicleItem): void {
    this.selectedVehicleItems.update(set => {
      const next = new Set(set);
      next.has(item) ? next.delete(item) : next.add(item);
      return next;
    });
  }

  isPersonalItemSelected(item: PersonalItem): boolean {
    return this.selectedPersonalItems().has(item);
  }

  togglePersonalItem(item: PersonalItem): void {
    this.selectedPersonalItems.update(set => {
      const next = new Set(set);
      next.has(item) ? next.delete(item) : next.add(item);
      return next;
    });
  }

  // ── Delivery date shortcuts ────────────────────────────────────────────
  setDeliveryDate(days: number): void {
    const d = new Date();
    d.setDate(d.getDate() + days);
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    this.estimatedDeliveryDate.set(iso);
  }

  // ── Fuel dropdown ──────────────────────────────────────────────────────
  showFuelDropdown = signal(false);

  readonly fuelOptions = [
    { value: 0,   label: 'Vacío (0%)' },
    { value: 25,  label: '1/4' },
    { value: 50,  label: '1/2' },
    { value: 75,  label: '3/4' },
    { value: 100, label: 'Lleno (100%)' },
  ];

  closeFuelDropdownDelayed() { setTimeout(() => this.showFuelDropdown.set(false), 150); }

  selectFuel(value: number) {
    this.fuelLevel.set(value);
    this.showFuelDropdown.set(false);
  }

  getFuelLabel(): string {
    return this.fuelOptions.find(o => o.value === this.fuelLevel())?.label ?? 'Seleccioná';
  }

  // ── Job matrix data ────────────────────────────────────────────────────
  taskTypes       = signal<TipoTareaMatriz[]>([]);
  vehicleSections = signal<SeccionMatriz[]>([]);
  _initialMarkedCells = signal<Set<string>>(new Set<string>());

  // ── Repuestos ──────────────────────────────────────────────────────────
  parts = signal<PartRow[]>([]);

  partsTotal = computed(() =>
    this.parts().reduce((sum, p) => sum + (p.unitPrice ?? 0) * (p.quantity ?? 1), 0)
  );

  partsCount = computed(() => this.parts().length);

  addPart() {
    this.parts.update(list => [...list, { name: '', brand: '', quantity: 1, unitPrice: 0, categoria: '' }]);
  }

  removePart(index: number) {
    this.parts.update(list => list.filter((_, i) => i !== index));
  }

  updatePartField(index: number, field: keyof PartRow, value: string | number) {
    this.parts.update(list =>
      list.map((p, i) => i === index ? { ...p, [field]: value } : p)
    );
  }

  clearPartPriceIfZero(index: number, input: HTMLInputElement) {
    if (+input.value === 0) input.value = '';
  }

  restorePartPriceIfEmpty(index: number, input: HTMLInputElement) {
    if (input.value === '' || input.value == null) {
      input.value = '0';
      this.updatePartField(index, 'unitPrice', 0);
    }
  }

  formatCurrency(val: number): string {
    return `$ ${(val ?? 0).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }

  openCategoryDropdownIndex = signal<number | null>(null);

  toggleCategoryDropdown(index: number): void {
    this.openCategoryDropdownIndex.update(cur => cur === index ? null : index);
  }

  getCategoryLabel(value: string): string {
    return this.partCategories.find(c => c.value === value)?.label ?? 'Sin categoría';
  }

  // ── Lifecycle ──────────────────────────────────────────────────────────
  ngOnInit(): void {
    const nav = window.history.state;
    if (nav?.fromQuote) this.fromQuote.set(nav.fromQuote as FromQuoteData);

    forkJoin({
      vehicles:  this.workOrdersSvc.getAllVehicles().pipe(catchError(() => of([]))),
      receivers: this.teamSvc.getEligibleReceivers().pipe(catchError(() => of([]))),
      locations: this.settingsSvc.getLocations().pipe(catchError(() => of([]))),
      matriz:    this.quotesSvc.getMatrizPresupuesto().pipe(catchError(() => of(null))),
    }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: ({ vehicles, receivers, locations, matriz }) => {
        this.vehicleOptions.set(vehicles);
        this.eligibleReceivers.set(receivers);

        this.locations.set(locations);
        if (locations.length === 1) {
          this.currentLocationId.set(locations[0].id);
        }

        this.matriz = matriz;
        if (matriz) {
          this.taskTypes.set([...matriz.tipos_tarea].sort((a, b) => a.orden - b.orden));
          this.vehicleSections.set([...matriz.secciones].sort((a, b) => a.orden - b.orden));
        }

        const currentId = this.authSvc.getUserId();
        if (currentId && receivers.some(r => r.id === currentId)) {
          this.receivedById.set(currentId);
        }

        const fq = this.fromQuote();
        if (fq) {
          const match = vehicles.find(v => v.id === fq.vehiculo_id);
          if (match) this.selectVehicle(match);
          this.applyQuote(fq);
        }

        this.isLoading.set(false);
      },
      error: () => this.isLoading.set(false),
    });
  }

  // ── Submit ─────────────────────────────────────────────────────────────
  save() {
    if (this.isSaving()) return;

    this.submitted.set(true);
    if (this.validationErrors().length) return;

    this.isSaving.set(true);

    const fq = this.fromQuote();
    const markedCells = this.laborMatrixRef()?.markedCells() ?? new Set<string>();

    const repuestosItems: CreateOrderRepuestoItem[] = this.parts()
      .filter(p => p.name.trim())
      .map(p => ({
        descripcion: p.name.trim(),
        ...(p.brand.trim()  && { marca:         p.brand.trim() }),
        ...(p.quantity      && { cantidad:       Math.round(p.quantity) }),
        ...(p.unitPrice     && { precioUnitario: p.unitPrice }),
        ...(p.categoria     && { categoria:      p.categoria as PartCategory }),
      }));

    const tareasItems: CreateWorkOrderTareaItem[] = [...markedCells].map(key => {
      const [piezaId, tipoTareaId] = key.split('||');
      return { piezaId, tipoTareaId };
    });

    const payload: CreateWorkOrderDto = {
      vehiculo_id:       this.selectedVehicle()!.id,
      nivel_combustible: this.fuelLevel(),
      kilometraje:       this.mileage() ?? undefined,
      prioridad:         this.priority(),
      tarjeta_verde:     this.tarjetaVerde() || undefined,
      vehiculo_lavado:   this.vehiculoLavado() || undefined,
      ...(this.currentLocationId()      && { ubicacion_actual_id:   this.currentLocationId()! }),
      ...(this.descripcion().trim()     && { descripcion:            this.descripcion().trim() }),
      ...(this.estimatedDeliveryDate() && { fecha_estimada_entrega: this.estimatedDeliveryDate() }),
      ...(this.receivedById()          && { creado_por:             this.receivedById()! }),
      ...(this.isInsuranceClaim()      && { es_siniestro:           true }),
      ...(this.isInsuranceClaim() && this.insuranceCompany().trim() && { compania_seguro:  this.insuranceCompany().trim() }),
      ...(this.isInsuranceClaim() && this.claimNumber().trim()      && { numero_siniestro: this.claimNumber().trim() }),
      ...(this.selectedVehicleItems().size  && { elementos_vehiculo:   [...this.selectedVehicleItems()] }),
      ...(this.selectedPersonalItems().size && { elementos_personales: [...this.selectedPersonalItems()] }),
      ...(!fq && repuestosItems.length && { repuestosItems }),
      ...(!fq && tareasItems.length    && { tareasItems }),
      ...(fq?.presupuesto_id && { presupuesto_id: fq.presupuesto_id }),
    };

    this.workOrdersSvc.createOrder(payload).pipe(
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: () => {
        this.isSaving.set(false);
        this.notify.success('Orden de trabajo creada correctamente');
        this.router.navigate(['/work-orders']);
      },
      error: (err) => {
        this.isSaving.set(false);
        const raw = err?.error?.message;
        const msg: string = Array.isArray(raw) ? raw.join(' ') : (raw || 'Error al crear la orden de trabajo.');
        this.notify.error(msg, 5000);
      },
    });
  }

  goBack() { this.router.navigate(['/work-orders']); }
}
