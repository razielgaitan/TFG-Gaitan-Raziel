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
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { FormArray, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { SnackbarService } from '../../../../core/services/snackbar.service';
import { catchError, forkJoin, of } from 'rxjs';

import { TooltipDirective } from '../../../../common/directives/tooltip.directive';
import { INSURANCE_COMPANIES } from '../../../work-orders/models/insurance-company.enum';
import { FromWorkOrderData, VehicleResponse, PART_CATEGORY_LABELS } from '../../../work-orders/models/work-order.model';
import { WorkOrdersService } from '../../../work-orders/services/work-orders.service';
import { VehicleDialogComponent } from '../../../vehicles/components/dialogs/vehicle-dialog/vehicle-dialog.component';
import { TipoTareaMatriz, SeccionMatriz } from '../../models/quote.model';
import { TeamService } from '../../../team/services/team.service';
import { Employee } from '../../../team/models/team.model';
import { ROLE_LABELS } from '../../../../core/constants';
import { QuotesService } from '../../services/quotes.service';
import { CreateQuoteDto, CreateQuotePartDto, Quote, QuoteFoto, UpdateQuoteDto, UpdateQuotePartDto, SetQuoteTareasDto } from '../../models/quote.model';
import { AuthService } from '../../../../core/services/auth.service';
import { LaborMatrixComponent } from '../../../../common/components/labor-matrix/labor-matrix.component';
import { QuotePhotosComponent } from '../quote-photos/quote-photos.component';

@Component({
  selector: 'app-create-quote-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatProgressSpinnerModule, LaborMatrixComponent, QuotePhotosComponent],
  templateUrl: './create-quote-page.component.html',
  styleUrl: './create-quote-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CreateQuotePageComponent implements OnInit {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private dialog = inject(MatDialog);
  private destroyRef = inject(DestroyRef);
  private workOrdersSvc = inject(WorkOrdersService);

  private teamSvc = inject(TeamService);
  private quotesSvc = inject(QuotesService);
  private authSvc = inject(AuthService);
  private notify = inject(SnackbarService);

  private laborMatrixComp = viewChild(LaborMatrixComponent);
  private photosComp = viewChild(QuotePhotosComponent);

  editQuoteId = signal<string | null>(null);
  isEditMode = computed(() => !!this.editQuoteId());
  fromWorkOrder = signal<FromWorkOrderData | null>(null);

  isLoading = signal(true);
  isSaving = signal(false);
  validationErrors = signal<string[]>([]);

  vehicleOptions = signal<VehicleResponse[]>([]);
  eligibleQuoters = signal<Employee[]>([]);
  taskTypes = signal<TipoTareaMatriz[]>([]);
  vehicleSections = signal<SeccionMatriz[]>([]);

  readonly allInsuranceCompanies = INSURANCE_COMPANIES;
  readonly partCategories = Object.entries(PART_CATEGORY_LABELS).map(([value, label]) => ({ value, label }));

  openGeneral = signal(true);
  openParts = signal(false);
  openPrices = signal(true);

  toggleGeneral() { this.openGeneral.update(v => !v); }
  toggleParts() { this.openParts.update(v => !v); }
  togglePrices() { this.openPrices.update(v => !v); }

  _initialMarkedCells = signal<Set<string>>(new Set<string>());
  _initialFotos = signal<QuoteFoto[]>([]);

  showVehicleDropdown = signal(false);
  vehicleSearchTerm = signal('');
  selectedVehicle = signal<VehicleResponse | null>(null);

  filteredVehicles = computed(() => {
    const term = this.vehicleSearchTerm().toLowerCase().trim();
    const all = this.vehicleOptions();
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
  }
  onVehicleFocus() { this.showVehicleDropdown.set(true); }
  closeVehicleDropdownDelayed() { setTimeout(() => this.showVehicleDropdown.set(false), 150); }

  selectVehicle(v: VehicleResponse) {
    this.selectedVehicle.set(v);
    this.quoteForm.patchValue({ vehicleId: v.id });
    this.showVehicleDropdown.set(false);
    this.vehicleSearchTerm.set('');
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

  showQuoterDropdown = signal(false);
  toggleQuoterDropdown() { this.showQuoterDropdown.update(v => !v); }
  closeQuoterDropdownDelayed() { setTimeout(() => this.showQuoterDropdown.set(false), 150); }

  selectedQuoter = computed(() => {
    const id = this._formValues().quotedById;
    return this.eligibleQuoters().find(q => q.id === id) ?? null;
  });

  selectQuoter(q: Employee | null) {
    this.quoteForm.patchValue({ quotedById: q?.id ?? null });
    this.showQuoterDropdown.set(false);
  }

  quoterLabel(q: Employee): string {
    return `${q.nombre_completo} (${(ROLE_LABELS as Record<string, string>)[q.rol] ?? q.rol})`;
  }

  showInsuranceDropdown = signal(false);
  insuranceSearch = signal('');
  insuranceHighlightedIndex = signal(-1);

  closeInsuranceDropdownDelayed() { setTimeout(() => this.showInsuranceDropdown.set(false), 150); }

  selectedInsurance = computed(() => this._formValues().insuranceCompany ?? '');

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
    this.insuranceSearch.set((event.target as HTMLInputElement).value);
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
        this.insuranceSearch.set('');
        input.blur();
        break;
    }
  }

  private _scrollInsuranceIntoView(index: number) {
    setTimeout(() => {
      document.getElementById('insurance-opts')
        ?.querySelectorAll('button')[index]
        ?.scrollIntoView({ block: 'nearest' });
    }, 0);
  }

  selectInsurance(company: string | null) {
    this.quoteForm.patchValue({
      insuranceCompany: company ?? '',
      isInsuranceClaim: !!company,
    });
    this.showInsuranceDropdown.set(false);
    this.insuranceHighlightedIndex.set(-1);
    this.insuranceSearch.set('');
  }

  quoteForm = this.fb.group({
    vehicleId: ['', Validators.required],
    quotedById: [null as string | null, Validators.required],
    plazoValidez: [10, [Validators.min(1)]],
    isInsuranceClaim: [false],
    insuranceCompany: [''],
    claimNumber: [''],
    cleasNumber: [''],
    observaciones: [''],
    laborBodyPrice: [0, [Validators.min(0)]],
    laborMechanicalPrice: [0, [Validators.min(0)]],
    paintPrice: [0, [Validators.min(0)]],
    miscPrice: [0, [Validators.min(0)]],
    parts: this.fb.array([]),
  });

  get partsArray(): FormArray { return this.quoteForm.get('parts') as FormArray; }

  private _formValues = toSignal(this.quoteForm.valueChanges, {
    initialValue: this.quoteForm.getRawValue(),
  });

  partsTotal = computed(() => {
    const parts = (this._formValues().parts as any[]) ?? [];
    return parts.reduce((sum, p) => sum + (+(p.unitPrice ?? 0)) * (+(p.quantity ?? 1)), 0);
  });

  grandTotal = computed(() => {
    const v = this._formValues();
    return (+(v.laborBodyPrice ?? 0)) + (+(v.laborMechanicalPrice ?? 0)) +
      (+(v.paintPrice ?? 0)) + (+(v.miscPrice ?? 0)) + this.partsTotal();
  });

  partsCount = computed(() => this.partsArray.length);

  private _originalPartIds = signal<string[]>([]);

  addPart() {
    this.partsArray.push(this.fb.group({
      partId: [null as string | null],
      name: ['', Validators.required],
      notes: [''],
      quantity: [1, [Validators.min(1)]],
      unitPrice: [0],
      categoria: ['' as string],
    }));
  }

  removePart(index: number) { this.partsArray.removeAt(index); }

  formatCurrency(val: number): string {
    return `$ ${(val ?? 0).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }

  clearIfZero(controlName: string) {
    const ctrl = this.quoteForm.get(controlName);
    if (+ctrl?.value === 0) ctrl?.setValue('');
  }

  restoreIfEmpty(controlName: string) {
    const ctrl = this.quoteForm.get(controlName);
    if (ctrl?.value === '' || ctrl?.value == null) ctrl?.setValue(0);
  }

  clearPartPriceIfZero(index: number) {
    const ctrl = this.partsArray.at(index).get('unitPrice');
    if (+ctrl?.value === 0) ctrl?.setValue('');
  }

  restorePartPriceIfEmpty(index: number) {
    const ctrl = this.partsArray.at(index).get('unitPrice');
    if (ctrl?.value === '' || ctrl?.value == null) ctrl?.setValue(0);
  }

  openCategoryDropdownIndex = signal<number | null>(null);

  toggleCategoryDropdown(index: number): void {
    this.openCategoryDropdownIndex.update(cur => cur === index ? null : index);
  }

  selectCategoryForPart(index: number, value: string): void {
    this.partsArray.at(index).get('categoria')?.setValue(value);
    this.openCategoryDropdownIndex.set(null);
  }

  getCategoryLabel(value: string): string {
    return this.partCategories.find(c => c.value === value)?.label ?? 'Sin categoría';
  }

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) this.editQuoteId.set(id);

    const nav = window.history.state;
    if (nav?.fromWorkOrder) this.fromWorkOrder.set(nav.fromWorkOrder as FromWorkOrderData);

    const base$ = forkJoin({
      vehicles: this.workOrdersSvc.getAllVehicles().pipe(catchError(() => of([]))),
      quoters: this.teamSvc.getEligibleReceivers().pipe(catchError(() => of([]))),
      matriz: this.quotesSvc.getMatrizPresupuesto(),
      quote: id ? this.quotesSvc.getById(id) : of(null),
      tareas: id ? this.quotesSvc.getTareas(id).pipe(catchError(() => of([]))) : of(null),
      fotos: id ? this.quotesSvc.getFotos(id).pipe(catchError(() => of([]))) : of(null),
    });

    base$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: ({ vehicles, quoters, matriz, quote, tareas, fotos }) => {
        this.vehicleOptions.set(vehicles);
        this.eligibleQuoters.set(quoters);
        this.taskTypes.set([...matriz.tipos_tarea].sort((a, b) => a.orden - b.orden));
        this.vehicleSections.set([...matriz.secciones].sort((a, b) => a.orden - b.orden));

        if (quote) {
          this._populateForm(quote, vehicles, tareas ?? [], fotos ?? []);
        } else {
          const currentId = this.authSvc.getUserId();
          if (currentId && quoters.some(q => q.id === currentId)) {
            this.quoteForm.patchValue({ quotedById: currentId });
          }
          const fwo = this.fromWorkOrder();
          if (fwo) {
            const match = vehicles.find(v => v.id === fwo.vehiculo_id);
            if (match) this.selectVehicle(match);
            if (fwo.es_siniestro) {
              this.quoteForm.patchValue({
                isInsuranceClaim: true,
                insuranceCompany: fwo.compania_seguro ?? '',
                claimNumber: fwo.numero_siniestro ?? '',
              });
            }
            if (fwo.repuesto_items?.length) {
              this.partsArray.clear();
              fwo.repuesto_items.forEach(p => {
                this.partsArray.push(this.fb.group({
                  partId: [null as string | null],
                  name: [p.descripcion],
                  notes: [p.marca ?? ''],
                  quantity: [p.cantidad ?? 1],
                  unitPrice: [p.precio_unitario ?? 0],
                  categoria: [p.categoria ?? ''],
                }));
              });
            }
          }
        }
        this.isLoading.set(false);
      },
      error: () => this.isLoading.set(false),
    });
  }

  private _populateForm(q: Quote, vehicles: VehicleResponse[], tareas: { pieza_id: string; tipo_tarea_id: string }[], fotos: QuoteFoto[]): void {
    const vehicle = vehicles.find(v => v.id === q.vehiculo_id);
    if (vehicle) this.selectVehicle(vehicle);

    this.quoteForm.patchValue({
      vehicleId: q.vehiculo_id,
      quotedById: q.creado_por,
      plazoValidez: q.plazo_validez,
      isInsuranceClaim: q.es_siniestro,
      insuranceCompany: q.compania_seguro ?? '',
      claimNumber: q.numero_siniestro ?? '',
      cleasNumber: q.numero_cleas ?? '',
      observaciones: q.observaciones ?? '',
      laborBodyPrice: +(q.mo_chapa || 0),
      laborMechanicalPrice: +(q.mo_mecanica || 0),
      paintPrice: +(q.pintura || 0),
      miscPrice: +(q.varios || 0),
    });

    if (q.compania_seguro) {
      this.insuranceSearch.set('');
    }

    this.partsArray.clear();
    this._originalPartIds.set((q.repuesto_items ?? []).map(p => p.id));
    (q.repuesto_items ?? []).forEach(p => {
      this.partsArray.push(this.fb.group({
        partId: [p.id],
        name: [p.descripcion, Validators.required],
        notes: [p.marca ?? ''],
        quantity: [p.cantidad, [Validators.min(1)]],
        unitPrice: [p.precio_unitario != null ? +p.precio_unitario : 0],
        categoria: [p.categoria ?? ''],
      }));
    });

    if (tareas.length) {
      this._initialMarkedCells.set(new Set(tareas.map(t => `${t.pieza_id}||${t.tipo_tarea_id}`)));
    }
    if (fotos.length) {
      this._initialFotos.set(fotos);
    }
  }

  save() {
    if (this.isSaving()) return;
    const errors: string[] = [];
    if (this.quoteForm.get('vehicleId')?.invalid) errors.push('Seleccioná un vehículo para continuar.');
    if (this.quoteForm.get('quotedById')?.invalid) errors.push('Seleccioná quién presupuestó.');
    if (errors.length) { this.validationErrors.set(errors); return; }
    this.validationErrors.set([]);
    this.isSaving.set(true);

    const v = this.quoteForm.getRawValue();

    const repuestoItems: CreateQuotePartDto[] = (this.partsArray.getRawValue() as any[])
      .filter(p => p.name?.trim())
      .map(p => ({
        descripcion: p.name.trim(),
        ...(p.notes?.trim() && { marca: p.notes.trim() }),
        cantidad: Math.round(p.quantity ?? 1),
        ...(p.unitPrice != null && p.unitPrice !== 0 && { precioUnitario: Number(p.unitPrice) }),
        ...(p.categoria && { categoria: p.categoria }),
      }));

    const markedCells = this.laborMatrixComp()?.markedCells() ?? new Set<string>();
    const tareasDto: SetQuoteTareasDto = {
      tareas: [...markedCells].map(key => {
        const [piezaId, tipoTareaId] = key.split('||');
        return { piezaId, tipoTareaId };
      }),
    };

    const fotosTempKeys = (this.photosComp()?.photos() ?? []).filter(p => !!p.tempKey).map(p => p.tempKey!);

    const editId = this.editQuoteId();

    if (editId) {
      const updatePayload: UpdateQuoteDto = {
        creadoPor: v.quotedById!,
        esSiniestro: v.isInsuranceClaim ?? false,
        companiaSeguro: v.insuranceCompany?.trim() || undefined,
        numeroSiniestro: v.claimNumber?.trim() || undefined,
        numeroCleas: v.cleasNumber?.trim() || undefined,
        plazoValidez: v.plazoValidez != null ? +v.plazoValidez : undefined,
        moChapa: v.laborBodyPrice ?? 0,
        moMecanica: v.laborMechanicalPrice ?? 0,
        pintura: v.paintPrice ?? 0,
        repuestos: this.partsTotal(),
        varios: v.miscPrice ?? 0,
        observaciones: v.observaciones?.trim() || undefined,
        ...(fotosTempKeys.length && { fotosTempKeys }),
      };

      this.quotesSvc.update(editId, updatePayload).pipe(
        takeUntilDestroyed(this.destroyRef)
      ).subscribe({
        next: (quote) => {
          const finish = () => {
            this.isSaving.set(false);
            this.notify.success('Presupuesto actualizado correctamente');
            this.router.navigate(['/quotes']);
          };

          type PartRaw = { partId: string | null; name: string; notes: string; quantity: number; unitPrice: number; categoria: string };
          const partsRaw = (this.partsArray.getRawValue() as PartRaw[]).filter(p => p.name?.trim());
          const currentIds = new Set(partsRaw.filter(p => p.partId).map(p => p.partId!));

          const toDto = (p: PartRaw) => ({
            descripcion: p.name.trim(),
            ...(p.notes?.trim() && { marca: p.notes.trim() }),
            cantidad: p.quantity ?? 1,
            ...(p.unitPrice != null && p.unitPrice !== 0 && { precioUnitario: Number(p.unitPrice) }),
            ...(p.categoria && { categoria: p.categoria }),
          });

          forkJoin([
            ...this._originalPartIds().filter(id => !currentIds.has(id)).map(id => this.quotesSvc.deletePart(quote.id, id)),
            ...partsRaw.filter(p => !p.partId).map(p => this.quotesSvc.addPart(quote.id, toDto(p) as CreateQuotePartDto)),
            ...partsRaw.filter(p => p.partId).map(p => this.quotesSvc.updatePart(quote.id, p.partId!, toDto(p) as UpdateQuotePartDto)),
            this.quotesSvc.setTareas(quote.id, tareasDto),
          ]).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({ next: finish, error: finish });
        },
        error: (err) => {
          this.isSaving.set(false);
          const msg: string = err?.error?.message || 'Error al actualizar el presupuesto.';
          this.validationErrors.set([Array.isArray(msg) ? msg.join(' ') : msg]);
        },
      });
      return;
    }

    const payload: CreateQuoteDto = {
      vehiculoId: v.vehicleId!,
      creadoPor: v.quotedById!,
      esSiniestro: v.isInsuranceClaim ?? false,
      ...(v.insuranceCompany?.trim() && { companiaSeguro: v.insuranceCompany }),
      ...(v.claimNumber?.trim() && { numeroSiniestro: v.claimNumber }),
      ...(v.cleasNumber?.trim() && { numeroCleas: v.cleasNumber }),
      ...(v.plazoValidez != null && { plazoValidez: +v.plazoValidez }),
      moChapa: v.laborBodyPrice ?? 0,
      moMecanica: v.laborMechanicalPrice ?? 0,
      pintura: v.paintPrice ?? 0,
      repuestos: this.partsTotal(),
      varios: v.miscPrice ?? 0,
      ...(v.observaciones?.trim() && { observaciones: v.observaciones }),
      ...(repuestoItems.length && { repuestoItems }),
      ...(fotosTempKeys.length && { fotosTempKeys }),
      ...(this.fromWorkOrder()?.orden_trabajo_id && { ordenTrabajoId: this.fromWorkOrder()!.orden_trabajo_id }),
    };

    this.quotesSvc.create(payload).pipe(
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: (quote) => {
        const finish = () => {
          this.isSaving.set(false);
          this.notify.success('Presupuesto creado correctamente');
          this.router.navigate(['/quotes']);
        };
        this.quotesSvc.setTareas(quote.id, tareasDto).pipe(
          takeUntilDestroyed(this.destroyRef)
        ).subscribe({ next: finish, error: finish });
      },
      error: (err) => {
        this.isSaving.set(false);
        const msg: string = err?.error?.message || 'Error al crear el presupuesto.';
        this.validationErrors.set([Array.isArray(msg) ? msg.join(' ') : msg]);
      },
    });
  }

  goBack() { this.router.navigate(['/quotes']); }
}
