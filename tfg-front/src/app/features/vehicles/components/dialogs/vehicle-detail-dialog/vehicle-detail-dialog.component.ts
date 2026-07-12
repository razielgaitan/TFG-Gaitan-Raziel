import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatDialogRef, MatDialogModule, MAT_DIALOG_DATA, MatDialog } from '@angular/material/dialog';
import { Vehicle } from '../../../models/vehicle.model';
import { EditVehicleDialogComponent } from '../edit-vehicle-dialog/edit-vehicle-dialog.component';

@Component({
  selector: 'app-vehicle-detail-dialog',
  standalone: true,
  imports: [CommonModule, MatDialogModule],
  templateUrl: './vehicle-detail-dialog.component.html',
  styleUrl: './vehicle-detail-dialog.component.scss',
})
export class VehicleDetailDialogComponent {
  private dialogRef = inject(MatDialogRef<VehicleDetailDialogComponent>);
  private dialog = inject(MatDialog);

  readonly vehicle = inject<Vehicle>(MAT_DIALOG_DATA);

  get createdAtFormatted(): string {
    if (!this.vehicle.fecha_creacion) return '—';
    return new Date(this.vehicle.fecha_creacion).toLocaleDateString('es-AR', {
      day: '2-digit', month: 'long', year: 'numeric',
    });
  }

  openEdit(): void {
    this.dialogRef.close();
    this.dialog.open(EditVehicleDialogComponent, {
      width: '580px', maxWidth: '95vw', disableClose: true, autoFocus: false,
      data: this.vehicle,
    }).afterClosed().subscribe(updated => {
      if (updated) this.dialogRef.close(true);
    });
  }

  close(): void { this.dialogRef.close(); }
}
