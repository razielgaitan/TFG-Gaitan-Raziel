import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { TooltipDirective } from '../../../../common/directives/tooltip.directive';
import { Router, ActivatedRoute } from '@angular/router';
import { MatTableModule } from '@angular/material/table';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { SnackbarService } from '../../../../core/services/snackbar.service';
import { catchError, debounceTime, forkJoin, of, Subject } from 'rxjs';

import { computePageNumbers } from '../../../../core/utils/pagination.util';
import { CurrencyEsPipe } from '../../../../common/pipes/currency-es.pipe';
import { QuotesService } from '../../services/quotes.service';
import { QuoteListItem, QuoteStatus, QUOTE_STATUS_LABELS, STATUS_BADGE, SORT_FIELD_MAP } from '../../models/quote.model';
import { FromQuoteData } from '../../../work-orders/models/work-order.model';

@Component({
  selector: 'app-quotes-list',
  standalone: true,
  imports: [CommonModule, MatTableModule, MatProgressSpinnerModule, TooltipDirective, CurrencyEsPipe],
  templateUrl: './quotes-list.component.html',
  styleUrl: './quotes-list.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class QuotesListComponent implements OnInit {
  private quotesSvc = inject(QuotesService);
  private notify = inject(SnackbarService);
  private destroyRef = inject(DestroyRef);
  router = inject(Router);
  private route = inject(ActivatedRoute);

  readonly displayedColumns = ['quoteNumber', 'vehicle', 'client', 'status', 'total', 'date', 'actions'];
  readonly statusBadge = STATUS_BADGE;
  readonly QuoteStatus = QuoteStatus;
  readonly statusLabels = QUOTE_STATUS_LABELS;
  readonly limitOptions = [5, 10, 20, 50];

  readonly statusOptions = [
    { value: QuoteStatus.DRAFT, label: QUOTE_STATUS_LABELS[QuoteStatus.DRAFT] },
    { value: QuoteStatus.APPROVED, label: QUOTE_STATUS_LABELS[QuoteStatus.APPROVED] },
    { value: QuoteStatus.REJECTED, label: QUOTE_STATUS_LABELS[QuoteStatus.REJECTED] },
  ];

  quotes = signal<QuoteListItem[]>([]);
  isLoading = signal(true);
  isDownloading = signal<string | null>(null);
  isStatusLoading = signal<string | null>(null);
  isGeneratingOT = signal<string | null>(null);

  _search = signal('');
  _filterStatus = signal('');
  showStatusDropdown = signal(false);

  _fechaDesde = signal('');
  _fechaHasta = signal('');
  showDateDropdown = signal(false);
  hasDateFilter = computed(() => !!this._fechaDesde() || !!this._fechaHasta());

  _sortBy = signal<string | null>(null);
  _sortDir = signal<'ASC' | 'DESC' | null>(null);

  _page = signal(1);
  _limit = signal(10);
  _total = signal(0);
  showLimitDropdown = signal(false);

  _totalPages = computed(() => Math.max(1, Math.ceil(this._total() / this._limit())));
  fromItem = computed(() => this._total() === 0 ? 0 : (this._page() - 1) * this._limit() + 1);
  toItem = computed(() => Math.min(this._page() * this._limit(), this._total()));

  pageNumbers = computed(() => computePageNumbers(this._totalPages(), this._page()));

  private _searchSubject = new Subject<string>();

  ngOnInit(): void {
    const initialSearch = this.route.snapshot.queryParamMap.get('search');
    if (initialSearch) this._search.set(initialSearch);

    this._searchSubject.pipe(
      debounceTime(400),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe(term => {
      this._search.set(term);
      this._page.set(1);
      this._loadQuotes();
    });

    this._loadQuotes();
  }

  private _loadQuotes(): void {
    this.isLoading.set(true);
    this.quotesSvc.getQuotes({
      search: this._search() || undefined,
      status: this._filterStatus() as QuoteStatus || undefined,
      fechaDesde: this._fechaDesde() || undefined,
      fechaHasta: this._fechaHasta() || undefined,
      page: this._page(),
      limit: this._limit(),
      sortBy: this._sortBy() ?? undefined,
      sortOrder: this._sortDir() ?? undefined,
    }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (res) => {
        this.quotes.set(res.data);
        this._total.set(res.total);
        this.isLoading.set(false);
      },
      error: () => this.isLoading.set(false),
    });
  }

  onSearchInput(event: Event): void {
    this._searchSubject.next((event.target as HTMLInputElement).value);
  }

  clearSearch(input: HTMLInputElement): void {
    input.value = '';
    this._searchSubject.next('');
  }

  selectStatus(value: string): void {
    this._filterStatus.set(value);
    this._page.set(1);
    this.showStatusDropdown.set(false);
    this._loadQuotes();
  }

  toggleStatusDropdown(): void { this.showStatusDropdown.update(v => !v); }
  toggleLimitDropdown(): void { this.showLimitDropdown.update(v => !v); }
  toggleDateDropdown(): void { this.showDateDropdown.update(v => !v); }

  applyDateRange(): void {
    this._page.set(1);
    this.showDateDropdown.set(false);
    this._loadQuotes();
  }

  clearDateRange(): void {
    this._fechaDesde.set('');
    this._fechaHasta.set('');
    this._page.set(1);
    this.showDateDropdown.set(false);
    this._loadQuotes();
  }

  changePage(p: number): void {
    if (p < 1 || p > this._totalPages()) return;
    this._page.set(p);
    this._loadQuotes();
  }

  changeLimit(l: number): void {
    this._limit.set(l);
    this._page.set(1);
    this.showLimitDropdown.set(false);
    this._loadQuotes();
  }

  toggleSort(col: string): void {
    const field = SORT_FIELD_MAP[col];
    if (!field) return;
    const cur = this._sortBy();
    const dir = this._sortDir();
    if (cur !== field) { this._sortBy.set(field); this._sortDir.set('ASC'); }
    else if (dir === 'ASC') { this._sortDir.set('DESC'); }
    else { this._sortBy.set(null); this._sortDir.set(null); }
    this._page.set(1);
    this._loadQuotes();
  }

  sortIconForCol(col: string): string {
    const field = SORT_FIELD_MAP[col];
    if (!field) return '';
    if (this._sortBy() !== field) return 'ti-arrows-sort';
    return this._sortDir() === 'ASC' ? 'ti-arrow-up' : 'ti-arrow-down';
  }

  isSortActive(col: string): boolean {
    const field = SORT_FIELD_MAP[col];
    return !!field && this._sortBy() === field;
  }

  isSortable(col: string): boolean {
    return SORT_FIELD_MAP[col] !== null;
  }

  openCreateDialog(): void {
    this.router.navigate(['/quotes/nuevo']);
  }


  changeStatus(event: MouseEvent, quoteId: string, status: QuoteStatus): void {
    event.stopPropagation();
    if (this.isStatusLoading()) return;

    const cfg = status === QuoteStatus.APPROVED
      ? { title: 'Aprobar presupuesto', message: '¿Confirmás que querés aprobar este presupuesto?', confirmLabel: 'Aprobar', confirmColor: 'green' as const, icon: 'ti-check' }
      : status === QuoteStatus.REJECTED
        ? { title: 'Rechazar presupuesto', message: '¿Confirmás que querés rechazar este presupuesto?', confirmLabel: 'Rechazar', confirmColor: 'red' as const, icon: 'ti-x' }
        : { title: 'Volver a borrador', message: '¿Confirmás que querés volver este presupuesto a borrador?', confirmLabel: 'Volver a borrador', confirmColor: 'blue' as const, icon: 'ti-arrow-back-up' };

    if (!window.confirm(cfg.message)) return;
    this.isStatusLoading.set(quoteId + status);
    this.quotesSvc.changeStatus(quoteId, { estado: status }).pipe(
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: () => {
        this.isStatusLoading.set(null);
        this._loadQuotes();
      },
      error: () => {
        this.isStatusLoading.set(null);
        this.notify.error('Error al cambiar el estado');
      },
    });
  }

  editQuote(event: MouseEvent, quoteId: string): void {
    event.stopPropagation();
    this.router.navigate(['/quotes', quoteId, 'editar']);
  }

  downloadPdf(event: MouseEvent, quoteId: string): void {
    event.stopPropagation();
    this.isDownloading.set(quoteId);
    this.quotesSvc.downloadPdf(quoteId).pipe(
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: () => this.isDownloading.set(null),
      error: () => {
        this.isDownloading.set(null);
        this.notify.error('Error al generar el PDF');
      },
    });
  }

  generateOT(event: MouseEvent, quoteId: string): void {
    event.stopPropagation();
    if (this.isGeneratingOT()) return;
    this.isGeneratingOT.set(quoteId);
    forkJoin({
      quote: this.quotesSvc.getById(quoteId),
      tareas: this.quotesSvc.getTareas(quoteId).pipe(catchError(() => of([]))),
    }).pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ quote: q, tareas }) => {
          this.isGeneratingOT.set(null);
          const fromQuote: FromQuoteData = {
            presupuesto_id: q.id,
            vehiculo_id: q.vehiculo_id,
            es_siniestro: q.es_siniestro,
            compania_seguro: q.compania_seguro ?? undefined,
            numero_siniestro: q.numero_siniestro ?? undefined,
            repuesto_items: (q.repuesto_items ?? []).map(p => ({
              descripcion: p.descripcion,
              marca: p.marca ?? '',
              cantidad: p.cantidad,
              precio_unitario: p.precio_unitario ? +p.precio_unitario : 0,
            })),
            tareas: tareas.map(t => ({ pieza_id: t.pieza_id, tipo_tarea_id: t.tipo_tarea_id })),
          };
          this.router.navigate(['/work-orders/nuevo'], { state: { fromQuote } });
        },
        error: () => {
          this.isGeneratingOT.set(null);
          this.notify.error('Error al obtener el presupuesto.');
        },
      });
  }

}
