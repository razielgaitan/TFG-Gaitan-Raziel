import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { SnackbarService } from '../../../../../core/services/snackbar.service';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { SettingsService } from '../../../services/settings.service';
import { Location } from '../../../models/settings.model';

@Component({
  selector: 'app-location-dialog',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatProgressSpinnerModule],
  templateUrl: './location-dialog.component.html',
  styleUrl: './location-dialog.component.scss',
})
export class LocationDialogComponent implements OnInit {
  private fb = inject(FormBuilder);
  public dialogRef = inject(MatDialogRef<LocationDialogComponent>);
  private settingsService = inject(SettingsService);
  private notify = inject(SnackbarService);
  data = inject<Location>(MAT_DIALOG_DATA, { optional: true });

  isSaving = signal(false);
  isEdit = false;

  form = this.fb.group({
    nombre:     ['', [Validators.required, Validators.maxLength(100)]],
    direccion:  ['', [Validators.maxLength(200)]],
    descripcion:['', [Validators.maxLength(300)]],
  });

  ngOnInit() {
    if (this.data) {
      this.isEdit = true;
      this.form.patchValue({
        nombre:      this.data.nombre,
        direccion:   this.data.direccion   ?? '',
        descripcion: this.data.descripcion ?? '',
      });
    }
  }

  save() {
    if (this.form.invalid || this.isSaving()) return;
    this.isSaving.set(true);

    const { nombre, direccion, descripcion } = this.form.getRawValue();

    if (this.isEdit) {
      this.settingsService.updateLocation(this.data!.id, {
        nombre:      nombre!,
        direccion:   direccion   || undefined,
        descripcion: descripcion || undefined,
      }).subscribe({
        next: () => {
          this.notify.success('Ubicación actualizada');
          this.dialogRef.close(true);
        },
        error: () => {
          this.notify.error('Error al actualizar la ubicación');
          this.isSaving.set(false);
        },
      });
    } else {
      this.settingsService.createLocation({
        nombre:      nombre!,
        direccion:   direccion   || undefined,
        descripcion: descripcion || undefined,
      }).subscribe({
        next: () => {
          this.notify.success('Ubicación creada');
          this.dialogRef.close(true);
        },
        error: () => {
          this.notify.error('Error al crear la ubicación');
          this.isSaving.set(false);
        },
      });
    }
  }
}
