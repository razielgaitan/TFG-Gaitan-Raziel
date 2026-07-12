import { Component, OnInit, OnDestroy, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Router } from '@angular/router';
import { TooltipDirective } from '../../../../common/directives/tooltip.directive';
import { Subject, debounceTime, distinctUntilChanged } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { PartStatus, PART_STATUS_LABELS } from '../../../work-orders/models/work-order.model';
import { Repuesto, RepuestoSortBy } from '../../models/repuesto.model';
import { SparePartsService } from '../../../work-orders/services/spare-parts.service';
import { NoteModalComponent } from '../note-modal/note-modal.component';
import { DeleteRepuestoModalComponent } from '../delete-repuesto-modal/delete-repuesto-modal.component';

@Component({
  selector: 'app-spare-parts-list',
  standalone: true,
  imports: [CommonModule, MatProgressSpinnerModule, TooltipDirective, NoteModalComponent, DeleteRepuestoModalComponent],
  templateUrl: './spare-parts-list.component.html',
  styleUrl: './spare-parts-list.component.scss',
})
export class SparePartsListComponent implements OnInit, OnDestroy {
  private service = inject(SparePartsService);
  router = inject(Router);
  private destroy$ = new Subject<void>();
  private searchSubject = new Subject<string>();

  parts = signal<Repuesto[]>([]);
  total = signal(0);
  currentPage = signal(1);
  isLoading = signal(true);

  repuestoToDelete = signal<Repuesto | null>(null);
  isDeleting = signal(false);
  deleteError = signal<string | null>(null);

  noteToShow = signal<Repuesto | null>(null);
  isExporting = signal(false);
  togglingId = signal<string | null>(null);

  searchTerm = signal('');
  selectedStatus = signal<PartStatus | ''>('');
  selectedCategory = signal('');

  filterOrderNum = signal('');
  filterRemit = signal('');
  filterRemitDate = signal('');
  filterSupplier = signal('');
  filterCompany = signal('');
  filterClaim = signal('');
  filterDescription = signal('');

  _limit = signal(5);
  readonly limitOptions = [5, 10, 20, 50];

  sortBy = signal<RepuestoSortBy | null>(null);
  sortOrder = signal<'ASC' | 'DESC'>('ASC');

  showStatusDropdown = signal(false);
  showCategoryDropdown = signal(false);
  showLimitDropdown = signal(false);

  readonly statusLabels = PART_STATUS_LABELS;
  readonly statusList = Object.values(PartStatus).map(v => ({ value: v, label: PART_STATUS_LABELS[v] }));
  categoryList = signal<{ value: string; label: string }[]>([]);

  readonly totalPages = computed(() => Math.max(1, Math.ceil(this.total() / this._limit())));

  readonly pageNumbers = computed(() => {
    const total = this.totalPages();
    const current = this.currentPage();
    const pages: (number | -1)[] = [];
    if (total <= 7) {
      for (let i = 1; i <= total; i++) pages.push(i);
    } else {
      pages.push(1);
      if (current > 3) pages.push(-1);
      for (let i = Math.max(2, current - 1); i <= Math.min(total - 1, current + 1); i++) pages.push(i);
      if (current < total - 2) pages.push(-1);
      pages.push(total);
    }
    return pages;
  });

  readonly fromItem = computed(() => this.total() === 0 ? 0 : (this.currentPage() - 1) * this._limit() + 1);
  readonly toItem = computed(() => Math.min(this.currentPage() * this._limit(), this.total()));

  readonly filteredParts = computed(() => {
    const orderNum = this.filterOrderNum().trim();
    const remit = this.filterRemit().trim().toLowerCase();
    const remitDate = this.filterRemitDate().trim().toLowerCase();
    const supplier = this.filterSupplier().trim().toLowerCase();
    const company = this.filterCompany().trim().toLowerCase();
    const claim = this.filterClaim().trim().toLowerCase();
    const desc = this.filterDescription().trim().toLowerCase();

    let result = this.parts();
    if (orderNum) {
      const normalized = orderNum.replace(/^#/, '');
      const asNum = Number(normalized);
      const searchVal = !isNaN(asNum) && normalized !== '' ? String(asNum - 1) : normalized;
      result = result.filter(p => (p.nro_repuesto ?? '').includes(searchVal));
    }
    if (remit) result = result.filter(p => (p.nro_remito ?? '').toLowerCase().includes(remit));
    if (remitDate) result = result.filter(p => (p.fecha_remito ?? '').includes(remitDate));
    if (supplier) result = result.filter(p => (p.proveedor ?? '').toLowerCase().includes(supplier));
    if (company) result = result.filter(p => (p.compania ?? '').toLowerCase().includes(company));
    if (claim) result = result.filter(p => (p.nro_siniestro ?? '').toLowerCase().includes(claim));
    if (desc) result = result.filter(p => p.descripcion.toLowerCase().includes(desc));
    return result;
  });

  readonly hasColumnFilters = computed(() =>
    !!this.filterOrderNum() || !!this.filterRemit() || !!this.filterRemitDate() ||
    !!this.filterSupplier() || !!this.filterCompany() || !!this.filterClaim() || !!this.filterDescription()
  );

  readonly hasActiveFilters = computed(() =>
    !!this.searchTerm() || !!this.selectedStatus() || !!this.selectedCategory() || this.hasColumnFilters()
  );

  getStatusLabel(): string {
    const val = this.selectedStatus();
    return val ? this.statusLabels[val] : 'Todos los estados';
  }

  getCategoryLabel(): string {
    const val = this.selectedCategory();
    if (!val) return 'Todas las categorías';
    return this.categoryList().find(c => c.value === val)?.label ?? val;
  }

  toggleSort(col: RepuestoSortBy) {
    if (this.sortBy() === col) {
      this.sortOrder.update(o => o === 'ASC' ? 'DESC' : 'ASC');
    } else {
      this.sortBy.set(col);
      this.sortOrder.set('ASC');
    }
    this.currentPage.set(1);
    this.load();
  }

  toggleStatusDropdown() { this.showStatusDropdown.update(v => !v); this.showCategoryDropdown.set(false); }
  toggleCategoryDropdown() { this.showCategoryDropdown.update(v => !v); this.showStatusDropdown.set(false); }
  toggleLimitDropdown() { this.showLimitDropdown.update(v => !v); }

  selectStatus(value: PartStatus | '') {
    this.selectedStatus.set(value);
    this.showStatusDropdown.set(false);
    this.currentPage.set(1);
    this.load();
  }

  selectCategory(value: string) {
    this.selectedCategory.set(value);
    this.showCategoryDropdown.set(false);
    this.currentPage.set(1);
    this.load();
  }

  changeLimit(limit: number) {
    this._limit.set(limit);
    this.showLimitDropdown.set(false);
    this.currentPage.set(1);
    this.load();
  }

  clearColumnFilters() {
    this.filterOrderNum.set('');
    this.filterRemit.set('');
    this.filterRemitDate.set('');
    this.filterSupplier.set('');
    this.filterCompany.set('');
    this.filterClaim.set('');
    this.filterDescription.set('');
  }

  ngOnInit() {
    this.searchSubject.pipe(
      debounceTime(350),
      distinctUntilChanged(),
      takeUntil(this.destroy$),
    ).subscribe(() => {
      this.currentPage.set(1);
      this.load();
    });
    this.service.getCategories().pipe(takeUntil(this.destroy$)).subscribe({
      next: cats => this.categoryList.set(cats),
    });
    this.load();
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }

  onSearchInput(value: string) {
    this.searchTerm.set(value);
    this.searchSubject.next(value);
  }

  goToPage(page: number) {
    if (page === this.currentPage()) return;
    this.currentPage.set(page);
    this.load();
  }

  prevPage() {
    if (this.currentPage() > 1) { this.currentPage.update(p => p - 1); this.load(); }
  }

  nextPage() {
    if (this.currentPage() < this.totalPages()) { this.currentPage.update(p => p + 1); this.load(); }
  }

  confirmDelete(part: Repuesto) {
    this.repuestoToDelete.set(part);
    this.deleteError.set(null);
  }

  cancelDelete() {
    this.repuestoToDelete.set(null);
    this.deleteError.set(null);
  }

  executeDelete() {
    const part = this.repuestoToDelete();
    if (!part || this.isDeleting()) return;
    this.isDeleting.set(true);
    this.deleteError.set(null);
    this.service.delete(part.id).subscribe({
      next: () => {
        this.isDeleting.set(false);
        this.repuestoToDelete.set(null);
        this.load();
      },
      error: () => {
        this.isDeleting.set(false);
        this.deleteError.set('No se pudo eliminar el repuesto. Intentá nuevamente.');
      },
    });
  }

  toggleSeparado(part: Repuesto): void {
    if (this.togglingId()) return;
    this.togglingId.set(part.id);
    this.service.updateRepuesto(part.id, { separado: !part.separado })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.parts.update(list =>
            list.map(p => p.id === part.id ? { ...p, separado: !part.separado } : p)
          );
          this.togglingId.set(null);
        },
        error: () => this.togglingId.set(null),
      });
  }

  exportExcel(): void {
    if (this.isExporting()) return;
    this.isExporting.set(true);
    this.service.exportExcel({
      search: this.searchTerm() || undefined,
      estado: (this.selectedStatus() || undefined) as import('../../../work-orders/models/work-order.model').PartStatus | undefined,
      categoria_id: this.selectedCategory() || undefined,
      sortBy: this.sortBy() ?? undefined,
      sortOrder: this.sortBy() ? this.sortOrder() : undefined,
    }).pipe(takeUntil(this.destroy$)).subscribe({
      next: (response) => {
        this.isExporting.set(false);
        const blob = response.body!;
        const disposition = response.headers.get('Content-Disposition') ?? '';
        const match = disposition.match(/filename[^;=\n]*=(['"]?)([^'";\n]+)\1/);
        const filename = match ? match[2].trim() : 'repuestos.xlsx';
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
        URL.revokeObjectURL(url);
      },
      error: () => this.isExporting.set(false),
    });
  }

  load() {
    this.isLoading.set(true);
    this.service.getAll({
      search: this.searchTerm() || undefined,
      estado: (this.selectedStatus() || undefined) as PartStatus | undefined,
      categoria_id: this.selectedCategory() || undefined,
      page: this.currentPage(),
      limit: this._limit(),
      sortBy: this.sortBy() ?? undefined,
      sortOrder: this.sortBy() ? this.sortOrder() : undefined,
    }).subscribe({
      next: res => {
        this.parts.set(res.data);
        this.total.set(res.total);
        this.isLoading.set(false);
      },
      error: () => this.isLoading.set(false),
    });
  }
}
