import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { SnackbarService } from '../../../../../core/services/snackbar.service';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { SettingsService } from '../../../services/settings.service';
import { InspectionPoint } from '../../../models/settings.model';

@Component({
  selector: 'app-inspection-point-dialog',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatProgressSpinnerModule],
  templateUrl: './inspection-point-dialog.component.html',
  styleUrl: './inspection-point-dialog.component.scss',
})
export class InspectionPointDialogComponent implements OnInit {
  private fb = inject(FormBuilder);
  public dialogRef = inject(MatDialogRef<InspectionPointDialogComponent>);
  private settingsService = inject(SettingsService);
  private notify = inject(SnackbarService);
  data = inject<InspectionPoint>(MAT_DIALOG_DATA, { optional: true });

  isSaving = signal(false);
  isEdit = false;

  form = this.fb.group({
    descripcion: ['', [Validators.required, Validators.maxLength(300)]],
    orden: [null as number | null],
    activo: [true],
  });

  ngOnInit() {
    if (this.data) {
      this.isEdit = true;
      this.form.patchValue({
        descripcion: this.data.descripcion,
        orden: this.data.orden ?? null,
        activo: this.data.activo,
      });
    }
  }

  save() {
    if (this.form.invalid || this.isSaving()) return;
    this.isSaving.set(true);

    const { descripcion, orden, activo } = this.form.getRawValue();

    if (this.isEdit) {
      this.settingsService.updateInspectionPoint(this.data!.id, {
        descripcion: descripcion!,
        orden: orden ?? undefined,
        activo: activo ?? undefined,
      }).subscribe({
        next: () => {
          this.notify.success('Punto actualizado');
          this.dialogRef.close(true);
        },
        error: () => {
          this.notify.error('Error al actualizar el punto');
          this.isSaving.set(false);
        },
      });
    } else {
      this.settingsService.createInspectionPoint({
        descripcion: descripcion!,
        orden: orden ?? undefined,
      }).subscribe({
        next: () => {
          this.notify.success('Punto de inspección creado');
          this.dialogRef.close(true);
        },
        error: () => {
          this.notify.error('Error al crear el punto');
          this.isSaving.set(false);
        },
      });
    }
  }
}
