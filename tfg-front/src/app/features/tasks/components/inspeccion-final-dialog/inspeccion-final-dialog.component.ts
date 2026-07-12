import { Component, inject, signal, computed, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatDialogRef, MatDialogModule, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { SnackbarService } from '../../../../core/services/snackbar.service';
import { WorkOrdersService } from '../../../work-orders/services/work-orders.service';
import { InspeccionFinalData, PuntoLocal } from '../../models/dialog-data.model';

export type { InspeccionFinalData };

@Component({
  selector: 'app-inspeccion-final-dialog',
  standalone: true,
  imports: [CommonModule, FormsModule, MatDialogModule],
  templateUrl: './inspeccion-final-dialog.component.html',
  styleUrl: './inspeccion-final-dialog.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InspeccionFinalDialogComponent {
  private dialogRef  = inject(MatDialogRef<InspeccionFinalDialogComponent>);
  private service    = inject(WorkOrdersService);
  private notify     = inject(SnackbarService);

  readonly data = inject<InspeccionFinalData>(MAT_DIALOG_DATA);

  private _loading     = signal(true);
  private _completing  = signal(false);
  private _puntos      = signal<PuntoLocal[]>([]);
  private _savingSet   = signal<Set<string>>(new Set());

  readonly loading    = this._loading.asReadonly();
  readonly completing = this._completing.asReadonly();
  readonly puntos     = this._puntos.asReadonly();

  readonly resueltos = computed(() =>
    this._puntos().filter(p => p.resultado !== 'PENDIENTE').length
  );

  readonly total = computed(() => this._puntos().length);

  readonly todoResuelto = computed(() =>
    this._puntos().length > 0 &&
    this._puntos().every(p => p.resultado !== 'PENDIENTE')
  );

  isSaving(configId: string): boolean {
    return this._savingSet().has(configId);
  }

  constructor() {
    this.service.getInspection(this.data.ordenId).subscribe({
      next: (inspeccion) => {
        this._puntos.set(
          [...inspeccion.puntos]
            .sort((a, b) => a.orden - b.orden)
            .map(p => ({ ...p, notaLocal: p.nota ?? '' }))
        );
        this._loading.set(false);
      },
      error: () => {
        this._loading.set(false);
      },
    });
  }

  setResultado(punto: PuntoLocal, resultado: 'APROBADO' | 'RECHAZADO' | 'NO_APLICA'): void {
    this._puntos.update(arr =>
      arr.map(p => p.config_id === punto.config_id
        ? { ...p, resultado, notaLocal: resultado !== 'RECHAZADO' ? '' : p.notaLocal }
        : p
      )
    );
    this.savePoint(punto.config_id, resultado, resultado !== 'RECHAZADO' ? undefined : punto.notaLocal);
  }

  guardarNota(punto: PuntoLocal, nota: string): void {
    if (punto.resultado !== 'RECHAZADO') return;
    this._puntos.update(arr =>
      arr.map(p => p.config_id === punto.config_id ? { ...p, notaLocal: nota } : p)
    );
    this.savePoint(punto.config_id, 'RECHAZADO', nota || undefined);
  }

  private savePoint(configId: string, resultado: string, nota?: string): void {
    this._savingSet.update(s => new Set(s).add(configId));
    this.service.resolveInspectionPoint(this.data.ordenId, configId, { resultado, nota }).subscribe({
      next: () => {
        this._savingSet.update(s => { const next = new Set(s); next.delete(configId); return next; });
      },
      error: () => {
        this._savingSet.update(s => { const next = new Set(s); next.delete(configId); return next; });
        this.notify.error('No se pudo guardar el resultado', 3000);
      },
    });
  }

  completar(): void {
    if (!this.todoResuelto() || this._completing()) return;
    this._completing.set(true);
    this.service.changeStage(this.data.ordenId, this.data.etapaDestino.id, {}).subscribe({
      next: (orden) => {
        this._completing.set(false);
        this.notify.success('Inspección completada correctamente');
        this.dialogRef.close(orden);
      },
      error: (err) => {
        this._completing.set(false);
        const msg = err?.error?.message ?? 'No se pudo completar la inspección';
        this.notify.error(msg);
      },
    });
  }

  close(): void { this.dialogRef.close(null); }
}
