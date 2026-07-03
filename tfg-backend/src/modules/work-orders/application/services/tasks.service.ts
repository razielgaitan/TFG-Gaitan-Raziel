import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Tarea } from 'src/modules/work-orders/domain/entities/tarea.entity';
import { EstadoTarea } from 'src/modules/work-orders/domain/enums/estado-tarea.enum';
import { OrdenTrabajo } from 'src/modules/work-orders/domain/entities/orden-trabajo.entity';
import { Presupuesto } from 'src/modules/quotes/domain/entities/presupuesto.entity';
import { Usuario } from 'src/modules/iam/domain/entities/usuario.entity';
import { TallerConfig } from 'src/modules/iam/domain/entities/taller-config.entity';
import { CreateTaskDto } from 'src/modules/work-orders/dto/create-task.dto';
import { UpdateTaskStatusDto } from 'src/modules/work-orders/dto/update-task-status.dto';
import { ActiveUserData } from 'src/modules/iam/interfaces/active-user-data.interface';
import { UserRole } from 'src/modules/iam/domain/enums/user-role.enum';
import { BusinessHoursUtil } from 'src/common/utils/business-hours.util';
import { TimelineService } from '../../../timeline/application/services/timeline.service';

@Injectable()
export class TasksService {
  constructor(
    @InjectRepository(Tarea)
    private readonly taskRepository: Repository<Tarea>,
    @InjectRepository(OrdenTrabajo)
    private readonly workOrderRepository: Repository<OrdenTrabajo>,
    @InjectRepository(Presupuesto)
    private readonly presupuestoRepository: Repository<Presupuesto>,
    @InjectRepository(Usuario)
    private readonly userRepository: Repository<Usuario>,
    @InjectRepository(TallerConfig)
    private readonly tallerConfigRepository: Repository<TallerConfig>,
    private readonly timelineService: TimelineService,
    private readonly dataSource: DataSource,
  ) {}

  async createTask(
    caller: ActiveUserData,
    operatorId: string,
    dto: CreateTaskDto,
  ): Promise<Tarea> {
    if (!dto.workOrderId && !dto.presupuestoId) {
      throw new BadRequestException('Debe indicar presupuesto u orden.');
    }

    const operator = await this.userRepository.findOne({
      where: { id: operatorId },
    });
    if (!operator) {
      throw new NotFoundException('Operario no encontrado');
    }

    let ordenTrabajoId: string | null = null;
    let presupuestoId: string | null = null;

    if (dto.workOrderId) {
      const workOrder = await this.workOrderRepository.findOne({
        where: { id: dto.workOrderId },
      });
      if (!workOrder)
        throw new NotFoundException('Orden de trabajo no encontrada');
      ordenTrabajoId = dto.workOrderId;
    } else {
      const presupuesto = await this.presupuestoRepository.findOne({
        where: { id: dto.presupuestoId },
      });
      if (!presupuesto)
        throw new NotFoundException('Presupuesto no encontrado');
      presupuestoId = dto.presupuestoId ?? null;
    }

    const task = this.taskRepository.create({
      orden_trabajo_id: ordenTrabajoId,
      presupuesto_id: presupuestoId,
      operario_id: operatorId,
      asignado_por: caller.sub,
      descripcion: dto.descripcion,
      estado: EstadoTarea.PENDIENTE,
    });

    return this.taskRepository.save(task);
  }

  async getTasksByOperator(
    caller: ActiveUserData,
    operatorId: string,
  ): Promise<Tarea[]> {
    if (caller.rol === UserRole.OPERARIO && caller.sub !== operatorId) {
      throw new ForbiddenException('Solo puedes ver tus propias tareas');
    }

    return this.taskRepository.find({
      where: { operario_id: operatorId },
      relations: [
        'orden_trabajo',
        'orden_trabajo.vehiculo',
        'asignado_por_usuario',
      ],
      order: { fecha_creacion: 'DESC' },
    });
  }

  async getTasksByWorkOrder(workOrderId: string): Promise<Tarea[]> {
    return this.taskRepository.find({
      where: { orden_trabajo_id: workOrderId },
      relations: [
        'operario',
        'asignado_por_usuario',
        'tipo_tarea',
        'pieza',
        'pieza.seccion',
      ],
      order: { fecha_creacion: 'ASC' },
    });
  }

  async updateTaskStatus(
    caller: ActiveUserData,
    taskId: string,
    dto: UpdateTaskStatusDto,
  ): Promise<Tarea> {
    const task = await this.taskRepository.findOne({
      where: { id: taskId },
      relations: ['tipo_tarea', 'tipo_tarea.etapa'],
    });
    if (!task) throw new NotFoundException('Tarea no encontrada');

    this.validateStatusPermissions(caller, task, dto);
    this.validateTransition(task.estado, dto.estado, task.operario_id);

    const now = new Date();
    const estadoAnterior = task.estado;
    task.estado = dto.estado;
    await this.applyStateFields(task, dto, now, estadoAnterior);

    const saved = await this.taskRepository.save(task);
    this.emitTimelineEvent(caller, saved, task, dto);
    return saved;
  }

  private validateStatusPermissions(
    caller: ActiveUserData,
    task: Tarea,
    dto: UpdateTaskStatusDto,
  ): void {
    if (caller.rol === UserRole.OPERARIO && task.operario_id !== caller.sub) {
      throw new ForbiddenException(
        'No tienes permiso para modificar esta tarea',
      );
    }

    const canReview = [
      UserRole.DUEÑO,
      UserRole.ADMINISTRADOR,
      UserRole.JEFE_TALLER,
      UserRole.ENCARGADO_AREA,
    ].includes(caller.rol);

    if (dto.estado === EstadoTarea.COMPLETADA && !canReview) {
      throw new ForbiddenException('No tienes permiso para aprobar esta tarea');
    }
    if (dto.estado === EstadoTarea.RECHAZADA && !canReview) {
      throw new ForbiddenException(
        'No tienes permiso para rechazar esta tarea',
      );
    }

    if (
      caller.rol === UserRole.ENCARGADO_AREA &&
      (dto.estado === EstadoTarea.COMPLETADA ||
        dto.estado === EstadoTarea.RECHAZADA)
    ) {
      if (!task.tipo_tarea?.etapa) {
        throw new ForbiddenException(
          'No tienes permiso para aprobar esta tarea: no tiene etapa asignada.',
        );
      }
      if (task.tipo_tarea.etapa.encargado_id !== caller.sub) {
        throw new ForbiddenException(
          'Solo el encargado de esta etapa puede aprobar o rechazar sus tareas.',
        );
      }
    }

    if (dto.estado === EstadoTarea.RECHAZADA && !dto.motivo_rechazo?.trim()) {
      throw new BadRequestException('Debes indicar el motivo del rechazo.');
    }

    if (
      caller.rol === UserRole.OPERARIO &&
      ![EstadoTarea.EN_PROGRESO, EstadoTarea.EN_REVISION].includes(dto.estado)
    ) {
      throw new ForbiddenException(
        'No tienes permiso para establecer este estado en la tarea.',
      );
    }
  }

  private validateTransition(
    estadoActual: EstadoTarea,
    estadoNuevo: EstadoTarea,
    operarioId: string | null,
  ): void {
    const transicionesValidas: Partial<Record<EstadoTarea, EstadoTarea[]>> = {
      [EstadoTarea.PENDIENTE]: [EstadoTarea.EN_PROGRESO],
      [EstadoTarea.EN_PROGRESO]: [EstadoTarea.EN_REVISION],
      [EstadoTarea.EN_REVISION]: [
        EstadoTarea.COMPLETADA,
        EstadoTarea.RECHAZADA,
      ],
      [EstadoTarea.RECHAZADA]: [EstadoTarea.EN_PROGRESO],
    };
    if (!(transicionesValidas[estadoActual] ?? []).includes(estadoNuevo)) {
      throw new BadRequestException(
        `No se puede pasar de "${estadoActual}" a "${estadoNuevo}".`,
      );
    }
    if (estadoNuevo === EstadoTarea.EN_PROGRESO && !operarioId) {
      throw new BadRequestException(
        'No se puede iniciar una tarea sin un operario asignado.',
      );
    }
  }

  private async applyStateFields(
    task: Tarea,
    dto: UpdateTaskStatusDto,
    now: Date,
    estadoAnterior: EstadoTarea,
  ): Promise<void> {
    if (dto.estado === EstadoTarea.EN_PROGRESO) {
      task.inicio_ejecucion = now;
      task.fin_ejecucion = null;
      task.tiempo_ejecucion = null;
      task.motivo_rechazo = null;
    }

    if (dto.estado === EstadoTarea.EN_REVISION) {
      if (dto.comentario !== undefined)
        task.descripcion = dto.comentario.trim() || null;
      task.fin_ejecucion = now;
      if (task.inicio_ejecucion) {
        const [taller = null] = await this.tallerConfigRepository.find({
          select: ['config'],
          take: 1,
        });
        task.tiempo_ejecucion = BusinessHoursUtil.calculateSeconds(
          task.inicio_ejecucion,
          now,
          taller?.config,
        );
      }
    }

    if (dto.estado === EstadoTarea.RECHAZADA) {
      task.motivo_rechazo = dto.motivo_rechazo!.trim();
      task.fin_ejecucion = null;
      task.tiempo_ejecucion = null;
    } else {
      if (estadoAnterior === EstadoTarea.RECHAZADA) task.motivo_rechazo = null;
      if (dto.estado === EstadoTarea.COMPLETADA) task.fecha_revision = now;
    }
  }

  private emitTimelineEvent(
    caller: ActiveUserData,
    saved: Tarea,
    task: Tarea,
    dto: UpdateTaskStatusDto,
  ): void {
    if (!saved.orden_trabajo_id) return;

    const tipoTarea =
      task.tipo_tarea?.nombre ?? saved.tipo_tarea_id ?? 'desconocido';
    const etapa = task.tipo_tarea?.etapa?.nombre ?? null;
    const base = {
      actorId: caller.sub,
      ordenTrabajoId: saved.orden_trabajo_id,
    };

    if (saved.estado === EstadoTarea.EN_REVISION) {
      void this.timelineService.tareaEnviadaARevision(base, {
        tarea_id: saved.id,
        tipo_tarea: tipoTarea,
        etapa,
        urls_evidencia: saved.urls_evidencia ?? [],
      });
    } else if (saved.estado === EstadoTarea.RECHAZADA) {
      void this.timelineService.tareaRechazada(base, {
        tarea_id: saved.id,
        tipo_tarea: tipoTarea,
        motivo_rechazo: dto.motivo_rechazo!,
        etapa,
      });
    }
  }

  async deleteTask(taskId: string): Promise<void> {
    const task = await this.taskRepository.findOne({
      where: { id: taskId },
    });
    if (!task) {
      throw new NotFoundException('Tarea no encontrada');
    }
    await this.taskRepository.remove(task);
  }

  async listTasks(
    filters: {
      workOrderId?: string;
      stageId?: string;
      estado?: EstadoTarea;
    } = {},
  ): Promise<Tarea[]> {
    const qb = this.dataSource
      .createQueryBuilder(Tarea, 't')
      .leftJoinAndSelect('t.orden_trabajo', 'ot')
      .leftJoinAndSelect('ot.vehiculo', 'v')
      .leftJoinAndSelect('t.operario', 'operario')
      .leftJoinAndSelect('t.asignado_por_usuario', 'asignado_por')
      .leftJoinAndSelect('t.tipo_tarea', 'tt')
      .orderBy('tt.etapa_id', 'ASC')
      .addOrderBy('t.fecha_creacion', 'ASC');

    if (filters.workOrderId)
      qb.andWhere('t.orden_trabajo_id = :workOrderId', {
        workOrderId: filters.workOrderId,
      });
    if (filters.stageId)
      qb.andWhere('tt.etapa_id = :stageId', { stageId: filters.stageId });
    if (filters.estado)
      qb.andWhere('t.estado = :estado', { estado: filters.estado });

    return qb.getMany();
  }

  async assignOperatorToTask(
    caller: ActiveUserData,
    taskId: string,
    operatorId: string | null,
  ): Promise<Tarea> {
    const task = await this.taskRepository.findOne({
      where: { id: taskId },
      relations: ['tipo_tarea', 'tipo_tarea.etapa'],
    });
    if (!task) throw new NotFoundException('Tarea no encontrada');

    if (task.estado !== EstadoTarea.PENDIENTE) {
      throw new BadRequestException(
        'Solo se puede asignar o desasignar un operario cuando la tarea está en estado pendiente.',
      );
    }

    if (caller.rol === UserRole.ENCARGADO_AREA) {
      if (!task.tipo_tarea?.etapa) {
        throw new ForbiddenException(
          'No tenés permiso para asignar esta tarea: no tiene etapa asignada.',
        );
      }
      if (task.tipo_tarea.etapa.encargado_id !== caller.sub) {
        throw new ForbiddenException(
          'Solo el encargado de la etapa de esta tarea puede asignarla.',
        );
      }
    }

    if (operatorId !== null) {
      const operator = await this.userRepository.findOne({
        where: { id: operatorId },
      });
      if (!operator) throw new NotFoundException('Operario no encontrado');
    }

    task.operario_id = operatorId;
    task.asignado_por = operatorId !== null ? caller.sub : null;
    task.inicio_ejecucion = null;
    return this.taskRepository.save(task);
  }
}
