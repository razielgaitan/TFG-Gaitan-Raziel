import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute } from '@angular/router';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { SnackbarService } from '../../../../core/services/snackbar.service';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, forkJoin, of } from 'rxjs';

import { QuotesService } from '../../services/quotes.service';
import { Quote, QuoteFoto, QuoteStatus, QUOTE_STATUS_LABELS } from '../../models/quote.model';
import { PART_CATEGORY_LABELS, PartCategory } from '../../../work-orders/models/work-order.model';
import { TipoTareaMatriz, SeccionMatriz } from '../../models/quote.model';

@Component({
  selector: 'app-quote-detail-page',
  standalone: true,
  imports: [CommonModule, MatProgressSpinnerModule],
  templateUrl: './quote-detail-page.component.html',
  styleUrl: './quote-detail-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class QuoteDetailPageComponent {
  router = inject(Router);
  private route = inject(ActivatedRoute);
  private quotesSvc = inject(QuotesService);

  private destroyRef = inject(DestroyRef);
  private notify = inject(SnackbarService);

  private quoteId = this.route.snapshot.paramMap.get('id')!;

  isLoading = signal(true);
  isDownloading = signal(false);
  quote = signal<Quote | null>(null);
  fotos = signal<QuoteFoto[]>([]);

  taskTypes = signal<TipoTareaMatriz[]>([]);
  vehicleSections = signal<SeccionMatriz[]>([]);
  markedCells = signal(new Set<string>());

  openVehiculo = signal(true);
  openCondiciones = signal(true);
  openLabor = signal(true);
  openMontos = signal(true);
  openRepuestos = signal(true);
  openFotos = signal(false);
  openObservaciones = signal(true);
  openOrdenTrabajo = signal(true);

  private openLaborSections = signal(new Set<string>());

  toggleVehiculo() { this.openVehiculo.update(v => !v); }
  toggleCondiciones() { this.openCondiciones.update(v => !v); }
  toggleLabor() { this.openLabor.update(v => !v); }
  toggleMontos() { this.openMontos.update(v => !v); }
  toggleRepuestos() { this.openRepuestos.update(v => !v); }
  toggleFotos() { this.openFotos.update(v => !v); }
  toggleObservaciones() { this.openObservaciones.update(v => !v); }
  toggleOrdenTrabajo() { this.openOrdenTrabajo.update(v => !v); }

  toggleLaborSection(sectionId: string) {
    this.openLaborSections.update(s => {
      const next = new Set(s);
      next.has(sectionId) ? next.delete(sectionId) : next.add(sectionId);
      return next;
    });
  }

  isLaborSectionOpen(sectionId: string): boolean {
    return this.openLaborSections().has(sectionId);
  }

  readonly QuoteStatus = QuoteStatus;

  getCategoryLabel(value: string | null): string {
    if (!value) return '—';
    return PART_CATEGORY_LABELS[value as PartCategory] ?? value;
  }

  statusStyle = computed<{ bg: string; color: string; border: string }>(() => {
    switch (this.quote()?.estado) {
      case QuoteStatus.APPROVED: return { bg: '#f0fdf4', color: '#16a34a', border: '#bbf7d0' };
      case QuoteStatus.REJECTED: return { bg: '#fff1f2', color: '#e11d48', border: '#fecdd3' };
      default: return { bg: '#f1f5f9', color: '#64748b', border: '#e2e8f0' };
    }
  });

  statusLabel = computed(() =>
    this.quote()?.estado ? QUOTE_STATUS_LABELS[this.quote()!.estado] : '—'
  );

  statusIcon = computed<string>(() => {
    switch (this.quote()?.estado) {
      case QuoteStatus.APPROVED: return 'ti ti-circle-check';
      case QuoteStatus.REJECTED: return 'ti ti-circle-x';
      default: return 'ti ti-clock';
    }
  });

  formattedTotal = computed(() => this._fmt(this.quote()?.importe_total ?? 0));

  sectionsWithParts = computed(() =>
    this.vehicleSections().filter(s => s.piezas.length > 0)
  );

  totalOperations = computed(() => this.markedCells().size);

  sectionMarkedCount(section: SeccionMatriz): number {
    return section.piezas.reduce((acc, pieza) =>
      acc + this.taskTypes().filter(tt => this.isCellMarked(pieza.id, tt.id)).length, 0
    );
  }

  isCellMarked(piezaId: string, tipoTareaId: string): boolean {
    return this.markedCells().has(`${piezaId}||${tipoTareaId}`);
  }

  piezaHasAnyMark(piezaId: string): boolean {
    return this.taskTypes().some(tt => this.markedCells().has(`${piezaId}||${tt.id}`));
  }

  constructor() {
    forkJoin({
      quote: this.quotesSvc.getById(this.quoteId),
      tareas: this.quotesSvc.getTareas(this.quoteId).pipe(catchError(() => of([]))),
      matriz: this.quotesSvc.getMatrizPresupuesto().pipe(catchError(() => of(null))),
    }).pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ quote, tareas, matriz }) => {
          this.quote.set(quote);
          this.markedCells.set(new Set(tareas.map(t => `${t.pieza_id}||${t.tipo_tarea_id}`)));
          if (matriz) {
            this.taskTypes.set([...matriz.tipos_tarea].sort((a, b) => a.orden - b.orden));
            this.vehicleSections.set([...matriz.secciones].sort((a, b) => a.orden - b.orden));
            // Open sections that have marked cells
            const withMarked = new Set(
              matriz.secciones
                .filter(s => s.piezas.some(p =>
                  tareas.some(t => t.pieza_id === p.id)
                ))
                .map(s => s.id)
            );
            this.openLaborSections.set(withMarked);
          }
          this.isLoading.set(false);
          this.quotesSvc.getFotos(this.quoteId)
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({ next: f => this.fotos.set(f) });
        },
        error: () => {
          this.isLoading.set(false);
          this.router.navigate(['/quotes']);
        },
      });
  }

  goBack() { this.router.navigate(['/quotes']); }
  goEdit() { this.router.navigate(['/quotes', this.quoteId, 'editar']); }

  downloadPdf(): void {
    if (this.isDownloading()) return;
    this.isDownloading.set(true);
    this.quotesSvc.downloadPdf(this.quoteId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => this.isDownloading.set(false),
        error: () => {
          this.isDownloading.set(false);
          this.notify.error('Error al generar el PDF');
        },
      });
  }

  _fmt(val: string | number): string {
    return `$ ${(+(val ?? 0)).toLocaleString('es-AR', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
  }
}
