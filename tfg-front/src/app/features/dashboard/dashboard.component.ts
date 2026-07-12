import { Component, ChangeDetectionStrategy, OnInit, inject, signal, computed, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DashboardService } from '../../core/services/dashboard.service';
import { DashboardResumen, OperarioMetricas } from '../../core/models/dashboard.model';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardComponent implements OnInit {
    constructor() {
    effect(() => {
      const desde = this.desde() || undefined;
      const hasta = this.hasta() || undefined;
      this._loadingOp.set(true);
      this._errorOp.set(false);
      this.dashboardService.getOperarios(desde, hasta).subscribe({
        next:  data => { this._operarios.set(data); this._loadingOp.set(false); },
        error: ()   => { this._errorOp.set(true);   this._loadingOp.set(false); },
      });
    });
  }
  
  private dashboardService = inject(DashboardService);

  private readonly MESES = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];

  private _resumen      = signal<DashboardResumen | null>(null);
  private _loadingRes   = signal(true);
  private _errorRes     = signal(false);

  readonly resumen    = this._resumen.asReadonly();
  readonly isLoading  = this._loadingRes.asReadonly();
  readonly hasError   = this._errorRes.asReadonly();

  private _operarios      = signal<OperarioMetricas[]>([]);
  private _loadingOp      = signal(true);
  private _errorOp        = signal(false);

  readonly operarios      = this._operarios.asReadonly();
  readonly loadingOp      = this._loadingOp.asReadonly();
  readonly errorOp        = this._errorOp.asReadonly();

  readonly desde = signal('');
  readonly hasta = signal('');

  ordenesEsteMes = computed(() =>
    this._resumen()?.ordenesFinalizadasPorMes
      .find(m => m.mes === this.currentMonthKey())?.cantidad ?? 0
  );

  delta = computed((): number | null => {
    const data = this._resumen();
    if (!data) return null;
    const prev = data.ordenesFinalizadasPorMes.find(m => m.mes === this.previousMonthKey());
    return prev !== undefined ? this.ordenesEsteMes() - prev.cantidad : null;
  });

  deltaType = computed((): 'up' | 'down' | 'equal' | null => {
    const d = this.delta();
    if (d === null) return null;
    return d > 0 ? 'up' : d < 0 ? 'down' : 'equal';
  });

  maxEtapaCantidad = computed(() =>
    Math.max(...(this._resumen()?.ordenesActivasPorEtapa.map(e => e.cantidad) ?? []), 1)
  );

  chartBars = computed(() => {
    const meses = this._resumen()?.ordenesFinalizadasPorMes ?? [];
    const sorted = [...meses].sort((a, b) => a.mes.localeCompare(b.mes));
    const max = Math.max(...sorted.map(m => m.cantidad), 1);
    const current = this.currentMonthKey();
    return sorted.map(m => ({
      mes: m.mes,
      label: this.mesAbrev(m.mes),
      cantidad: m.cantidad,
      heightPx: Math.max(4, Math.round((m.cantidad / max) * 100)),
      isCurrent: m.mes === current,
    }));
  });

  ngOnInit(): void {
    this.dashboardService.getResumen().subscribe({
      next:  data => { this._resumen.set(data); this._loadingRes.set(false); },
      error: ()   => { this._errorRes.set(true); this._loadingRes.set(false); },
    });
  }

  aprobacionClass(pct: number): string {
    if (pct >= 80) return 'badge-green';
    if (pct >= 60) return 'badge-amber';
    return 'badge-red';
  }

  private currentMonthKey(): string {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  }

  private previousMonthKey(): string {
    const now = new Date();
    const d = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  }

  mesAbrev(mes: string): string {
    const m = parseInt(mes.split('-')[1], 10) - 1;
    return this.MESES[m] ?? mes;
  }
}
