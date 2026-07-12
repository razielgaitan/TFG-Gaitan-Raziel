import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { Appointment } from '../../../models/turnos.model';

@Component({
  selector: 'app-turno-detail-dialog',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './turno-detail-dialog.component.html',
  styleUrl: './turno-detail-dialog.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TurnoDetailDialogComponent {
  readonly appt = inject<Appointment>(MAT_DIALOG_DATA);
  private dialogRef = inject(MatDialogRef<TurnoDetailDialogComponent>);

  get fechaFormatted(): string {
    const [y, m, d] = this.appt.fecha.split('-').map(Number);
    const date = new Date(y, m - 1, d).toLocaleDateString('es-AR', {
      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
    });
    return date.charAt(0).toUpperCase() + date.slice(1);
  }

  get estadoChip(): { bg: string; color: string; label: string } {
    if (this.appt.estado === 'cancelado') return { bg: '#fee2e2', color: '#b91c1c', label: 'Cancelado' };
    return { bg: '#dcfce7', color: '#15803d', label: 'Confirmado' };
  }

  get prioridadLabel(): string {
    const map: Record<string, string> = { normal: 'Normal', alta: 'Alta', baja: 'Baja' };
    return map[this.appt.prioridad] ?? this.appt.prioridad;
  }

  get tipoLabel(): string {
    const map: Record<string, string> = { chapa: 'Chapa', microbollo: 'Microbollo' };
    return map[this.appt.tipo] ?? this.appt.tipo;
  }

  close(): void { this.dialogRef.close(); }
}
