import { Component, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialogRef, MatDialogModule, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Client } from '../../../models/client.model';
import { ClientsService } from '../../../services/clients.service';

@Component({
  selector: 'app-client-dialog',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule, MatDialogModule,
    MatButtonModule, MatInputModule, MatFormFieldModule, MatIconModule, MatProgressSpinnerModule
  ],
  templateUrl: './client-dialog.component.html',
  styleUrl: './client-dialog.component.scss',
})
export class ClientDialogComponent {
  private fb = inject(FormBuilder);
  private service = inject(ClientsService);
  private dialogRef = inject(MatDialogRef<ClientDialogComponent>);
  public data = inject<Client>(MAT_DIALOG_DATA, { optional: true });

  isEditMode = signal(!!this.data);
  isSaving = signal(false);

  dialogTitle = computed(() => this.isEditMode() ? 'Editar Cliente' : 'Nuevo Cliente');
  submitLabel = computed(() => this.isEditMode() ? 'Guardar Cambios' : 'Crear Cliente');

  form = this.fb.group({
    fullName: [this.data?.nombre_completo ?? '', [Validators.required]],
    phone: [this.data?.telefono ?? '', [Validators.required]],
    phoneAux: [this.data?.telefono_auxiliar ?? ''],
    email: [this.data?.correo ?? '', [Validators.email]],
    address: [this.data?.domicilio ?? ''],
    locality: [this.data?.localidad ?? ''],
  });

  save() {
    if (this.form.invalid) return;
    this.isSaving.set(true);

    const val = this.form.getRawValue();
    const rawPhone = val.phone || '';
    const formattedPhone = rawPhone.startsWith('54') ? rawPhone : `54${rawPhone}`;

    const rawPhoneAux = val.phoneAux?.trim() || '';
    const formattedPhoneAux = rawPhoneAux
      ? (rawPhoneAux.startsWith('54') ? rawPhoneAux : `54${rawPhoneAux}`)
      : '';

    const payload = {
      nombre_completo: val.fullName!,
      telefono: formattedPhone,
      telefono_auxiliar: this.isEditMode() ? formattedPhoneAux : (formattedPhoneAux || undefined),
      correo: val.email || undefined,
      domicilio: val.address || undefined,
      localidad: val.locality || undefined,
    };

    const request$ = this.isEditMode()
      ? this.service.updateClient(this.data!.id, payload)
      : this.service.createClient(payload);

    request$.subscribe({
      next: (client) => this.dialogRef.close(client),
      error: () => {
        alert('Error al guardar el cliente.');
        this.isSaving.set(false);
      }
    });
  }

  close() {
    this.dialogRef.close();
  }
}