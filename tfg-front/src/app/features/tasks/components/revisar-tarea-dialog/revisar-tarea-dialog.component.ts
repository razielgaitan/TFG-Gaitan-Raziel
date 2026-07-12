import { Component, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatDialogRef, MatDialogModule, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { SnackbarService } from '../../../../core/services/snackbar.service';
import { TareaOrden } from '../../models/tarea-orden.model';
import { WorkOrdersService } from '../../../work-orders/services/work-orders.service';
import { RevisarTareaData } from '../../models/dialog-data.model';

export type { RevisarTareaData };

@Component({
  selector: 'app-revisar-tarea-dialog',
  standalone: true,
  imports: [CommonModule, FormsModule, MatDialogModule],
  templateUrl: './revisar-tarea-dialog.component.html',
  styleUrl: './revisar-tarea-dialog.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RevisarTareaDialogComponent {
  private dialogRef = inject(MatDialogRef<RevisarTareaDialogComponent>);
  private service   = inject(WorkOrdersService);
  private notify    = inject(SnackbarService);

  readonly data = inject<RevisarTareaData>(MAT_DIALOG_DATA);

  private _loading      = signal(false);
  private _rechazando   = signal(false);
  private _fotoActiva   = signal<string | null>(null);

  readonly loading    = this._loading.asReadonly();
  readonly rechazando = this._rechazando.asReadonly();
  readonly fotoActiva = this._fotoActiva.asReadonly();

  motivoRechazo = '';

  get colorTipo(): string {
    return this.data.tarea.tipo_tarea?.color ?? '#64748b';
  }

  get iniciales(): string {
    const abrev = this.data.tarea.tipo_tarea?.abreviatura;
    if (abrev) return abrev.slice(0, 2).toUpperCase();
    return (this.data.tarea.tipo_tarea?.nombre ?? '?').slice(0, 2).toUpperCase();
  }

  get fotos(): string[] {
    return this.data.tarea.urls_evidencia ?? [];
  }

  get tiempoEjecucion(): string | null {
    const seg = this.data.tarea.tiempo_ejecucion;
    if (seg == null || seg <= 0) return null;
    const horas = Math.floor(seg / 3600);
    const minutos = Math.floor((seg % 3600) / 60);
    if (horas === 0) return `${minutos} minuto${minutos !== 1 ? 's' : ''}`;
    if (minutos === 0) return `${horas} hr${horas !== 1 ? 's' : ''}`;
    return `${horas} hr${horas !== 1 ? 's' : ''} y ${minutos} minuto${minutos !== 1 ? 's' : ''}`;
  }

  activarRechazo(): void {
    this._rechazando.set(true);
  }

  cancelarRechazo(): void {
    this._rechazando.set(false);
    this.motivoRechazo = '';
  }

  verFoto(url: string): void {
    this._fotoActiva.set(url);
  }

  cerrarFoto(): void {
    this._fotoActiva.set(null);
  }

  aprobar(): void {
    this._loading.set(true);
    this.service.cambiarEstadoTarea(this.data.tarea.id, 'completada').subscribe({
      next: () => {
        this._loading.set(false);
        this.notify.success('Tarea aprobada');
        this.dialogRef.close('completada');
      },
      error: () => {
        this._loading.set(false);
        this.notify.error('No se pudo aprobar la tarea');
      },
    });
  }

  rechazar(): void {
    if (!this.motivoRechazo.trim()) return;
    this._loading.set(true);
    this.service.cambiarEstadoTarea(this.data.tarea.id, 'rechazada', { motivo_rechazo: this.motivoRechazo.trim() }).subscribe({
      next: () => {
        this._loading.set(false);
        this.notify.error('Tarea rechazada', 3000);
        this.dialogRef.close('rechazada');
      },
      error: () => {
        this._loading.set(false);
        this.notify.error('No se pudo rechazar la tarea');
      },
    });
  }

  close(): void { this.dialogRef.close(null); }
}
