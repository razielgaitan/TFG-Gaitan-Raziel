import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TooltipDirective } from '../../../../../common/directives/tooltip.directive';
import { MatDialogRef, MatDialogModule, MAT_DIALOG_DATA, MatDialog } from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Client, ClientVehicle } from '../../../models/client.model';
import { ClientsService } from '../../../services/clients.service';
import { VehiclesService } from '../../../../vehicles/services/vehicles.service';
import { EditVehicleDialogComponent } from '../../../../vehicles/components/dialogs/edit-vehicle-dialog/edit-vehicle-dialog.component';
import { VehicleDialogComponent } from '../../../../vehicles/components/dialogs/vehicle-dialog/vehicle-dialog.component';
import { Vehicle } from '../../../../vehicles/models/vehicle.model';

@Component({
  selector: 'app-client-detail-dialog',
  standalone: true,
  imports: [CommonModule, MatDialogModule, MatProgressSpinnerModule, TooltipDirective],
  templateUrl: './client-detail-dialog.component.html',
  styleUrl: './client-detail-dialog.component.scss',
})
export class ClientDetailDialogComponent implements OnInit {
  private dialogRef = inject(MatDialogRef<ClientDetailDialogComponent>);
  private dialog = inject(MatDialog);
  private clientsService = inject(ClientsService);
  private vehiclesService = inject(VehiclesService);

  client = inject<Client>(MAT_DIALOG_DATA);

  vehicles = signal<ClientVehicle[]>([]);
  isLoading = signal(true);

  showDeleteModal = signal(false);
  vehicleToDelete = signal<ClientVehicle | null>(null);
  isDeleting = signal(false);
  deleteError = signal<string | null>(null);

  ngOnInit() {
    this.loadVehicles();
  }

  loadVehicles() {
    this.isLoading.set(true);
    this.clientsService.getClientById(this.client.id).subscribe({
      next: (c) => {
        this.vehicles.set(c.vehiculos ?? []);
        this.isLoading.set(false);
      },
      error: () => this.isLoading.set(false),
    });
  }

  openNewVehicle() {
    this.dialog.open(VehicleDialogComponent, {
      width: '580px',
      maxWidth: '95vw',
      autoFocus: false,
      data: {
        preselectedClientId: this.client.id,
        preselectedClientName: this.client.nombre_completo,
      },
    }).afterClosed().subscribe((created) => {
      if (created) this.loadVehicles();
    });
  }

  openEditVehicle(vehicle: ClientVehicle) {
    this.dialog.open(EditVehicleDialogComponent, {
      width: '580px',
      maxWidth: '95vw',
      data: vehicle as unknown as Vehicle, // ClientVehicle tiene el mismo shape que Vehicle para campos de edición
      autoFocus: false,
      disableClose: true,
    }).afterClosed().subscribe((updated) => {
      if (updated) this.loadVehicles();
    });
  }

  confirmDelete(vehicle: ClientVehicle) {
    this.vehicleToDelete.set(vehicle);
    this.deleteError.set(null);
    this.showDeleteModal.set(true);
  }

  cancelDelete() {
    this.showDeleteModal.set(false);
    this.vehicleToDelete.set(null);
  }

  executeDelete() {
    const v = this.vehicleToDelete();
    if (!v) return;
    this.isDeleting.set(true);
    this.vehiclesService.delete(v.id).subscribe({
      next: () => {
        this.isDeleting.set(false);
        this.showDeleteModal.set(false);
        this.vehicleToDelete.set(null);
        this.loadVehicles();
      },
      error: (err) => {
        this.isDeleting.set(false);
        const msg = err.error?.message || 'Error al eliminar el vehículo.';
        this.deleteError.set(Array.isArray(msg) ? msg.join(' ') : msg);
      },
    });
  }

  close() {
    this.dialogRef.close();
  }
}
