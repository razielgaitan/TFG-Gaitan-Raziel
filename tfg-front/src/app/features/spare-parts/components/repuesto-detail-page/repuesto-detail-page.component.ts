import {
  Component,
  inject,
  signal,
  computed,
  DestroyRef,
  ChangeDetectionStrategy,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute } from '@angular/router';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { PartStatus, PART_STATUS_LABELS } from '../../../work-orders/models/work-order.model';
import { Repuesto } from '../../models/repuesto.model';
import { SparePartsService } from '../../../work-orders/services/spare-parts.service';
import { QuotesService } from '../../../quotes/services/quotes.service';
import { Quote } from '../../../quotes/models/quote.model';

@Component({
  selector: 'app-repuesto-detail-page',
  standalone: true,
  imports: [CommonModule, MatProgressSpinnerModule],
  templateUrl: './repuesto-detail-page.component.html',
  styleUrl: './repuesto-detail-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RepuestoDetailPageComponent {
  router = inject(Router);
  private route = inject(ActivatedRoute);
  private service = inject(SparePartsService);
  private quotesService = inject(QuotesService);
  private destroyRef = inject(DestroyRef);

  private repuestoId = this.route.snapshot.paramMap.get('id')!;

  isLoading = signal(true);
  repuesto = signal<Repuesto | null>(null);
  presupuesto = signal<Quote | null>(null);
  categoryList = signal<{ value: string; label: string }[]>([]);

  openDatos = signal(true);
  openProveedor = signal(false);
  openRemito = signal(false);
  openNotas = signal(false);
  openPresupuesto = signal(true);

  toggleDatos() { this.openDatos.update(v => !v); }
  toggleProveedor() { this.openProveedor.update(v => !v); }
  toggleRemito() { this.openRemito.update(v => !v); }
  toggleNotas() { this.openNotas.update(v => !v); }
  togglePresupuesto() { this.openPresupuesto.update(v => !v); }

  categoryLabel = computed(() => {
    const r = this.repuesto();
    if (!r?.categoria_id) return null;
    return this.categoryList().find(c => c.value === r.categoria_id)?.label ?? null;
  });

  formatNroRepuesto = computed(() => {
    const r = this.repuesto();
    if (!r?.nro_repuesto) return 'Repuesto';
    const num = Number(r.nro_repuesto);
    if (isNaN(num)) return `#${r.nro_repuesto}`;
    return '#' + String(num + 1).padStart(5, '0');
  });

  statusStyle = computed<{ bg: string; color: string; border: string }>(() => {
    const estado = this.repuesto()?.estado;
    switch (estado) {
      case PartStatus.EN_CAMINO:
        return { bg: '#fef9c3', color: '#d97706', border: '#fde68a' };
      case PartStatus.EN_TALLER:
        return { bg: '#dcfce7', color: '#16a34a', border: '#bbf7d0' };
      default: // PENDIENTE
        return { bg: '#f1f5f9', color: '#64748b', border: '#e2e8f0' };
    }
  });

  statusIcon = computed<string>(() => {
    switch (this.repuesto()?.estado) {
      case PartStatus.EN_CAMINO: return 'ti ti-truck-delivery';
      case PartStatus.EN_TALLER: return 'ti ti-building-warehouse';
      default: return 'ti ti-clock';
    }
  });

  statusLabel = computed<string>(() => {
    const estado = this.repuesto()?.estado;
    return estado ? PART_STATUS_LABELS[estado] : '—';
  });

  constructor() {
    this.service.getCategories()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: cats => this.categoryList.set(cats) });

    this.service.getRepuestoById(this.repuestoId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: r => {
          this.repuesto.set(r);
          this.isLoading.set(false);
          if (r.presupuesto_id) {
            this.quotesService.getById(r.presupuesto_id)
              .pipe(takeUntilDestroyed(this.destroyRef))
              .subscribe({ next: q => this.presupuesto.set(q) });
          }
        },
        error: () => {
          this.isLoading.set(false);
          this.router.navigate(['/spare-parts']);
        },
      });
  }

  goBack() { this.router.navigate(['/spare-parts']); }
  goEdit() { this.router.navigate(['/spare-parts', this.repuestoId, 'editar']); }
}
