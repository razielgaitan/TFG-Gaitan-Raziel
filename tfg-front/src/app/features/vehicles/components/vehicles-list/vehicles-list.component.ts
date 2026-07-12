import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { computePageNumbers } from '../../../../core/utils/pagination.util';
import { DIALOG_CONFIGS } from '../../../../core/constants';
import { CommonModule } from '@angular/common';
import { TooltipDirective } from '../../../../common/directives/tooltip.directive';
import { MatTableModule } from '@angular/material/table';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDialog } from '@angular/material/dialog';
import { Vehicle } from '../../models/vehicle.model';
import { VehiclesService } from '../../services/vehicles.service';
import { VehicleDialogComponent } from '../dialogs/vehicle-dialog/vehicle-dialog.component';
import { EditVehicleDialogComponent } from '../dialogs/edit-vehicle-dialog/edit-vehicle-dialog.component';
import { VehicleDetailDialogComponent } from '../dialogs/vehicle-detail-dialog/vehicle-detail-dialog.component';
import { ConfirmDeleteDialogComponent } from '../dialogs/confirm-delete-dialog/confirm-delete-dialog.component';

const SORT_FIELD_MAP: Record<string, string | null> = {
  plate:   'patente',
  vehicle: 'marca',
  year:    'anio',
  color:   null,
  owner:   null,
  actions: null,
};

@Component({
  selector: 'app-vehicles-list',
  standalone: true,
  imports: [
    CommonModule,
    MatTableModule,
    MatProgressSpinnerModule,
    TooltipDirective,
    ConfirmDeleteDialogComponent,
  ],
  templateUrl: './vehicles-list.component.html',
  styleUrl: './vehicles-list.component.scss',
})
export class VehiclesListComponent implements OnInit {
  private service = inject(VehiclesService);
  private dialog   = inject(MatDialog);

  displayedColumns = ['plate', 'vehicle', 'year', 'color', 'owner', 'actions'];

  _data        = signal<Vehicle[]>([]);
  _total       = signal(0);
  _totalPages  = signal(0);
  _page        = signal(1);
  _limit       = signal(20);
  _sortBy      = signal<string | null>(null);
  _sortDir     = signal<'ASC' | 'DESC' | null>(null);
  _search      = signal('');

  isLoading       = signal(false);
  showDeleteModal = signal(false);
  vehicleToDelete = signal<Vehicle | null>(null);

  showLimitDropdown = signal(false);
  readonly limitOptions = [5, 10, 20, 50];

  fromItem = computed(() => this._total() === 0 ? 0 : (this._page() - 1) * this._limit() + 1);
  toItem   = computed(() => Math.min(this._page() * this._limit(), this._total()));

  pageNumbers = computed(() => computePageNumbers(this._totalPages(), this._page()));

  private _searchTimer: ReturnType<typeof setTimeout> | null = null;

  ngOnInit() {
    this.fetchVehicles();
  }

  fetchVehicles() {
    this.isLoading.set(true);
    this.service.getAll({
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
    this.fetchVehicles();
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
      this.fetchVehicles();
    }, 400);
  }

  clearSearch(input: HTMLInputElement) {
    input.value = '';
    if (this._searchTimer) clearTimeout(this._searchTimer);
    this._search.set('');
    this._page.set(1);
    this.fetchVehicles();
  }

  changePage(p: number) {
    if (p < 1 || p > this._totalPages()) return;
    this._page.set(p);
    this.fetchVehicles();
  }

  changeLimit(l: number) {
    this._limit.set(l);
    this._page.set(1);
    this.showLimitDropdown.set(false);
    this.fetchVehicles();
  }

  openLimitDropdown() {
    this.showLimitDropdown.set(true);
  }

  closeLimitDropdown() {
    setTimeout(() => this.showLimitDropdown.set(false), 150);
  }

  openDetailDialog(vehicle: Vehicle): void {
    this.dialog.open(VehicleDetailDialogComponent, { ...DIALOG_CONFIGS.DETAIL_SM, data: vehicle })
      .afterClosed().subscribe(updated => { if (updated) this.fetchVehicles(); });
  }

  openCreateDialog() {
    this.dialog.open(VehicleDialogComponent, DIALOG_CONFIGS.LARGE)
      .afterClosed().subscribe((created) => { if (created) this.fetchVehicles(); });
  }

  openEditDialog(vehicle: Vehicle) {
    this.dialog.open(EditVehicleDialogComponent, { ...DIALOG_CONFIGS.LARGE, data: vehicle })
      .afterClosed().subscribe((updated) => { if (updated) this.fetchVehicles(); });
  }

  confirmDelete(vehicle: Vehicle) {
    this.vehicleToDelete.set(vehicle);
    this.showDeleteModal.set(true);
  }

  onDeleteCancelled() {
    this.showDeleteModal.set(false);
    this.vehicleToDelete.set(null);
  }

  onDeleteConfirmed() {
    this.showDeleteModal.set(false);
    this.vehicleToDelete.set(null);
    this.fetchVehicles();
  }
}
