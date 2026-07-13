import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TooltipDirective } from '../../../../common/directives/tooltip.directive';
import { TeamService } from '../../services/team.service';
import { MatTableModule } from '@angular/material/table';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Employee } from '../../models/team.model';
import { UserRole, ROLE_LABELS } from '../../../../core/constants';
import { MatDialog } from '@angular/material/dialog';
import { CreateEmployeeDialogComponent } from '../dialogs/create-employee-dialog/create-employee-dialog.component';
import { EmployeeDetailDialogComponent } from '../dialogs/employee-detail-dialog/employee-detail-dialog.component';
import { DeleteEmployeeDialogComponent } from '../dialogs/delete-employee-dialog/delete-employee-dialog.component';
import { AuthService } from '../../../../core/services/auth.service';
import { SnackbarService } from '../../../../core/services/snackbar.service';
import { computePageNumbers } from '../../../../core/utils/pagination.util';
import { DIALOG_CONFIGS } from '../../../../core/constants';

const ROLE_BADGE: Record<string, { bg: string; color: string; border: string }> = {
  [UserRole.OPERARIO]: { bg: '#f0fdf4', color: '#16a34a', border: '#bbf7d0' },
  [UserRole.ADMINISTRADOR]: { bg: '#f5f3ff', color: '#7c3aed', border: '#ddd6fe' },
  [UserRole.ENCARGADO_AREA]: { bg: '#fffbeb', color: '#d97706', border: '#fde68a' },
  [UserRole.DUENO]: { bg: '#fff1f2', color: '#e11d48', border: '#fecdd3' },
  [UserRole.JEFE_TALLER]: { bg: '#eff6ff', color: '#2563eb', border: '#bfdbfe' },
};

@Component({
  selector: 'app-team-list',
  standalone: true,
  imports: [CommonModule, MatTableModule, MatProgressSpinnerModule, TooltipDirective],
  templateUrl: './team-list.component.html',
})
export class TeamListComponent implements OnInit {
  private teamService = inject(TeamService);
  private notify = inject(SnackbarService);
  private dialog = inject(MatDialog);
  private authService = inject(AuthService);

  readonly currentUserId = this.authService.getUserId();
  readonly currentUserRole = this.authService.getRole();

  employeeToToggle = signal<Employee | null>(null);
  isToggling = signal(false);

  displayedColumns = ['nombre_completo', 'correo', 'rol', 'estado', 'actions'];

  readonly roleLabels: Record<string, string> = ROLE_LABELS;
  readonly roleBadge = ROLE_BADGE;

  readonly roleOptions = Object.entries(ROLE_LABELS).map(([value, label]) => ({ value, label }));

  employees = signal<Employee[]>([]);
  isLoading = signal(true);

  _search = signal('');
  _filterRole = signal('');
  _filterStatus = signal('');

  showRoleDropdown = signal(false);
  showStatusDropdown = signal(false);

  _page = signal(1);
  _limit = signal(20);
  showLimitDropdown = signal(false);
  readonly limitOptions = [5, 10, 20, 50];

  filteredEmployees = computed(() => {
    const q = this._search().toLowerCase().trim();
    const role = this._filterRole();
    const status = this._filterStatus();
    return this.employees().filter(e => {
      const matchSearch = !q || e.nombre_completo.toLowerCase().includes(q) || e.correo.toLowerCase().includes(q);
      const matchRole = !role || e.rol === role;
      const matchStatus = !status || (status === 'active' ? e.activo : !e.activo);
      return matchSearch && matchRole && matchStatus;
    });
  });

  _total = computed(() => this.filteredEmployees().length);
  _totalPages = computed(() => Math.max(1, Math.ceil(this._total() / this._limit())));

  paginatedEmployees = computed(() => {
    const start = (this._page() - 1) * this._limit();
    return this.filteredEmployees().slice(start, start + this._limit());
  });

  fromItem = computed(() => this._total() === 0 ? 0 : (this._page() - 1) * this._limit() + 1);
  toItem = computed(() => Math.min(this._page() * this._limit(), this._total()));

  pageNumbers = computed(() => computePageNumbers(this._totalPages(), this._page()));

  ngOnInit() { this.loadTeam(); }

  loadTeam() {
    this.isLoading.set(true);
    this.teamService.getEmployees().subscribe({
      next: (data) => { this.employees.set(data); this.isLoading.set(false); },
      error: () => {
        this.notify.error('Error al cargar el equipo', 3000);
        this.isLoading.set(false);
      },
    });
  }

  onSearchInput(event: Event) {
    this._search.set((event.target as HTMLInputElement).value);
    this._page.set(1);
  }

  clearSearch(input: HTMLInputElement) {
    input.value = '';
    this._search.set('');
    this._page.set(1);
  }

  selectRole(value: string) {
    this._filterRole.set(value);
    this._page.set(1);
    this.showRoleDropdown.set(false);
  }

  selectStatus(value: string) {
    this._filterStatus.set(value);
    this._page.set(1);
    this.showStatusDropdown.set(false);
  }

  changePage(p: number) {
    if (p < 1 || p > this._totalPages()) return;
    this._page.set(p);
  }

  changeLimit(l: number) {
    this._limit.set(l);
    this._page.set(1);
    this.showLimitDropdown.set(false);
  }

  private isAdminActingOnOwner(e: Employee): boolean {
    return this.currentUserRole === UserRole.ADMINISTRADOR && e.rol === UserRole.DUENO;
  }

  canEditEmployee(e: Employee): boolean { return !this.isAdminActingOnOwner(e); }
  canToggleStatus(e: Employee): boolean { return !this.isSelf(e) && !this.isAdminActingOnOwner(e); }
  canDeleteEmployee(e: Employee): boolean { return !this.isSelf(e) && !this.isAdminActingOnOwner(e); }

  toggleRoleDropdown() { this.showRoleDropdown.update(v => !v); }
  toggleStatusDropdown() { this.showStatusDropdown.update(v => !v); }
  toggleLimitDropdown() { this.showLimitDropdown.update(v => !v); }

  confirmToggleStatus(e: Employee) {
    this.employeeToToggle.set(e);
  }

  cancelToggle() {
    this.employeeToToggle.set(null);
  }

  executeToggleStatus() {
    const e = this.employeeToToggle();
    if (!e || this.isToggling()) return;
    this.isToggling.set(true);
    const prev = e.activo;
    this.teamService.toggleStatus(e.id).subscribe({
      next: () => {
        this.employees.update(list =>
          list.map(x => x.id === e.id ? { ...x, activo: !prev } : x)
        );
        const msg = !prev ? 'Empleado activado' : 'Empleado suspendido';
        this.notify.success(msg);
        this.employeeToToggle.set(null);
        this.isToggling.set(false);
      },
      error: () => {
        this.notify.error('Error al cambiar el estado', 3000);
        this.isToggling.set(false);
      },
    });
  }

  isSelf(e: Employee) { return e.id === this.currentUserId; }

  confirmDelete(e: Employee) {
    this.dialog.open(DeleteEmployeeDialogComponent, { ...DIALOG_CONFIGS.SMALL, data: e })
      .afterClosed().subscribe(deleted => { if (deleted) this.loadTeam(); });
  }

  openDetailDialog(employee: Employee) {
    this.dialog.open(EmployeeDetailDialogComponent, { ...DIALOG_CONFIGS.DETAIL_SM, data: employee })
      .afterClosed().subscribe(updated => { if (updated) this.loadTeam(); });
  }

  openCreateDialog() {
    this.dialog.open(CreateEmployeeDialogComponent, { ...DIALOG_CONFIGS.LARGE, maxHeight: '90vh' })
      .afterClosed().subscribe(result => { if (result) this.loadTeam(); });
  }

  openEditDialog(employee: Employee) {
    this.dialog.open(CreateEmployeeDialogComponent, { ...DIALOG_CONFIGS.LARGE, maxHeight: '90vh', data: employee })
      .afterClosed().subscribe(result => { if (result) this.loadTeam(); });
  }
}
