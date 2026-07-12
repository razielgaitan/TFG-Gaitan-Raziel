import { Component, inject, signal, ChangeDetectionStrategy, ElementRef, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatDialogRef, MatDialogModule, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { SnackbarService } from '../../../../core/services/snackbar.service';
import { of } from 'rxjs';
import { concatMap, toArray } from 'rxjs/operators';
import { from } from 'rxjs';
import { TareaOrden } from '../../models/tarea-orden.model';
import { WorkOrdersService } from '../../../work-orders/services/work-orders.service';
import { FinalizarTareaData } from '../../models/dialog-data.model';

export type { FinalizarTareaData };

@Component({
  selector: 'app-finalizar-tarea-dialog',
  standalone: true,
  imports: [CommonModule, FormsModule, MatDialogModule],
  templateUrl: './finalizar-tarea-dialog.component.html',
  styleUrl: './finalizar-tarea-dialog.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FinalizarTareaDialogComponent {
  @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;

  private dialogRef = inject(MatDialogRef<FinalizarTareaDialogComponent>);
  private service   = inject(WorkOrdersService);
  private notify    = inject(SnackbarService);

  readonly data = inject<FinalizarTareaData>(MAT_DIALOG_DATA);

  private _fotos    = signal<File[]>([]);
  private _previews = signal<string[]>([]);
  private _loading  = signal(false);

  readonly fotos    = this._fotos.asReadonly();
  readonly previews = this._previews.asReadonly();
  readonly loading  = this._loading.asReadonly();

  comentario = '';

  get iniciales(): string {
    const abrev = this.data.tarea.tipo_tarea?.abreviatura;
    if (abrev) return abrev.slice(0, 2).toUpperCase();
    const nombre = this.data.tarea.tipo_tarea?.nombre ?? '?';
    return nombre.slice(0, 2).toUpperCase();
  }

  get colorTipo(): string {
    return this.data.tarea.tipo_tarea?.color ?? '#64748b';
  }

  abrirSelector(): void {
    this.fileInput.nativeElement.click();
  }

  onFilesSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files) return;
    const nuevos = Array.from(input.files);
    this._fotos.update(f => [...f, ...nuevos]);
    nuevos.forEach(file => {
      const reader = new FileReader();
      reader.onload = e => this._previews.update(p => [...p, e.target?.result as string]);
      reader.readAsDataURL(file);
    });
    input.value = '';
  }

  eliminarFoto(index: number): void {
    this._fotos.update(f => f.filter((_, i) => i !== index));
    this._previews.update(p => p.filter((_, i) => i !== index));
  }

  enviar(): void {
    if (this._fotos().length === 0) return;
    this._loading.set(true);

    const uploads$ = this._fotos().length > 0
      ? from(this._fotos()).pipe(
          concatMap(foto => this.service.uploadPhoto(this.data.ordenId, foto, this.data.tarea.id)),
          toArray()
        )
      : of([]);

    uploads$.pipe(
      concatMap(() => this.service.cambiarEstadoTarea(
        this.data.tarea.id,
        'en_revision',
        { comentario: this.comentario.trim() || undefined }
      ))
    ).subscribe({
      next: () => {
        this._loading.set(false);
        this.notify.success('Tarea enviada a revisión');
        this.dialogRef.close(true);
      },
      error: () => {
        this._loading.set(false);
        this.notify.error('No se pudo enviar la tarea a revisión');
      },
    });
  }

  close(): void { this.dialogRef.close(false); }
}
