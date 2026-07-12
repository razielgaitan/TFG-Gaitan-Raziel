import { Component, inject, Inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { WorkOrderTimelineEvent } from '../../../models/work-order.model';
import { WorkOrdersService } from '../../../services/work-orders.service';
import { ImagePreviewDialogComponent } from '../image-preview-dialog/image-preview-dialog.component';

@Component({
  selector: 'app-order-history-dialog',
  standalone: true,
  imports: [
    CommonModule,
    MatDialogModule,
    MatIconModule,
    MatButtonModule,
    MatProgressSpinnerModule
  ],
  templateUrl: './order-history-dialog.component.html',
  styles: [`
    .custom-scroll::-webkit-scrollbar { width: 6px; }
    .custom-scroll::-webkit-scrollbar-track { background: transparent; }
    .custom-scroll::-webkit-scrollbar-thumb { background-color: #e5e7eb; border-radius: 20px; }
    .custom-scroll::-webkit-scrollbar-thumb:hover { background-color: #d1d5db; }
  `]
})
export class OrderHistoryDialogComponent implements OnInit {
  events = signal<WorkOrderTimelineEvent[]>([]);
  isLoading = signal(true);
  private dialog = inject(MatDialog);

  constructor(
    private service: WorkOrdersService,
    public dialogRef: MatDialogRef<OrderHistoryDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { orderId: string, plate: string, model: string }
  ) { }

  ngOnInit() {
    this.service.getTimeline(this.data.orderId).subscribe({
      next: (data) => {
        this.events.set([...data].reverse());
        this.isLoading.set(false);
      },
      error: () => this.isLoading.set(false)
    });
  }

  getIconConfig(tipo: string): { icon: string; colorClass: string } {
    switch (tipo) {
      case 'ORDEN_CREADA': return { icon: 'add_circle_outline', colorClass: 'bg-green-100 text-green-700 border-green-200' };
      case 'ETAPA_CAMBIADA': return { icon: 'low_priority', colorClass: 'bg-blue-100 text-blue-700 border-blue-200' };
      case 'ORDEN_BLOQUEADA': return { icon: 'lock_outline', colorClass: 'bg-yellow-100 text-yellow-700 border-yellow-200' };
      case 'TAREA_ENVIADA_A_REVISION': return { icon: 'visibility', colorClass: 'bg-purple-100 text-purple-700 border-purple-200' };
      case 'ORDEN_EN_REVISION_FINAL': return { icon: 'fact_check', colorClass: 'bg-purple-100 text-purple-700 border-purple-200' };
      case 'TAREA_RECHAZADA': return { icon: 'cancel', colorClass: 'bg-red-100 text-red-700 border-red-200' };
      case 'ORDEN_FINALIZADA': return { icon: 'check_circle_outline', colorClass: 'bg-green-100 text-green-700 border-green-200' };
      case 'NOTE_ADDED': return { icon: 'chat_bubble_outline', colorClass: 'bg-amber-100 text-amber-700 border-amber-200' };
      case 'PHOTO_UPLOADED': return { icon: 'add_a_photo', colorClass: 'bg-purple-100 text-purple-700 border-purple-200' };
      case 'CLIENT_NOTIFIED': return { icon: 'mark_chat_read', colorClass: 'bg-teal-100 text-teal-700 border-teal-200' };
      case 'LOCATION_CHANGED': return { icon: 'place', colorClass: 'bg-orange-100 text-orange-700 border-orange-200' };
      default: return { icon: 'info', colorClass: 'bg-gray-100 text-gray-600 border-gray-200' };
    }
  }

  getTitle(event: WorkOrderTimelineEvent): string {
    const m = event.metadata ?? {};
    switch (event.tipo_evento) {
      case 'ORDEN_CREADA':
        return m['numero_orden']
          ? `Orden #${m['numero_orden']} creada ${m['origen'] === 'presupuesto' ? 'desde presupuesto' : 'directamente'}`
          : `Orden creada ${m['origen'] === 'presupuesto' ? 'desde presupuesto' : 'directamente'}`;
      case 'ETAPA_CAMBIADA': return `Etapa cambiada a ${m['etapa_nueva'] ?? ''}`;
      case 'ORDEN_BLOQUEADA': return 'Orden bloqueada';
      case 'TAREA_ENVIADA_A_REVISION': return `Tarea "${m['tipo_tarea'] ?? ''}" enviada a revisión`;
      case 'ORDEN_EN_REVISION_FINAL': return 'Orden en revisión final';
      case 'TAREA_RECHAZADA': return `Tarea "${m['tipo_tarea'] ?? ''}" rechazada`;
      case 'ORDEN_FINALIZADA': return 'Orden finalizada';
      default: return event.tipo_evento;
    }
  }

  getDetail(event: WorkOrderTimelineEvent): string | null {
    const m = event.metadata ?? {};
    switch (event.tipo_evento) {
      case 'ETAPA_CAMBIADA':
        return m['etapa_anterior'] != null
          ? `${m['etapa_anterior']} → ${m['etapa_nueva']}${m['horas_trabajadas'] ? ' · ' + m['horas_trabajadas'] + 'hs trabajadas' : ''}`
          : null;
      case 'ORDEN_BLOQUEADA': return m['motivo'] ?? null;
      case 'TAREA_ENVIADA_A_REVISION': return m['etapa'] ? `Etapa: ${m['etapa']}` : null;
      case 'TAREA_RECHAZADA': return m['motivo_rechazo'] ?? null;
      case 'ORDEN_EN_REVISION_FINAL': return m['notas'] ?? null;
      case 'ORDEN_FINALIZADA': return m['notas_finales'] ?? null;
      default: return null;
    }
  }

  getImages(event: WorkOrderTimelineEvent): string[] {
    const urls = event.metadata?.['urls_evidencia'];
    return Array.isArray(urls) ? urls : [];
  }

  openImagePreview(imageUrl: string) {
    this.dialog.open(ImagePreviewDialogComponent, {
      data: { url: imageUrl },
      maxWidth: '95vw',
      maxHeight: '95vh',
      panelClass: 'bg-transparent',
      backdropClass: 'bg-black/80'
    });
  }
}
