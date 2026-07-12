import { Component, inject, signal, ChangeDetectionStrategy, ElementRef, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatDialogRef, MatDialogModule, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { SnackbarService } from '../../../../core/services/snackbar.service';
import { WorkOrdersService } from '../../../work-orders/services/work-orders.service';
import { WorkOrderStage } from '../../../work-orders/models/work-order.model';
import { AvanzarEtapaData } from '../../models/dialog-data.model';

export type { AvanzarEtapaData };

@Component({
  selector: 'app-avanzar-etapa-dialog',
  standalone: true,
  imports: [CommonModule, FormsModule, MatDialogModule],
  templateUrl: './avanzar-etapa-dialog.component.html',
  styleUrl: './avanzar-etapa-dialog.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvanzarEtapaDialogComponent {
  @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;

  private dialogRef = inject(MatDialogRef<AvanzarEtapaDialogComponent>);
  private service   = inject(WorkOrdersService);
  private notify    = inject(SnackbarService);

  readonly data = inject<AvanzarEtapaData>(MAT_DIALOG_DATA);

  private _loading      = signal(false);
  private _fotoPreview  = signal<string | null>(null);
  private _dropdownOpen = signal(false);

  readonly loading      = this._loading.asReadonly();
  readonly fotoPreview  = this._fotoPreview.asReadonly();
  readonly dropdownOpen = this._dropdownOpen.asReadonly();

  targetStageId = this.data.preselectedStageId ?? '';
  nota = '';
  foto: File | null = null;

  get etapaPreseleccionada(): boolean {
    return !!this.data.preselectedStageId;
  }

  get etapaSeleccionada(): WorkOrderStage | null {
    return this.data.etapas.find(e => e.id === this.targetStageId) ?? null;
  }

  get etapasDisponibles(): WorkOrderStage[] {
    return this.data.etapas.filter(e => e.id !== this.data.etapaActualId);
  }

  toggleDropdown(): void {
    this._dropdownOpen.update(v => !v);
  }

  seleccionarEtapa(etapa: WorkOrderStage, event: MouseEvent): void {
    event.stopPropagation();
    this.targetStageId = etapa.id;
    this._dropdownOpen.set(false);
  }

  abrirSelector(): void {
    this.fileInput.nativeElement.click();
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.foto = file;
    const reader = new FileReader();
    reader.onload = e => this._fotoPreview.set(e.target?.result as string);
    reader.readAsDataURL(file);
    input.value = '';
  }

  quitarFoto(): void {
    this.foto = null;
    this._fotoPreview.set(null);
  }

  enviar(): void {
    if (!this.targetStageId) return;

    if (this.data.lastStageId && this.targetStageId === this.data.lastStageId) {
      const etapaDestino = this.data.etapas.find(e => e.id === this.targetStageId)!;
      this.dialogRef.close({ goToInspection: true, stageId: this.targetStageId, etapaDestino });
      return;
    }

    this._loading.set(true);
    this.service.changeStage(this.data.ordenId, this.targetStageId, {
      note: this.nota.trim() || undefined,
      file: this.foto ?? undefined,
    }).subscribe({
      next: (orden) => {
        this._loading.set(false);
        this.notify.success('Etapa avanzada correctamente');
        this.dialogRef.close(orden);
      },
      error: (err) => {
        this._loading.set(false);
        const msg = err?.error?.message ?? 'No se pudo avanzar la etapa';
        this.notify.error(msg);
      },
    });
  }

  close(): void { this.dialogRef.close(null); }
}
