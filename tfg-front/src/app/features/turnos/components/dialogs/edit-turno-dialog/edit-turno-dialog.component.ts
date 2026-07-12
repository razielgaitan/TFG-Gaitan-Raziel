import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { SnackbarService } from '../../../../../core/services/snackbar.service';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { TurnosService } from '../../../services/turnos.service';
import { Appointment } from '../../../models/turnos.model';

function noWeekendValidator(control: AbstractControl): ValidationErrors | null {
  if (!control.value) return null;
  const [y, m, d] = (control.value as string).split('-').map(Number);
  const dow = new Date(y, m - 1, d).getDay();
  return (dow === 0 || dow === 6) ? { weekend: true } : null;
}

function noPastDateValidator(control: AbstractControl): ValidationErrors | null {
  if (!control.value) return null;
  const [y, m, d] = (control.value as string).split('-').map(Number);
  const selected = new Date(y, m - 1, d);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return selected < today ? { pastDate: true } : null;
}

@Component({
  selector: 'app-edit-turno-dialog',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatDialogModule, MatProgressSpinnerModule],
  templateUrl: './edit-turno-dialog.component.html',
  styleUrl: './edit-turno-dialog.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EditTurnoDialogComponent {
  private fb = inject(FormBuilder);
  private dialogRef = inject(MatDialogRef<EditTurnoDialogComponent>);
  readonly appt = inject<Appointment>(MAT_DIALOG_DATA);
  private turnosSvc = inject(TurnosService);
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

  isSaving = signal(false);

  showTipoDropdown = signal(false);
  showPrioridadDropdown = signal(false);

  form = this.fb.group({
    fecha: [this.appt.fecha, [Validators.required, noWeekendValidator, noPastDateValidator]],
    hora: [this.appt.hora ?? ''],
    tipo: [this.appt.tipo, Validators.required],
    prioridad: [this.appt.prioridad ?? 'normal'],
    observaciones: [this.appt.observaciones ?? ''],
  });

  private _formValues = signal(this.form.getRawValue());

  constructor() {
    this.form.valueChanges.pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this._formValues.set(this.form.getRawValue()));
  }

  selectedTipo = computed(() =>
    this.tipoOptions.find(t => t.value === this._formValues().tipo)?.label ?? 'Seleccioná un tipo'
  );

  selectedPrioridad = computed(() =>
    this.prioridadOptions.find(p => p.value === this._formValues().prioridad)?.label ?? 'Normal'
  );

  fechaEsFinDeSemana = computed(() => {
    const v = this._formValues().fecha;
    if (!v) return false;
    const [y, m, d] = v.split('-').map(Number);
    return [0, 6].includes(new Date(y, m - 1, d).getDay());
  });

  selectTipo(value: string): void { this.form.patchValue({ tipo: value }); this.showTipoDropdown.set(false); }
  selectPrioridad(value: string): void { this.form.patchValue({ prioridad: value }); this.showPrioridadDropdown.set(false); }

  toggleTipo(): void { this.showTipoDropdown.update(v => !v); }
  togglePrioridad(): void { this.showPrioridadDropdown.update(v => !v); }
  closeTipoDelayed(): void { setTimeout(() => this.showTipoDropdown.set(false), 150); }
  closePrioridadDelayed(): void { setTimeout(() => this.showPrioridadDropdown.set(false), 150); }

  save(): void {
    if (this.form.invalid || this.isSaving()) return;
    this.isSaving.set(true);

    const val = this.form.getRawValue();
    const dto = {
      fecha: val.fecha!,
      tipo: val.tipo!,
      prioridad: val.prioridad ?? 'normal',
      ...(val.hora?.trim() ? { hora: val.hora.trim() } : { hora: undefined }),
      ...(val.observaciones?.trim() ? { observaciones: val.observaciones.trim() } : { observaciones: undefined }),
    };

    this.turnosSvc.update(this.appt.id, dto)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.notify.success('Turno actualizado correctamente');
          this.dialogRef.close(true);
        },
        error: (err) => {
          const msg: string = err?.error?.message || 'Error al actualizar el turno.';
          this.notify.error(Array.isArray(msg) ? msg.join(' ') : msg);
          this.isSaving.set(false);
        },
      });
  }

  close(): void { this.dialogRef.close(); }
}
