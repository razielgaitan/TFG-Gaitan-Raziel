import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatDialog } from '@angular/material/dialog';
import { TooltipDirective } from '../../../../common/directives/tooltip.directive';
import { TurnosService } from '../../services/turnos.service';
import { Appointment, CalendarDay } from '../../models/turnos.model';
import { CreateTurnoDialogComponent } from '../dialogs/create-turno-dialog/create-turno-dialog.component';
import { EditTurnoDialogComponent } from '../dialogs/edit-turno-dialog/edit-turno-dialog.component';
import { TurnoDetailDialogComponent } from '../dialogs/turno-detail-dialog/turno-detail-dialog.component';
import { CancelTurnoDialogComponent } from '../dialogs/cancel-turno-dialog/cancel-turno-dialog.component';

const MONTH_NAMES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

const DAY_LABELS = ['DOM', 'LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB'] as const;

@Component({
  selector: 'app-turnos-list',
  standalone: true,
  imports: [CommonModule, TooltipDirective],
  templateUrl: './turnos-list.component.html',
  styleUrl: './turnos-list.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TurnosListComponent implements OnInit {
  private turnosSvc  = inject(TurnosService);
  private dialog     = inject(MatDialog);
  private destroyRef = inject(DestroyRef);

  readonly dayLabels = DAY_LABELS;

  private _anchor = signal(new Date(new Date().getFullYear(), new Date().getMonth(), 1));

  isLoading    = signal(false);
  appointments = signal<Appointment[]>([]);
  selectedDay  = signal<CalendarDay | null>(null);

  selectedDayIso = computed(() => this.selectedDay()?.date.toISOString() ?? null);

  selectedDayLabel = computed(() => {
    const d = this.selectedDay()?.date;
    if (!d) return '';
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const yy = d.getFullYear();
    return `${dd}/${mm}/${yy}`;
  });

  monthLabel = computed(() => {
    const d = this._anchor();
    return `${MONTH_NAMES[d.getMonth()]} ${d.getFullYear()}`;
  });

  private _appointmentsByDate = computed(() => {
    const map = new Map<string, Appointment[]>();
    for (const a of this.appointments()) {
      const list = map.get(a.fecha) ?? [];
      list.push(a);
      map.set(a.fecha, list);
    }
    return map;
  });

  calendarDays = computed<CalendarDay[]>(() => {
    const anchor = this._anchor();
    const today  = new Date();
    const todayStr = this._isoDate(today);
    const byDate = this._appointmentsByDate();

    const year  = anchor.getFullYear();
    const month = anchor.getMonth();

    const firstDow = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrev  = new Date(year, month, 0).getDate();

    const days: CalendarDay[] = [];
    const todayDate = new Date(today.getFullYear(), today.getMonth(), today.getDate());

    for (let i = firstDow - 1; i >= 0; i--) {
      const d = new Date(year, month - 1, daysInPrev - i);
      days.push({ date: d, day: daysInPrev - i, isCurrentMonth: false, isToday: false, isPast: true, isWeekend: d.getDay() === 0 || d.getDay() === 6, appointments: [] });
    }

    for (let i = 1; i <= daysInMonth; i++) {
      const d    = new Date(year, month, i);
      const dStr = this._isoDate(d);
      days.push({
        date: d,
        day: i,
        isCurrentMonth: true,
        isToday: dStr === todayStr,
        isPast: d < todayDate,
        isWeekend: d.getDay() === 0 || d.getDay() === 6,
        appointments: byDate.get(dStr) ?? [],
      });
    }

    const remaining = 42 - days.length;
    for (let i = 1; i <= remaining; i++) {
      const d = new Date(year, month + 1, i);
      days.push({ date: d, day: i, isCurrentMonth: false, isToday: false, isPast: false, isWeekend: d.getDay() === 0 || d.getDay() === 6, appointments: [] });
    }

    return days;
  });

  ngOnInit(): void {
    this._load();
  }

  selectDay(day: CalendarDay): void {
    if (!day.isCurrentMonth || day.isPast || day.isWeekend) return;
    this.selectedDay.set(day);
  }

  closePanel(): void {
    this.selectedDay.set(null);
  }

  openCreateDialog(): void {
    const day = this.selectedDay();
    if (!day) return;
    this.dialog.open(CreateTurnoDialogComponent, {
      width: '520px',
      maxWidth: '95vw',
      disableClose: true,
      autoFocus: false,
      data: { fecha: this._isoDate(day.date), label: this.selectedDayLabel() },
    }).afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(created => { if (created) this._load(); });
  }

  openDetailDialog(appt: Appointment): void {
    this.dialog.open(TurnoDetailDialogComponent, {
      width: '480px', maxWidth: '95vw', autoFocus: false, data: appt,
    });
  }

  openEditDialog(appt: Appointment): void {
    this.dialog.open(EditTurnoDialogComponent, {
      width: '520px',
      maxWidth: '95vw',
      disableClose: true,
      autoFocus: false,
      data: appt,
    }).afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(updated => { if (updated) this._load(); });
  }

  confirmCancel(appt: Appointment): void {
    this.dialog.open(CancelTurnoDialogComponent, {
      width: '440px',
      maxWidth: '95vw',
      disableClose: true,
      autoFocus: false,
      data: appt,
    }).afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(cancelled => { if (cancelled) this._load(); });
  }

  canCancel(appt: Appointment): boolean {
    if (appt.estado === 'cancelado') return false;
    const [y, m, d] = appt.fecha.split('-').map(Number);
    const apptDate = new Date(y, m - 1, d);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return apptDate >= today;
  }

  estadoChip(estado: string): { bg: string; color: string; label: string } {
    if (estado === 'cancelado') return { bg: '#fee2e2', color: '#b91c1c', label: 'Cancelado' };
    return { bg: '#dcfce7', color: '#15803d', label: 'Confirmado' };
  }

  prevMonth(): void {
    const d = this._anchor();
    this._anchor.set(new Date(d.getFullYear(), d.getMonth() - 1, 1));
    this.selectedDay.set(null);
    this._load();
  }

  nextMonth(): void {
    const d = this._anchor();
    this._anchor.set(new Date(d.getFullYear(), d.getMonth() + 1, 1));
    this.selectedDay.set(null);
    this._load();
  }

  private _load(): void {
    const anchor = this._anchor();
    const year   = anchor.getFullYear();
    const month  = anchor.getMonth();
    const desde  = this._isoDate(new Date(year, month, 1));
    const hasta  = this._isoDate(new Date(year, month + 1, 0));

    this.isLoading.set(true);
    this.turnosSvc.getAppointments({ fechaDesde: desde, fechaHasta: hasta })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.appointments.set(res.data);
          this.isLoading.set(false);
          // Refresh the selected day so the panel reflects new data
          const currentIso = this.selectedDay()?.date.toISOString();
          if (currentIso) {
            const refreshed = this.calendarDays().find(d => d.date.toISOString() === currentIso);
            if (refreshed) this.selectedDay.set(refreshed);
          }
        },
        error: () => this.isLoading.set(false),
      });
  }

  private _isoDate(d: Date): string {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }
}
