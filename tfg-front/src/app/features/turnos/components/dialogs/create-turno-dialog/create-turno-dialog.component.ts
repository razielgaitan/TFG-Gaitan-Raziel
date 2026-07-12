import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { SnackbarService } from '../../../../../core/services/snackbar.service';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { TurnosService } from '../../../services/turnos.service';
import { CreateTurnoDialogData, CreateTurnoDto } from '../../../models/turnos.model';
import { WorkOrdersService } from '../../../../work-orders/services/work-orders.service';
import { VehicleResponse } from '../../../../work-orders/models/work-order.model';

@Component({
  selector: 'app-create-turno-dialog',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatDialogModule, MatProgressSpinnerModule],
  templateUrl: './create-turno-dialog.component.html',
  styleUrl: './create-turno-dialog.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CreateTurnoDialogComponent implements OnInit {
  private fb = inject(FormBuilder);
  private dialogRef = inject(MatDialogRef<CreateTurnoDialogComponent>);
  readonly data = inject<CreateTurnoDialogData>(MAT_DIALOG_DATA);
  private turnosSvc = inject(TurnosService);
  private workOrdersSvc = inject(WorkOrdersService);
  private notify = inject(SnackbarService);
  private destroyRef = inject(DestroyRef);

  readonly tipoOptions = [
    { value: 'chapa', label: 'Chapa' },
    { value: 'microbollo', label: 'Microbollo' },
  ];

  readonly prioridadOptions = [
    { value: 'normal', label: 'Normal' },
    { value: 'alta', label: 'Alta' },
    { value: 'baja', label: 'Baja' },
  ];

  readonly esFinDeSemana = computed(() => {
    const [y, m, d] = this.data.fecha.split('-').map(Number);
    const dow = new Date(y, m - 1, d).getDay();
    return dow === 0 || dow === 6;
  });

  isLoading = signal(true);
  isSaving = signal(false);

  vehicleOptions = signal<VehicleResponse[]>([]);
  vehicleSearchTerm = signal('');
  showVehicleDropdown = signal(false);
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

  showTipoDropdown = signal(false);
  selectedTipo = computed(() =>
    this.tipoOptions.find(t => t.value === this._formValues().tipo)?.label ?? 'Seleccioná un tipo'
  );

  showPrioridadDropdown = signal(false);
  selectedPrioridad = computed(() =>
    this.prioridadOptions.find(p => p.value === this._formValues().prioridad)?.label ?? 'Normal'
  );

  form = this.fb.group({
    vehicleId: ['', Validators.required],
    hora: [''],
    tipo: ['', Validators.required],
    prioridad: ['normal'],
    observaciones: [''],
  });

  private _formValues = signal(this.form.getRawValue());

  ngOnInit(): void {
    this.form.valueChanges.pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this._formValues.set(this.form.getRawValue()));

    this.workOrdersSvc.getAllVehicles()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (v) => { this.vehicleOptions.set(v); this.isLoading.set(false); },
        error: () => this.isLoading.set(false),
      });
  }

  onVehicleInput(event: Event): void {
    this.vehicleSearchTerm.set((event.target as HTMLInputElement).value);
    this.showVehicleDropdown.set(true);
  }
  onVehicleFocus(): void { this.showVehicleDropdown.set(true); }
  closeVehicleDropdownDelayed(): void { setTimeout(() => this.showVehicleDropdown.set(false), 150); }

  selectVehicle(v: VehicleResponse | null): void {
    this.selectedVehicle.set(v);
    this.form.patchValue({ vehicleId: v?.id ?? '' });
    this.showVehicleDropdown.set(false);
    this.vehicleSearchTerm.set('');
  }

  selectTipo(value: string): void {
    this.form.patchValue({ tipo: value });
    this.showTipoDropdown.set(false);
  }

  selectPrioridad(value: string): void {
    this.form.patchValue({ prioridad: value });
    this.showPrioridadDropdown.set(false);
  }

  toggleTipo(): void { this.showTipoDropdown.update(v => !v); }
  togglePrioridad(): void { this.showPrioridadDropdown.update(v => !v); }
  closeTipoDelayed(): void { setTimeout(() => this.showTipoDropdown.set(false), 150); }
  closePrioridadDelayed(): void { setTimeout(() => this.showPrioridadDropdown.set(false), 150); }

  save(): void {
    if (this.form.invalid || this.isSaving() || this.esFinDeSemana()) return;
    this.isSaving.set(true);

    const val = this.form.getRawValue();
    const dto: CreateTurnoDto = {
      fecha: this.data.fecha,
      tipo: val.tipo!,
      vehiculo_id: val.vehicleId!,
      ...(val.hora?.trim() && { hora: val.hora.trim() }),
      ...(val.prioridad && val.prioridad !== 'normal' && { prioridad: val.prioridad }),
      ...(val.observaciones?.trim() && { observaciones: val.observaciones.trim() }),
    };

    this.turnosSvc.create(dto).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.notify.success('Turno creado correctamente');
        this.dialogRef.close(true);
      },
      error: (err) => {
        const msg: string = err?.error?.message || 'Error al crear el turno.';
        this.notify.error(Array.isArray(msg) ? msg.join(' ') : msg);
        this.isSaving.set(false);
      },
    });
  }

  close(): void { this.dialogRef.close(); }
}
