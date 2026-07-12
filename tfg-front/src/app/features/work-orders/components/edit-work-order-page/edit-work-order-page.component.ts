import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { SnackbarService } from '../../../../core/services/snackbar.service';
import { catchError, forkJoin, of } from 'rxjs';

import { INSURANCE_COMPANIES } from '../../models/insurance-company.enum';
import {
  PersonalItem,
  PERSONAL_ITEM_LABELS,
  UpdateWorkOrderDto,
  VehicleItem,
  VEHICLE_ITEM_LABELS,
  WorkOrder,
  WorkOrderPriority,
} from '../../models/work-order.model';
import { WorkOrdersService } from '../../services/work-orders.service';
import { SettingsService } from '../../../settings/services/settings.service';
import { Location } from '../../../settings/models/settings.model';

@Component({
  selector: 'app-edit-work-order-page',
  standalone: true,
  imports: [CommonModule, MatProgressSpinnerModule],
  templateUrl: './edit-work-order-page.component.html',
  styleUrl: './edit-work-order-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EditWorkOrderPageComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private workOrdersSvc = inject(WorkOrdersService);
  private settingsSvc = inject(SettingsService);
  private notify = inject(SnackbarService);
  private destroyRef = inject(DestroyRef);

  isLoading = signal(true);
  isSaving = signal(false);
  order = signal<WorkOrder | null>(null);

  readonly allInsuranceCompanies = INSURANCE_COMPANIES;
  readonly vehicleItemsList = Object.values(VehicleItem).map(v => ({
    value: v, label: VEHICLE_ITEM_LABELS[v],
  }));
  readonly personalItemsList = Object.values(PersonalItem).map(v => ({
    value: v, label: PERSONAL_ITEM_LABELS[v],
  }));
  readonly priorities = [
    { value: WorkOrderPriority.HIGH, label: 'Alta' },
    { value: WorkOrderPriority.MEDIUM, label: 'Media' },
    { value: WorkOrderPriority.LOW, label: 'Baja' },
  ];
  readonly fuelOptions = [
    { value: 0, label: 'Vacío (0%)' },
    { value: 25, label: '1/4' },
    { value: 50, label: '1/2' },
    { value: 75, label: '3/4' },
    { value: 100, label: 'Lleno (100%)' },
  ];

  estimatedDeliveryDate = signal('');
  descripcion = signal('');
  priority = signal<WorkOrderPriority>(WorkOrderPriority.MEDIUM);
  fuelLevel = signal(50);
  mileage = signal<number | null>(null);
  tarjetaVerde = signal(false);
  vehiculoLavado = signal(false);
  isInsuranceClaim = signal(false);
  insuranceCompany = signal('');
  claimNumber = signal('');
  selectedVehicleItems = signal<Set<VehicleItem>>(new Set());
  selectedPersonalItems = signal<Set<PersonalItem>>(new Set());

  locations = signal<Location[]>([]);
  currentLocationId = signal<string | null>(null);
  showLocationDropdown = signal(false);

  selectedLocation = computed(() =>
    this.locations().find(l => l.id === this.currentLocationId()) ?? null
  );

  toggleLocationDropdown() { this.showLocationDropdown.update(v => !v); }
  closeLocationDropdownDelayed() { setTimeout(() => this.showLocationDropdown.set(false), 150); }
  selectLocation(l: Location | null) {
    this.currentLocationId.set(l?.id ?? null);
    this.showLocationDropdown.set(false);
  }

  openIngreso = signal(true);
  openOperativo = signal(true);
  openSeguro = signal(true);

  toggleIngreso() { this.openIngreso.update(v => !v); }
  toggleOperativo() { this.openOperativo.update(v => !v); }
  toggleSeguro() { this.openSeguro.update(v => !v); }

  showPriorityDropdown = signal(false);
  togglePriorityDropdown() { this.showPriorityDropdown.update(v => !v); }
  closePriorityDropdownDelayed() { setTimeout(() => this.showPriorityDropdown.set(false), 150); }
  selectPriority(v: WorkOrderPriority) {
    this.priority.set(v);
    this.showPriorityDropdown.set(false);
  }
  getPriorityLabel(v: WorkOrderPriority): string {
    return this.priorities.find(p => p.value === v)?.label ?? v;
  }

  showFuelDropdown = signal(false);
  closeFuelDropdownDelayed() { setTimeout(() => this.showFuelDropdown.set(false), 150); }
  selectFuel(value: number) {
    this.fuelLevel.set(value);
    this.showFuelDropdown.set(false);
  }
  getFuelLabel(): string {
    return this.fuelOptions.find(o => o.value === this.fuelLevel())?.label ?? 'Seleccioná';
  }

  showInsuranceDropdown = signal(false);
  insuranceSearch = signal('');
  insuranceHighlightedIndex = signal(-1);

  filteredInsurance = computed(() => {
    const term = this.insuranceSearch().toLowerCase().trim();
    if (!term) return this.allInsuranceCompanies;
    return this.allInsuranceCompanies.filter(c => c.toLowerCase().includes(term));
  });

  closeInsuranceDropdownDelayed() { setTimeout(() => this.showInsuranceDropdown.set(false), 150); }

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

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id')!;

    forkJoin({
      order: this.workOrdersSvc.getOrderById(id),
      locations: this.settingsSvc.getLocations().pipe(catchError(() => of([]))),
    }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: ({ order, locations }) => {
        if (this._isTerminal(order.estado)) {
          this.notify.error('No se puede editar una orden finalizada o cancelada.');
          this.router.navigate(['/work-orders']);
          return;
        }
        this.order.set(order);
        this.locations.set(locations);
        this._populate(order);
        this.isLoading.set(false);
      },
      error: () => {
        this.notify.error('Error al cargar la orden.');
        this.router.navigate(['/work-orders']);
      },
    });
  }

  private _isTerminal(status: string): boolean {
    const s = status?.toLowerCase();
    return s === 'cancelado' || s === 'finalizado' || s === 'delivered' || s === 'not_finished';
  }

  private _populate(o: WorkOrder): void {
    this.estimatedDeliveryDate.set(o.fecha_estimada_entrega?.split('T')[0] ?? '');
    this.descripcion.set(o.descripcion ?? '');
    this.priority.set(o.prioridad ?? WorkOrderPriority.MEDIUM);
    this.fuelLevel.set(Number(o.nivel_combustible) ?? 50);
    this.mileage.set(o.kilometraje ?? null);
    this.tarjetaVerde.set(o.tarjeta_verde ?? false);
    this.vehiculoLavado.set(o.vehiculo_lavado ?? false);
    this.isInsuranceClaim.set(o.es_siniestro ?? false);
    this.insuranceCompany.set(o.compania_seguro ?? '');
    this.claimNumber.set(o.numero_siniestro ?? '');
    this.currentLocationId.set(o.ubicacion_actual_id ?? null);
    if (o.elementos_vehiculo?.length) {
      this.selectedVehicleItems.set(new Set(o.elementos_vehiculo));
    }
    if (o.elementos_personales?.length) {
      this.selectedPersonalItems.set(new Set(o.elementos_personales));
    }
  }

  save(): void {
    if (this.isSaving()) return;
    const o = this.order();
    if (!o) return;

    this.isSaving.set(true);

    const payload: UpdateWorkOrderDto = {
      descripcion: this.descripcion().trim() || undefined,
      prioridad: this.priority(),
      nivel_combustible: this.fuelLevel(),
      kilometraje: this.mileage() ?? undefined,
      tarjeta_verde: this.tarjetaVerde(),
      vehiculo_lavado: this.vehiculoLavado(),
      ubicacion_actual_id: this.currentLocationId(),
      es_siniestro: this.isInsuranceClaim(),
      ...(this.estimatedDeliveryDate() && { fecha_estimada_entrega: this.estimatedDeliveryDate() }),
      ...(this.isInsuranceClaim() && this.insuranceCompany().trim() && { compania_seguro: this.insuranceCompany().trim() }),
      ...(this.isInsuranceClaim() && this.claimNumber().trim() && { numero_siniestro: this.claimNumber().trim() }),
      ...(this.selectedVehicleItems().size && { elementos_vehiculo: [...this.selectedVehicleItems()] }),
      ...(this.selectedPersonalItems().size && { elementos_personales: [...this.selectedPersonalItems()] }),
    };

    this.workOrdersSvc.updateOrder(o.id, payload)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isSaving.set(false);
          this.notify.success('Orden actualizada correctamente.');
          this.router.navigate(['/work-orders']);
        },
        error: (err) => {
          this.isSaving.set(false);
          const raw = err?.error?.message;
          const msg: string = Array.isArray(raw) ? raw.join(' ') : (raw || 'Error al actualizar la orden.');
          this.notify.error(msg, 5000);
        },
      });
  }

  goBack(): void { this.router.navigate(['/work-orders']); }
}
