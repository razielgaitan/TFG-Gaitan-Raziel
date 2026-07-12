import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatDialogModule } from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { TurnosService } from '../../../services/turnos.service';
import { Appointment } from '../../../models/turnos.model';
import { SnackbarService } from '../../../../../core/services/snackbar.service';

@Component({
  selector: 'app-cancel-turno-dialog',
  standalone: true,
  imports: [CommonModule, MatDialogModule, MatProgressSpinnerModule],
  templateUrl: './cancel-turno-dialog.component.html',
  styleUrl: './cancel-turno-dialog.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CancelTurnoDialogComponent {
  readonly appt = inject<Appointment>(MAT_DIALOG_DATA);
  private dialogRef = inject(MatDialogRef<CancelTurnoDialogComponent>);
  private turnosSvc = inject(TurnosService);
  private notify = inject(SnackbarService);
  private destroyRef = inject(DestroyRef);

  cancelObs = signal('');
  isCancelling = signal(false);

  cancel(): void {
    if (this.isCancelling()) return;
    this.isCancelling.set(true);

    this.turnosSvc.cancel(this.appt.id, this.cancelObs())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.notify.success('Turno cancelado correctamente');
          this.dialogRef.close(true);
        },
        error: (err) => {
          const msg: string = err?.error?.message || 'Error al cancelar el turno.';
          this.notify.error(Array.isArray(msg) ? msg.join(' ') : msg);
          this.isCancelling.set(false);
        },
      });
  }

  close(): void { this.dialogRef.close(); }
}
