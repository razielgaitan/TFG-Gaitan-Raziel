import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { computePageNumbers } from '../../../../core/utils/pagination.util';
import { DIALOG_CONFIGS } from '../../../../core/constants';
import { TooltipDirective } from '../../../../common/directives/tooltip.directive';
import { CommonModule } from '@angular/common';
import { MatTableModule } from '@angular/material/table';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDialog } from '@angular/material/dialog';
import { Client } from '../../models/client.model';
import { ClientsService } from '../../services/clients.service';
import { ClientDialogComponent } from '../dialogs/client-dialog/client-dialog.component';
import { ClientDetailDialogComponent } from '../dialogs/client-detail-dialog/client-detail-dialog.component';
import { ClientDeleteDialogComponent } from '../dialogs/client-delete-dialog/client-delete-dialog.component';

const SORT_FIELD_MAP: Record<string, string | null> = {
  name:     'nombre_completo',
  phone:    'telefono',
  email:    'correo',
  vehicles: null,
  actions:  null,
};

@Component({
  selector: 'app-clients-list',
  standalone: true,
  imports: [
    CommonModule,
    MatTableModule,
    MatProgressSpinnerModule,
    TooltipDirective,
  ],
  templateUrl: './clients-list.component.html',
  styleUrl: './clients-list.component.scss',
})
export class ClientsListComponent implements OnInit {
  private service = inject(ClientsService);
  private dialog  = inject(MatDialog);

  displayedColumns = ['name', 'phone', 'email', 'vehicles', 'actions'];

  _data       = signal<Client[]>([]);
  _total      = signal(0);
  _totalPages = signal(0);
  _page       = signal(1);
  _limit      = signal(20);
  _sortBy     = signal<string | null>(null);
  _sortDir    = signal<'ASC' | 'DESC' | null>(null);
  _search     = signal('');

  isLoading = signal(false);

  showLimitDropdown = signal(false);
  readonly limitOptions = [5, 10, 20, 50];

  fromItem = computed(() => this._total() === 0 ? 0 : (this._page() - 1) * this._limit() + 1);
  toItem   = computed(() => Math.min(this._page() * this._limit(), this._total()));

  pageNumbers = computed(() => computePageNumbers(this._totalPages(), this._page()));

  private _searchTimer: ReturnType<typeof setTimeout> | null = null;

  ngOnInit() {
    this.fetchClients();
  }

  fetchClients() {
    this.isLoading.set(true);
    this.service.getClients({
      page:      this._page(),
      limit:     this._limit(),
      sortBy:    this._sortBy() ?? undefined,
      sortOrder: this._sortDir() ?? undefined,
      search:    this._search() || undefined,
    }).subscribe({
      next: (resp) => {
        this._data.set(resp.data);
        this._total.set(resp.total);
        this._totalPages.set(resp.totalPages);
        this.isLoading.set(false);
      },
      error: () => this.isLoading.set(false),
    });
  }

  toggleSort(col: string) {
    const field = SORT_FIELD_MAP[col];
    if (!field) return;

    const cur = this._sortBy();
    const dir = this._sortDir();

    if (cur !== field) {
      this._sortBy.set(field);
      this._sortDir.set('ASC');
    } else if (dir === 'ASC') {
      this._sortDir.set('DESC');
    } else if (dir === 'DESC') {
      this._sortBy.set(null);
      this._sortDir.set(null);
    }
    this._page.set(1);
    this.fetchClients();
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

  onSearchInput(event: Event) {
    const val = (event.target as HTMLInputElement).value ?? '';
    if (this._searchTimer) clearTimeout(this._searchTimer);
    this._searchTimer = setTimeout(() => {
      this._search.set(val);
      this._page.set(1);
      this.fetchClients();
    }, 400);
  }

  clearSearch(input: HTMLInputElement) {
    input.value = '';
    if (this._searchTimer) clearTimeout(this._searchTimer);
    this._search.set('');
    this._page.set(1);
    this.fetchClients();
  }

  changePage(p: number) {
    if (p < 1 || p > this._totalPages()) return;
    this._page.set(p);
    this.fetchClients();
  }

  changeLimit(l: number) {
    this._limit.set(l);
    this._page.set(1);
    this.showLimitDropdown.set(false);
    this.fetchClients();
  }

  openLimitDropdown() {
    this.showLimitDropdown.set(true);
  }

  closeLimitDropdown() {
    setTimeout(() => this.showLimitDropdown.set(false), 150);
  }

  openCreateDialog() {
    this.dialog.open(ClientDialogComponent, DIALOG_CONFIGS.SMALL)
      .afterClosed().subscribe((client: Client) => {
        if (client) this.fetchClients();
      });
  }

  openEditDialog(client: Client) {
    this.dialog.open(ClientDialogComponent, { ...DIALOG_CONFIGS.SMALL, data: client })
      .afterClosed().subscribe((updated: Client) => {
        if (updated) this.fetchClients();
      });
  }

  openDetailDialog(client: Client) {
    this.dialog.open(ClientDetailDialogComponent, { ...DIALOG_CONFIGS.DETAIL_MD, data: client })
      .afterClosed().subscribe(() => this.fetchClients());
  }

  confirmDelete(client: Client) {
    this.dialog.open(ClientDeleteDialogComponent, { width: '440px', autoFocus: false, data: client })
      .afterClosed().subscribe((deleted: boolean) => {
        if (deleted) this.fetchClients();
      });
  }
}
