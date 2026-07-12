import { Component, inject, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { SnackbarService } from '../../../../../core/services/snackbar.service';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError } from 'rxjs/operators';
import { of } from 'rxjs';
import { SettingsService } from '../../../services/settings.service';
import { Stage } from '../../../models/settings.model';
import { TeamService } from '../../../../../features/team/services/team.service';

export interface StageDialogData {
  stage?: Stage | null;
  defaultOrder?: number;
}

@Component({
  selector: 'app-stage-dialog',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatProgressSpinnerModule],
  templateUrl: './stage-dialog.component.html',
  styleUrl: './stage-dialog.component.scss',
})
export class StageDialogComponent implements OnInit {
  private fb = inject(FormBuilder);
  public dialogRef = inject(MatDialogRef<StageDialogComponent>);
  private settingsService = inject(SettingsService);
  private teamService = inject(TeamService);
  private notify = inject(SnackbarService);
  data = inject<StageDialogData>(MAT_DIALOG_DATA, { optional: true });

  readonly employees = toSignal(
    this.teamService.getStageManagers().pipe(catchError(() => of([]))),
    { initialValue: [] }
  );

  readonly presetColors = [
    '#6366f1', '#3b82f6', '#14b8a6', '#22c55e',
    '#f59e0b', '#ef4444', '#ec4899', '#8b5cf6',
    '#64748b', '#0ea5e9', '#f97316', '#84cc16',
  ];

  isSubmitting = signal(false);
  isEditMode = signal(false);
  showEncargadoDropdown = signal(false);
  _selectedEncargadoId = signal<string | null>(null);

  selectedEmployee = computed(() => {
    const id = this._selectedEncargadoId();
    return id ? (this.employees().find((e: any) => e.id === id) ?? null) : null;
  });

  stageForm: FormGroup = this.fb.group({
    nombre: ['', [Validators.required, Validators.minLength(2)]],
    color: ['#6366f1', Validators.required],
    orden: [0],
    encargadoId: [null],
    esPredeterminada: [false],
    esBloqueante: [false],
    notificaCliente: [false],
  });

  ngOnInit() {
    const stage = this.data?.stage;
    if (stage) {
      this.isEditMode.set(true);
      this._selectedEncargadoId.set(stage.encargado_id ?? null);
      this.stageForm.patchValue({
        nombre: stage.nombre,
        color: stage.color,
        orden: stage.orden,
        encargadoId: stage.encargado_id ?? null,
        esPredeterminada: stage.es_predeterminada,
        esBloqueante: stage.es_bloqueante ?? false,
        notificaCliente: stage.notifica_cliente ?? false,
      });
    } else {
      this.stageForm.patchValue({ orden: this.data?.defaultOrder ?? 0 });
    }
  }

  selectColor(color: string) {
    this.stageForm.get('color')?.setValue(color);
  }

  toggleEncargadoDropdown() {
    this.showEncargadoDropdown.update(v => !v);
  }

  closeEncargadoDelayed() {
    setTimeout(() => this.showEncargadoDropdown.set(false), 150);
  }

  selectEncargado(id: string | null) {
    this._selectedEncargadoId.set(id);
    this.stageForm.get('encargadoId')?.setValue(id);
    this.showEncargadoDropdown.set(false);
  }

  onSubmit() {
    if (this.stageForm.invalid) return;
    this.isSubmitting.set(true);

    const { nombre, color, orden, encargadoId, esPredeterminada, esBloqueante, notificaCliente } = this.stageForm.getRawValue();

    if (this.isEditMode() && this.data?.stage) {
      this.settingsService.updateStage(this.data.stage.id, { nombre, color, orden, encargadoId, esPredeterminada, esBloqueante, notificaCliente }).subscribe({
        next: () => {
          this.notify.success('Etapa actualizada exitosamente');
          this.dialogRef.close(true);
        },
        error: (err) => {
          this.notify.error(err.error?.message || 'Error al actualizar la etapa');
          this.isSubmitting.set(false);
        },
      });
    } else {
      this.settingsService.createStage({ nombre, color, orden, encargadoId, esBloqueante, notificaCliente }).subscribe({
        next: () => {
          this.notify.success('Etapa creada exitosamente');
          this.dialogRef.close(true);
        },
        error: (err) => {
          this.notify.error(err.error?.message || 'Error al crear la etapa');
          this.isSubmitting.set(false);
        },
      });
    }
  }
}
