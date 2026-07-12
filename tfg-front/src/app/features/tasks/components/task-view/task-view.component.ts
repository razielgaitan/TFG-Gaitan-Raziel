import { Component, ChangeDetectionStrategy, OnInit, inject, signal, computed, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SnackbarService } from '../../../../core/services/snackbar.service';
import { ActivatedRoute } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { WorkOrdersService } from '../../../work-orders/services/work-orders.service';
import { WorkOrder, WorkOrderStage, PART_STATUS_LABELS } from '../../../work-orders/models/work-order.model';
import { TareaOrden, GrupoSeccion } from '../../models/tarea-orden.model';
import { TeamService } from '../../../team/services/team.service';
import { Employee } from '../../../team/models/team.model';
import { SparePartsService } from '../../../work-orders/services/spare-parts.service';
import { Repuesto } from '../../../spare-parts/models/repuesto.model';
import { UserRole } from '../../../../core/enums/user-role.enum';
import { AuthService } from '../../../../core/services/auth.service';
import { TooltipDirective } from '../../../../common/directives/tooltip.directive';
import { MatDialog } from '@angular/material/dialog';
import { FinalizarTareaDialogComponent } from '../finalizar-tarea-dialog/finalizar-tarea-dialog.component';
import { RevisarTareaDialogComponent } from '../revisar-tarea-dialog/revisar-tarea-dialog.component';
import { AvanzarEtapaDialogComponent } from '../avanzar-etapa-dialog/avanzar-etapa-dialog.component';
import { InspeccionFinalDialogComponent } from '../inspeccion-final-dialog/inspeccion-final-dialog.component';

@Component({
  selector: 'app-task-view',
  standalone: true,
  imports: [CommonModule, TooltipDirective],
  templateUrl: './task-view.component.html',
  styleUrl: './task-view.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TaskViewComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private service = inject(WorkOrdersService);
  private teamService = inject(TeamService);
  private sparePartsService = inject(SparePartsService);
  private auth = inject(AuthService);
  private notify = inject(SnackbarService);
  private dialog = inject(MatDialog);

  private _orden = signal<WorkOrder | null>(null);
  private _tareas = signal<TareaOrden[]>([]);
  private _etapas = signal<WorkOrderStage[]>([]);
  private _operarios = signal<Employee[]>([]);
  private _repuestos = signal<Repuesto[]>([]);
  private _loading = signal(true);
  private _error = signal(false);
  private _dropdownOpen = signal<string | null>(null);
  private _saving = signal<string | null>(null);

  readonly orden = this._orden.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly error = this._error.asReadonly();
  readonly operarios = this._operarios.asReadonly();
  readonly repuestos = this._repuestos.asReadonly();
  readonly dropdownOpen = this._dropdownOpen.asReadonly();
  readonly saving = this._saving.asReadonly();

  readonly partStatusLabels: Record<string, string> = PART_STATUS_LABELS;

  readonly grupos = computed((): GrupoSeccion[] => {
    const map = new Map<string, GrupoSeccion>();

    for (const tarea of this._tareas()) {
      const seccion = tarea.pieza?.seccion;
      const key = seccion?.id ?? '__sin_seccion__';

      if (!map.has(key)) {
        map.set(key, {
          seccion: seccion ?? { id: key, nombre: 'Sin sección', orden: 999, fecha_creacion: '', fecha_actualizacion: '' },
          tareas: [],
        });
      }
      map.get(key)!.tareas.push(tarea);
    }

    return [...map.values()].sort((a, b) => a.seccion.orden - b.seccion.orden);
  });

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) { this._error.set(true); this._loading.set(false); return; }

    const puedeAsignar = this.auth.hasRole(UserRole.DUENO, UserRole.JEFE_TALLER, UserRole.ENCARGADO_AREA);

    forkJoin({
      orden: this.service.getOrderById(id),
      tareas: this.service.getTareasOrden(id),
      etapas: this.service.getAllStages(),
      operarios: puedeAsignar ? this.teamService.getOperators() : of([]),
      repuestos: this.sparePartsService.getByWorkOrder(id),
    }).subscribe({
      next: ({ orden, tareas, etapas, operarios, repuestos }) => {
        this._orden.set(orden);
        this._tareas.set(tareas);
        this._etapas.set(etapas);
        this._operarios.set(operarios);
        this._repuestos.set(repuestos);
        this._loading.set(false);
      },
      error: () => { this._error.set(true); this._loading.set(false); },
    });
  }

  etapaNombre(etapaId: string | null): string {
    if (!etapaId) return '—';
    return this._etapas().find(e => e.id === etapaId)?.nombre ?? '—';
  }

  estadoLabel(estado: string): string {
    const labels: Record<string, string> = {
      pendiente: 'Pendiente',
      en_progreso: 'En progreso',
      en_revision: 'En revisión',
      completada: 'Completada',
      rechazada: 'Rechazada',
    };
    return labels[estado] ?? estado;
  }

  puedeAsignarOperario(tarea: TareaOrden): boolean {
    if (tarea.estado !== 'pendiente') return false;
    const role = this.auth.getRole();
    if (role === UserRole.DUENO || role === UserRole.JEFE_TALLER) return true;
    if (role === UserRole.ENCARGADO_AREA) {
      const etapaId = tarea.tipo_tarea?.etapa_id ?? null;
      if (!etapaId) return false;
      const etapa = this._etapas().find(e => e.id === etapaId);
      return etapa?.encargado_id === this.auth.getUserId();
    }
    return false;
  }

  @HostListener('document:click')
  onDocumentClick(): void {
    this._dropdownOpen.set(null);
  }

  toggleDropdown(tareaId: string, event: MouseEvent): void {
    event.stopPropagation();
    this._dropdownOpen.update(current => current === tareaId ? null : tareaId);
  }

  asignarOperario(tarea: TareaOrden, operario: Employee | null, event: MouseEvent): void {
    event.stopPropagation();
    this._saving.set(tarea.id);
    this._dropdownOpen.set(null);

    this.service.assignOperatorToTask(tarea.id, operario?.id ?? null).subscribe({
      next: () => {
        this._tareas.update(tareas =>
          tareas.map(t => t.id === tarea.id
            ? {
              ...t,
              operario_id: operario?.id ?? null,
              operario: operario
                ? { id: operario.id, nombre_completo: operario.nombre_completo, nombre_usuario: operario.nombre_usuario ?? '', rol: operario.rol }
                : null,
            }
            : t
          )
        );
        this._saving.set(null);
        this.notify.success('Operario asignado correctamente');
      },
      error: () => {
        this._saving.set(null);
        this.notify.error('No se pudo asignar el operario');
      },
    });
  }

  puedeAvanzarEtapa(): boolean {
    const role = this.auth.getRole();
    if (role === UserRole.DUENO || role === UserRole.JEFE_TALLER) return true;
    if (role === UserRole.ENCARGADO_AREA) {
      const etapaActualId = this._orden()?.etapa_actual_id;
      if (!etapaActualId) return false;
      const etapa = this._etapas().find(e => e.id === etapaActualId);
      return etapa?.encargado_id === this.auth.getUserId();
    }
    return false;
  }

  abrirAvanzarEtapa(): void {
    const orden = this._orden();
    if (!orden) return;

    const etapas = this._etapas();
    const lastStageId = etapas.reduce((max, e) => e.orden > max.orden ? e : max, etapas[0])?.id;

    this.dialog.open(AvanzarEtapaDialogComponent, {
      width: '520px',
      maxWidth: '95vw',
      disableClose: true,
      autoFocus: false,
      panelClass: 'bg-transparent',
      data: {
        ordenId: orden.id,
        etapaActualId: orden.etapa_actual_id,
        etapas,
        lastStageId,
      },
    }).afterClosed().subscribe(result => {
      if (!result) return;
      if (result.goToInspection) {
        this.abrirInspeccionFinal(orden.id, result.etapaDestino);
      } else {
        this._orden.set(result);
      }
    });
  }

  private abrirInspeccionFinal(ordenId: string, etapaDestino: any): void {
    this.dialog.open(InspeccionFinalDialogComponent, {
      width: '560px',
      maxWidth: '95vw',
      disableClose: true,
      autoFocus: false,
      panelClass: 'bg-transparent',
      data: { ordenId, etapaDestino },
    }).afterClosed().subscribe(ordenActualizada => {
      if (ordenActualizada) {
        this._orden.set(ordenActualizada);
      }
    });
  }

  puedeRevisarTarea(tarea: TareaOrden): boolean {
    if (tarea.estado !== 'en_revision') return false;
    const role = this.auth.getRole();
    if (role === UserRole.DUENO || role === UserRole.JEFE_TALLER) return true;
    if (role === UserRole.ENCARGADO_AREA) {
      const etapaId = tarea.tipo_tarea?.etapa_id ?? null;
      if (!etapaId) return false;
      const etapa = this._etapas().find(e => e.id === etapaId);
      return etapa?.encargado_id === this.auth.getUserId();
    }
    return false;
  }

  abrirRevisarTarea(tarea: TareaOrden): void {
    this.dialog.open(RevisarTareaDialogComponent, {
      width: '560px',
      maxWidth: '95vw',
      disableClose: true,
      autoFocus: false,
      panelClass: 'bg-transparent',
      data: { tarea },
    }).afterClosed().subscribe(nuevoEstado => {
      if (nuevoEstado) {
        this._tareas.update(tareas =>
          tareas.map(t => t.id === tarea.id ? { ...t, estado: nuevoEstado } : t)
        );
      }
    });
  }

  puedeFinalizarTarea(tarea: TareaOrden): boolean {
    if (tarea.estado !== 'en_progreso') return false;
    if (!tarea.operario_id) return false;
    return this.auth.getRole() === UserRole.OPERARIO && tarea.operario_id === this.auth.getUserId();
  }

  abrirFinalizarTarea(tarea: TareaOrden): void {
    const ordenId = this._orden()?.id;
    if (!ordenId) return;
    this.dialog.open(FinalizarTareaDialogComponent, {
      width: '520px',
      maxWidth: '95vw',
      disableClose: true,
      autoFocus: false,
      panelClass: 'bg-transparent',
      data: { tarea, ordenId },
    }).afterClosed().subscribe(ok => {
      if (ok) {
        this._tareas.update(tareas =>
          tareas.map(t => t.id === tarea.id ? { ...t, estado: 'en_revision' } : t)
        );
      }
    });
  }

  puedeEjecutarTarea(tarea: TareaOrden): boolean {
    if (tarea.estado !== 'pendiente' && tarea.estado !== 'rechazada') return false;
    if (!tarea.operario_id) return false;
    const etapaOrden = this._orden()?.etapa_actual_id;
    const etapaTarea = tarea.tipo_tarea?.etapa_id;
    if (etapaOrden && etapaTarea && etapaOrden !== etapaTarea) return false;
    return this.auth.getRole() === UserRole.OPERARIO && tarea.operario_id === this.auth.getUserId();
  }

  ejecutarTarea(tarea: TareaOrden): void {
    this._saving.set(tarea.id);
    this.service.cambiarEstadoTarea(tarea.id, 'en_progreso').subscribe({
      next: () => {
        this._tareas.update(tareas =>
          tareas.map(t => t.id === tarea.id ? { ...t, estado: 'en_progreso' } : t)
        );
        this._saving.set(null);
        this.notify.success('Tarea iniciada');
      },
      error: () => {
        this._saving.set(null);
        this.notify.error('No se pudo iniciar la tarea');
      },
    });
  }

  repuestoEstadoStyle(estado: string): Record<string, string> {
    const styles: Record<string, Record<string, string>> = {
      pendiente: { background: '#fef3c7', color: '#92400e' },
      en_camino: { background: '#dbeafe', color: '#1e40af' },
      en_taller: { background: '#dcfce7', color: '#166534' },
    };
    return styles[estado] ?? { background: '#f1f5f9', color: '#64748b' };
  }

  estadoStyle(estado: string): Record<string, string> {
    const styles: Record<string, Record<string, string>> = {
      pendiente: { background: '#fef3c7', color: '#92400e' },
      en_progreso: { background: '#dbeafe', color: '#1e40af' },
      en_revision: { background: '#ede9fe', color: '#5b21b6' },
      completada: { background: '#dcfce7', color: '#166534' },
      rechazada: { background: '#fee2e2', color: '#991b1b' },
    };
    return styles[estado] ?? { background: '#f1f5f9', color: '#64748b' };
  }
}
