import { Component, inject, signal } from '@angular/core';
import { LowerCasePipe } from '@angular/common';
import { MatDialogRef, MatDialogModule, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Client } from '../../../models/client.model';
import { ClientsService } from '../../../services/clients.service';

@Component({
  selector: 'app-client-delete-dialog',
  standalone: true,
  imports: [MatDialogModule, MatProgressSpinnerModule, LowerCasePipe],
  templateUrl: './client-delete-dialog.component.html',
  styleUrl: './client-delete-dialog.component.scss',
})
export class ClientDeleteDialogComponent {
  private service   = inject(ClientsService);
  private dialogRef = inject(MatDialogRef<ClientDeleteDialogComponent>);
  readonly client   = inject<Client>(MAT_DIALOG_DATA);

  isDeleting            = signal(false);
  deleteError           = signal<string | null>(null);
  deleteBlockedByOrders = signal(false);

  cancel() {
    this.dialogRef.close(false);
  }

  executeDelete() {
    this.isDeleting.set(true);
    this.service.deleteClient(this.client.id).subscribe({
      next: () => this.dialogRef.close(true),
      error: (err) => {
        this.isDeleting.set(false);
        const msg: string = Array.isArray(err.error?.message)
          ? err.error.message.join(' ')
          : (err.error?.message || err.message || '');
        if (err.status === 409 || /orden|activ|pendiente|reparaci/i.test(msg)) {
          this.deleteBlockedByOrders.set(true);
        } else {
          this.deleteError.set(msg || 'Error al eliminar el cliente. Intenta de nuevo.');
        }
      },
    });
  }
}
