import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatDialogRef, MatDialogModule, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Employee } from '../../../models/team.model';
import { TeamService } from '../../../services/team.service';
import { SnackbarService } from '../../../../../core/services/snackbar.service';

@Component({
  selector: 'app-delete-employee-dialog',
  standalone: true,
  imports: [CommonModule, MatDialogModule, MatProgressSpinnerModule],
  templateUrl: './delete-employee-dialog.component.html',
  styleUrl: './delete-employee-dialog.component.scss',
})
export class DeleteEmployeeDialogComponent {
  private dialogRef  = inject(MatDialogRef<DeleteEmployeeDialogComponent>);
  private teamService = inject(TeamService);
  private notify     = inject(SnackbarService);

  readonly employee = inject<Employee>(MAT_DIALOG_DATA);

  isDeleting  = signal(false);
  deleteError = signal('');

  close() { this.dialogRef.close(); }

  executeDelete() {
    if (this.isDeleting()) return;
    this.isDeleting.set(true);
    this.deleteError.set('');
    this.teamService.deleteEmployee(this.employee.id).subscribe({
      next: () => {
        this.notify.success('Empleado eliminado');
        this.dialogRef.close(true);
      },
      error: (err) => {
        const msg = err.error?.message || 'Error al eliminar el empleado.';
        this.deleteError.set(Array.isArray(msg) ? msg.join(' ') : msg);
        this.isDeleting.set(false);
      },
    });
  }
}
