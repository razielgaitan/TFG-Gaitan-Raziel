import { Component, inject, signal, computed, DestroyRef, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { SnackbarService } from '../../../../core/services/snackbar.service';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { PartStatus, PART_STATUS_LABELS } from '../../../work-orders/models/work-order.model';
import { INSURANCE_COMPANIES } from '../../../work-orders/models/insurance-company.enum';
import { SparePartsService } from '../../../work-orders/services/spare-parts.service';

@Component({
  selector: 'app-edit-repuesto-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatProgressSpinnerModule],
  templateUrl: './edit-repuesto-page.component.html',
  styleUrl: './edit-repuesto-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EditRepuestoPageComponent {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private service = inject(SparePartsService);
  private notify = inject(SnackbarService);
  private destroyRef = inject(DestroyRef);

  private repuestoId = this.route.snapshot.paramMap.get('id')!;

  isLoadingData = signal(true);
  isSaving = signal(false);
  validationErrors = signal<string[]>([]);

  categoryList = signal<{ value: string; label: string }[]>([]);

  openDatos = signal(true);
  openProveedor = signal(false);
  openRemito = signal(false);
  openOpciones = signal(false);

  toggleDatos() { this.openDatos.update(v => !v); }
  toggleProveedor() { this.openProveedor.update(v => !v); }
  toggleRemito() { this.openRemito.update(v => !v); }
  toggleOpciones() { this.openOpciones.update(v => !v); }

  showCategoryDropdown = signal(false);
  showEstadoDropdown = signal(false);

  toggleCategoryDropdown() { this.showCategoryDropdown.update(v => !v); this.showEstadoDropdown.set(false); }
  toggleEstadoDropdown() { this.showEstadoDropdown.update(v => !v); this.showCategoryDropdown.set(false); }

  readonly allInsuranceCompanies = INSURANCE_COMPANIES;
  showInsuranceDropdown = signal(false);
  insuranceSearch = signal('');
  insuranceHighlightedIndex = signal(-1);

  closeInsuranceDropdownDelayed() { setTimeout(() => this.showInsuranceDropdown.set(false), 150); }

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
      document.getElementById('edit-repuesto-insurance-opts')
        ?.querySelectorAll('button')[index]
        ?.scrollIntoView({ block: 'nearest' });
    }, 0);
  }

  selectInsurance(company: string | null) {
    this.form.patchValue({ compania: company ?? '' });
    this.showInsuranceDropdown.set(false);
    this.insuranceHighlightedIndex.set(-1);
    this.insuranceSearch.set('');
  }

  readonly statusOptions = [
    { value: PartStatus.PENDIENTE, label: PART_STATUS_LABELS[PartStatus.PENDIENTE] },
    { value: PartStatus.EN_CAMINO, label: PART_STATUS_LABELS[PartStatus.EN_CAMINO] },
    { value: PartStatus.EN_TALLER, label: PART_STATUS_LABELS[PartStatus.EN_TALLER] },
  ];

  form = this.fb.group({
    descripcion: ['', Validators.required],
    categoria_id: ['' as string],
    marca: [''],
    cantidad: [1, [Validators.required, Validators.min(1)]],
    precio_unitario: [null as number | null],
    estado: [PartStatus.PENDIENTE as PartStatus],
    proveedor: [''],
    compania: [''],
    nro_siniestro: [''],
    nro_remito: [''],
    fecha_remito: [''],
    es_bloqueante: [false],
    fecha_estimada_llegada: [''],
    notas: [''],
  });

  private _formValues = toSignal(this.form.valueChanges, { initialValue: this.form.getRawValue() });

  selectedCategoryLabel = computed(() => {
    const val = this._formValues().categoria_id;
    return val ? (this.categoryList().find(c => c.value === val)?.label ?? val) : 'Sin categoría';
  });

  selectedEstadoLabel = computed(() => {
    const val = this._formValues().estado;
    return val ? (this.statusOptions.find(s => s.value === val)?.label ?? val) : 'Pendiente';
  });

  selectedInsurance = computed(() => this._formValues().compania ?? '');

  filteredInsurance = computed(() => {
    const term = this.insuranceSearch().toLowerCase().trim();
    if (!term) return this.allInsuranceCompanies;
    return this.allInsuranceCompanies.filter(c => c.toLowerCase().includes(term));
  });

  selectCategory(value: string) {
    this.form.patchValue({ categoria_id: value });
    this.showCategoryDropdown.set(false);
  }

  selectEstado(value: PartStatus) {
    this.form.patchValue({ estado: value });
    this.showEstadoDropdown.set(false);
  }

  constructor() {
    this.service.getCategories().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: cats => this.categoryList.set(cats),
    });

    this.service.getRepuestoById(this.repuestoId).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: r => {
        this.form.patchValue({
          descripcion: r.descripcion,
          categoria_id: r.categoria_id ?? '',
          marca: r.marca ?? '',
          cantidad: Number(r.cantidad),
          precio_unitario: r.precio_unitario ? Number(r.precio_unitario) : null,
          estado: r.estado,
          proveedor: r.proveedor ?? '',
          compania: r.compania ?? '',
          nro_siniestro: r.nro_siniestro ?? '',
          nro_remito: r.nro_remito ?? '',
          fecha_remito: r.fecha_remito ?? '',
          es_bloqueante: r.es_bloqueante,
          fecha_estimada_llegada: r.fecha_estimada_llegada ?? '',
          notas: r.notas ?? '',
        });
        this.isLoadingData.set(false);
      },
      error: () => {
        this.isLoadingData.set(false);
        this.notify.error('No se pudo cargar el repuesto.');
        this.router.navigate(['/spare-parts']);
      },
    });
  }

  save() {
    if (this.isSaving()) return;
    if (this.form.get('descripcion')?.invalid) {
      this.validationErrors.set(['La descripción del repuesto es obligatoria.']);
      return;
    }
    this.validationErrors.set([]);
    this.isSaving.set(true);

    const v = this.form.getRawValue();
    const dto = {
      descripcion: v.descripcion!.trim(),
      ...(v.marca?.trim() && { marca: v.marca.trim() }),
      cantidad: v.cantidad ?? 1,
      ...(v.precio_unitario != null && { precioUnitario: v.precio_unitario }),
      estado: v.estado ?? PartStatus.PENDIENTE,
      esBloqueante: v.es_bloqueante ?? false,
      ...(v.categoria_id && { categoriaId: v.categoria_id }),
      ...(v.proveedor?.trim() && { proveedor: v.proveedor.trim() }),
      ...(v.compania?.trim() && { compania: v.compania.trim() }),
      ...(v.nro_siniestro?.trim() && { nroSiniestro: v.nro_siniestro.trim() }),
      ...(v.nro_remito?.trim() && { nroRemito: v.nro_remito.trim() }),
      ...(v.fecha_remito && { fechaRemito: v.fecha_remito }),
      ...(v.fecha_estimada_llegada && { fechaEstimadaLlegada: v.fecha_estimada_llegada }),
      ...(v.notas?.trim() && { notas: v.notas.trim() }),
    };

    this.service.updateRepuesto(this.repuestoId, dto).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.isSaving.set(false);
        this.notify.success('Repuesto actualizado correctamente');
        this.router.navigate(['/spare-parts']);
      },
      error: (err) => {
        this.isSaving.set(false);
        const msg: string = err?.error?.message || 'Error al guardar los cambios.';
        this.validationErrors.set([Array.isArray(msg) ? msg.join(' ') : msg]);
      },
    });
  }

  goBack() { this.router.navigate(['/spare-parts']); }
}
