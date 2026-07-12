import { Component, inject, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Vehicle } from '../../../models/vehicle.model';
import { VehiclesService } from '../../../services/vehicles.service';

@Component({
  selector: 'app-confirm-delete-dialog',
  standalone: true,
  imports: [CommonModule, MatProgressSpinnerModule],
  templateUrl: './confirm-delete-dialog.component.html',
  styleUrl: './confirm-delete-dialog.component.scss',
})
export class ConfirmDeleteDialogComponent {
  private service = inject(VehiclesService);

  vehicle   = input.required<Vehicle>();
  confirmed = output<void>();
  cancelled = output<void>();

  isDeleting = signal(false);
  error      = signal<string | null>(null);

  cancel() {
    this.cancelled.emit();
  }

  execute() {
    this.isDeleting.set(true);
    this.error.set(null);
    this.service.delete(this.vehicle().id).subscribe({
      next: () => {
        this.isDeleting.set(false);
        this.confirmed.emit();
      },
      error: (err) => {
        this.isDeleting.set(false);
        const msg = err.error?.message || err.message || 'Error al eliminar el vehículo. Intenta de nuevo.';
        this.error.set(Array.isArray(msg) ? msg.join(' ') : msg);
      },
    });
  }
}
