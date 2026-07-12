import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatDialogRef, MatDialogModule, MAT_DIALOG_DATA, MatDialog } from '@angular/material/dialog';
import { Employee } from '../../../models/team.model';
import { UserRole, ROLE_LABELS } from '../../../../../core/constants';
import { AuthService } from '../../../../../core/services/auth.service';
import { CreateEmployeeDialogComponent } from '../create-employee-dialog/create-employee-dialog.component';

const ROLE_BADGE: Record<string, { bg: string; color: string }> = {
  [UserRole.OPERARIO]: { bg: '#f0fdf4', color: '#16a34a' },
  [UserRole.ADMINISTRADOR]: { bg: '#f5f3ff', color: '#7c3aed' },
  [UserRole.ENCARGADO_AREA]: { bg: '#fffbeb', color: '#d97706' },
  [UserRole.DUENO]: { bg: '#fff1f2', color: '#e11d48' },
  [UserRole.JEFE_TALLER]: { bg: '#eff6ff', color: '#2563eb' },
};

@Component({
  selector: 'app-employee-detail-dialog',
  standalone: true,
  imports: [CommonModule, MatDialogModule],
  templateUrl: './employee-detail-dialog.component.html',
  styleUrl: './employee-detail-dialog.component.scss',
})
export class EmployeeDetailDialogComponent {
  private dialogRef = inject(MatDialogRef<EmployeeDetailDialogComponent>);
  private dialog = inject(MatDialog);
  private auth = inject(AuthService);

  readonly employee = inject<Employee>(MAT_DIALOG_DATA);
  readonly roleLabels: Record<string, string> = ROLE_LABELS;
  readonly roleBadge = ROLE_BADGE;

  get canEdit(): boolean {
    return !(this.auth.getRole() === UserRole.ADMINISTRADOR && this.employee.rol === UserRole.DUENO);
  }

  get createdAtFormatted(): string {
    if (!this.employee.fecha_creacion) return '—';
    const d = new Date(this.employee.fecha_creacion);
    return d.toLocaleDateString('es-AR', { day: '2-digit', month: 'long', year: 'numeric' });
  }

  openEdit(): void {
    this.dialogRef.close();
    this.dialog.open(CreateEmployeeDialogComponent, {
      width: '580px', maxWidth: '95vw', disableClose: true, autoFocus: false,
      data: this.employee,
    }).afterClosed().subscribe(updated => {
      if (updated) this.dialogRef.close(true);
    });
  }

  close(): void { this.dialogRef.close(); }
}
