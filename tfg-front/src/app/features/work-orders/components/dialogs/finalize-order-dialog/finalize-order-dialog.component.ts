import { Component, inject, Inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { KanbanWorkOrder } from '../../../models/work-order.model';
import { WorkOrdersService } from '../../../services/work-orders.service';
import { SnackbarService } from '../../../../../core/services/snackbar.service';

@Component({
  selector: 'app-finalize-order-dialog',
  standalone: true,
  imports: [CommonModule, MatDialogModule, MatProgressSpinnerModule],
  templateUrl: './finalize-order-dialog.component.html',
  styleUrl: './finalize-order-dialog.component.scss',
})
export class FinalizeOrderDialogComponent {
  private workOrdersService = inject(WorkOrdersService);
  private notify = inject(SnackbarService);

  isFinalizing = signal(false);
  exitMileageInput = signal<number | null>(null);

  constructor(
    public dialogRef: MatDialogRef<FinalizeOrderDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: KanbanWorkOrder
  ) {}

  cancel() {
    if (this.isFinalizing()) return;
    this.dialogRef.close(false);
  }

  execute() {
    this.isFinalizing.set(true);
    this.workOrdersService.finalizeOrder(this.data.id, this.exitMileageInput() ?? undefined).subscribe({
      next: () => {
        this.isFinalizing.set(false);
        this.dialogRef.close(true);
      },
      error: (err) => {
        this.isFinalizing.set(false);
        const msg = err.error?.message || 'Error al finalizar la orden';
        this.notify.error(msg);
      }
    });
  }
}
