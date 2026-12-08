import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { OrdenTrabajo } from '../../domain/entities/orden-trabajo.entity';
import { PrioridadOrdenTrabajo } from '../../domain/enums/prioridad-orden-trabajo.enum';
import { InjectRepository } from '@nestjs/typeorm';
import {
  Brackets,
  DataSource,
  In,
  IsNull,
  Not,
  QueryRunner,
  Repository,
} from 'typeorm';
import { Etapa } from '../../domain/entities/etapa.entity';
import { Vehiculo } from 'src/modules/vehicles/domain/entities/vehiculo.entity';
import { ActiveUserData } from 'src/modules/iam/interfaces/active-user-data.interface';
import { CreateWorkOrderDto } from '../../dto/create-work-order.dto';
import { ChangeStageDto } from '../../dto/change-stage.dto';
import { TimelineService } from '../../../timeline/application/services/timeline.service';
import { NotificationsService } from 'src/modules/notifications/application/services/notifications.service';
import { GetWorkOrdersDto } from '../../dto/get-work-orders.dto';
import { WorkOrderFilterStatus } from '../../domain/enums/work-order-filter-status.enum';
import { Queue } from 'bullmq';
import { InjectQueue } from '@nestjs/bullmq';
import { BusinessHoursUtil } from 'src/common/utils/business-hours.util';
import { ConfigService } from '@nestjs/config';
import { UpdateWorkOrderDto } from '../../dto/update-work-order.dto';
import { Usuario } from 'src/modules/iam/domain/entities/usuario.entity';
import { TallerConfig } from 'src/modules/iam/domain/entities/taller-config.entity';
import { UserRole } from 'src/modules/iam/domain/enums/user-role.enum';
import { UbicacionTaller } from 'src/modules/settings/domain/entities/ubicacion-taller.entity';
import { Repuesto } from 'src/modules/spare-parts/domain/entities/repuesto.entity';
import { EstadoRepuesto } from 'src/modules/spare-parts/domain/enums/part-status.enum';
import {
  WorkOrderStatus,
  TERMINAL_WORK_ORDER_STATUSES,
} from '../../domain/enums/work-order-status.enum';
import { UpdateWorkOrderStatusDto } from '../../dto/update-work-order-status.dto';
import { SeccionVehiculo } from 'src/modules/settings/domain/entities/seccion-vehiculo.entity';
import { TipoTarea } from 'src/modules/settings/domain/entities/tipo-tarea.entity';
import { Pieza } from 'src/modules/settings/domain/entities/pieza.entity';
import { Tarea } from '../../domain/entities/tarea.entity';
import { EstadoTarea } from '../../domain/enums/estado-tarea.enum';
import { Presupuesto } from 'src/modules/quotes/domain/entities/presupuesto.entity';
import { EstadoPresupuesto } from 'src/modules/quotes/domain/enums/estado-presupuesto.enum';
import { TipoEvento } from 'src/modules/timeline/domain/enums/tipo-evento.enum';

@Injectable()
export class WorkOrdersService {
  private readonly logger = new Logger(WorkOrdersService.name);

  private readonly TERMINAL_STATUSES = new Set<WorkOrderStatus>(
    TERMINAL_WORK_ORDER_STATUSES,
  );

  private readonly VALID_TRANSITIONS: Partial<
    Record<WorkOrderStatus, WorkOrderStatus[]>
  > = {
    [WorkOrderStatus.RECIBIDO]: [WorkOrderStatus.EN_REPARACION],
    [WorkOrderStatus.EN_REPARACION]: [WorkOrderStatus.BLOQUEADO],
    [WorkOrderStatus.BLOQUEADO]: [WorkOrderStatus.EN_REPARACION],
    [WorkOrderStatus.LISTO_PARA_ENTREGA]: [WorkOrderStatus.EN_REPARACION],
  };

  constructor(
    @InjectRepository(OrdenTrabajo)
    private readonly workOrderRepository: Repository<OrdenTrabajo>,
    @InjectRepository(Etapa)
    private readonly stageRepository: Repository<Etapa>,
    @InjectRepository(Vehiculo)
    private readonly vehicleRepository: Repository<Vehiculo>,
    @InjectRepository(Usuario)
    private readonly userRepository: Repository<Usuario>,
    @InjectRepository(UbicacionTaller)
    private readonly locationRepository: Repository<UbicacionTaller>,
    @InjectRepository(Repuesto)
    private readonly sparePartRepository: Repository<Repuesto>,
    @InjectRepository(Pieza)
    private readonly piezaRepository: Repository<Pieza>,
    @InjectRepository(SeccionVehiculo)
    private readonly vehicleSectionRepository: Repository<SeccionVehiculo>,
    @InjectRepository(TipoTarea)
    private readonly taskTypeRepository: Repository<TipoTarea>,
    @InjectRepository(Tarea)
    private readonly workOrderTaskRepository: Repository<Tarea>,
    @InjectRepository(Presupuesto)
    private readonly presupuestoRepository: Repository<Presupuesto>,
    @InjectRepository(TallerConfig)
    private readonly tallerConfigRepository: Repository<TallerConfig>,
    private readonly timelineService: TimelineService,
    private readonly notificationsService: NotificationsService,
    @InjectQueue('image-queue') private readonly imageQueue: Queue,
    private readonly configService: ConfigService,
    private readonly dataSource: DataSource,
  ) {}

  async create(createDto: CreateWorkOrderDto, user: ActiveUserData) {
    const vehicle = await this.vehicleRepository.findOne({
      where: { id: createDto.vehiculo_id },
    });
    if (!vehicle) throw new NotFoundException('El vehículo no existe.');

    await this.validateCreateRequest(createDto, vehicle);
    if (!createDto.presupuesto_id) {
      const pendingQuote = await this.findPendingQuote(vehicle.id);
      if (pendingQuote) createDto.presupuesto_id = pendingQuote.id;
    }
    const sourceQuote = await this.resolveSourceQuote(createDto);
    await this.validateTareasItems(createDto.tareasItems);
    const defaultStage = await this.stageRepository.findOne({
      where: { es_predeterminada: true },
    });

    const savedOrder = await this.runCreateTransaction(
      createDto,
      vehicle,
      sourceQuote,
      defaultStage,
    );

    void this.timelineService.ordenCreada(
      { actorId: user.sub, ordenTrabajoId: savedOrder.id },
      {
        numero_orden: savedOrder.numero_orden ?? null,
        patente: savedOrder.vehiculo?.patente ?? null,
        origen: sourceQuote ? 'presupuesto' : 'directo',
      },
    );
    void this.notificarIngreso(savedOrder.id);
    return savedOrder;
  }

  private async validateCreateRequest(
    createDto: CreateWorkOrderDto,
    vehicle: Vehiculo,
  ): Promise<void> {
    const activeOrder = await this.workOrderRepository.findOne({
      where: { vehiculo_id: vehicle.id, fecha_finalizacion: IsNull() },
    });
    if (activeOrder) {
      throw new ConflictException(
        'Este vehículo ya tiene una orden activa. Debe finalizarla antes de abrir una nueva.',
      );
    }

    if (
      createDto.prioridad === PrioridadOrdenTrabajo.ALTA &&
      !createDto.descripcion?.trim()
    ) {
      throw new BadRequestException(
        'Las órdenes de prioridad alta requieren una descripción justificando la urgencia.',
      );
    }

    if (!createDto.compania_seguro && createDto.numero_siniestro) {
      throw new BadRequestException(
        'Se indicó un número de siniestro sin especificar la compañía de seguros.',
      );
    }

    if (
      createDto.fecha_estimada_entrega &&
      createDto.fecha_estimada_entrega <= new Date()
    ) {
      throw new BadRequestException(
        'La fecha prometida de entrega debe ser una fecha futura.',
      );
    }

    if (createDto.creado_por) {
      const receiver = await this.userRepository.findOne({
        where: { id: createDto.creado_por, activo: true },
        select: ['id', 'rol'],
      });
      if (
        !receiver ||
        (receiver.rol !== UserRole.DUEÑO &&
          receiver.rol !== UserRole.ADMINISTRADOR)
      ) {
        throw new BadRequestException(
          'El usuario recibidor no existe o esta inactivo',
        );
      }
    }
  }

  /** Presupuesto aprobado más reciente del vehículo que aún no generó una orden. */
  private findPendingQuote(vehiculoId: string): Promise<Presupuesto | null> {
    return this.presupuestoRepository
      .createQueryBuilder('p')
      .where('p.vehiculo_id = :vehiculoId', { vehiculoId })
      .andWhere('p.estado = :estado', { estado: EstadoPresupuesto.APROBADO })
      .andWhere(
        'NOT EXISTS (SELECT 1 FROM ordenes_trabajo o WHERE o.presupuesto_id = p.id)',
      )
      .orderBy('p.fecha_creacion', 'DESC')
      .getOne();
  }

  async getPendingQuoteForVehicle(vehiculoId: string) {
    const quote = await this.findPendingQuote(vehiculoId);
    if (!quote) return { presupuesto: null };

    const [repuestos, tareas] = await Promise.all([
      this.sparePartRepository.find({ where: { presupuesto_id: quote.id } }),
      this.workOrderTaskRepository.find({
        where: { presupuesto_id: quote.id },
      }),
    ]);

    return {
      presupuesto: {
        presupuesto_id: quote.id,
        numero_presupuesto: quote.numero_presupuesto,
        vehiculo_id: quote.vehiculo_id,
        es_siniestro: quote.es_siniestro,
        compania_seguro: quote.compania_seguro,
        numero_siniestro: quote.numero_siniestro,
        repuesto_items: repuestos.map((r) => ({
          descripcion: r.descripcion,
          marca: r.marca,
          cantidad: r.cantidad,
          precio_unitario: r.precio_unitario,
        })),
        tareas: tareas.map((t) => ({
          pieza_id: t.pieza_id,
          tipo_tarea_id: t.tipo_tarea_id,
        })),
      },
    };
  }

  private async resolveSourceQuote(
    createDto: CreateWorkOrderDto,
  ): Promise<Presupuesto | null> {
    if (!createDto.presupuesto_id) return null;

    const sourceQuote = await this.presupuestoRepository.findOne({
      where: { id: createDto.presupuesto_id },
    });
    if (!sourceQuote) {
      throw new NotFoundException('El presupuesto indicado no existe.');
    }
    if (sourceQuote.estado !== EstadoPresupuesto.APROBADO) {
      throw new BadRequestException(
        'Solo se puede crear una OT a partir de un presupuesto en estado APROBADO.',
      );
    }
    if (sourceQuote.vehiculo_id !== createDto.vehiculo_id) {
      throw new BadRequestException(
        'El vehículo de la orden no coincide con el vehículo del presupuesto indicado.',
      );
    }
    if (createDto.tareasItems?.length) {
      throw new BadRequestException(
        'Una orden originada desde un presupuesto no puede incluir tareas adicionales. Modifique el presupuesto.',
      );
    }
    if (createDto.repuestosItems?.length) {
      throw new BadRequestException(
        'Una orden originada desde un presupuesto no puede incluir repuestos adicionales. Modifique el presupuesto.',
      );
    }
    return sourceQuote;
  }

  private async validateTareasItems(
    tareasItems: CreateWorkOrderDto['tareasItems'],
  ): Promise<void> {
    if (!tareasItems?.length) return;

    const uniquePairs = new Set(
      tareasItems.map((t) => `${t.piezaId}:${t.tipoTareaId}`),
    );
    if (uniquePairs.size !== tareasItems.length) {
      throw new BadRequestException(
        'No se pueden repetir pares pieza/tipo de tarea en la misma orden.',
      );
    }

    const piezaIds = [...new Set(tareasItems.map((t) => t.piezaId))];
    const tipoIds = [...new Set(tareasItems.map((t) => t.tipoTareaId))];

    const [piezas, tipos] = await Promise.all([
      this.piezaRepository.find({ where: piezaIds.map((id) => ({ id })) }),
      this.taskTypeRepository.find({ where: tipoIds.map((id) => ({ id })) }),
    ]);

    const piezaMap = new Map(piezas.map((p) => [p.id, p]));
    const tipoTareaMap = new Map(tipos.map((t) => [t.id, t]));

    for (const { piezaId, tipoTareaId } of tareasItems) {
      if (!piezaMap.has(piezaId))
        throw new NotFoundException(`Pieza ${piezaId} no encontrada.`);
      if (!tipoTareaMap.has(tipoTareaId))
        throw new NotFoundException(
          `Tipo de tarea ${tipoTareaId} no encontrado.`,
        );
    }
  }

  private async runCreateTransaction(
    createDto: CreateWorkOrderDto,
    vehicle: Vehiculo,
    sourceQuote: Presupuesto | null,
    defaultStage: Etapa | null,
  ): Promise<OrdenTrabajo> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      if (sourceQuote) {
        await queryRunner.manager
          .createQueryBuilder(Presupuesto, 'p')
          .setLock('pessimistic_write')
          .where('p.id = :id', { id: sourceQuote.id })
          .getOne();
        const alreadyUsed = await queryRunner.manager.count(OrdenTrabajo, {
          where: { presupuesto_id: sourceQuote.id },
        });
        if (alreadyUsed) {
          throw new ConflictException(
            'El presupuesto ya fue utilizado para crear otra orden de trabajo.',
          );
        }
      }

      const newOrder = queryRunner.manager.create(OrdenTrabajo, {
        vehiculo: vehicle,
        descripcion: createDto.descripcion,
        nivel_combustible:
          createDto.nivel_combustible != null
            ? String(createDto.nivel_combustible)
            : null,
        kilometraje: createDto.kilometraje,
        fecha_estimada_entrega: createDto.fecha_estimada_entrega,
        prioridad: createDto.prioridad,
        compania_seguro:
          createDto.compania_seguro ??
          sourceQuote?.compania_seguro ??
          undefined,
        numero_siniestro:
          createDto.numero_siniestro ??
          sourceQuote?.numero_siniestro ??
          undefined,
        es_siniestro:
          createDto.es_siniestro ??
          (createDto.compania_seguro != null
            ? true
            : (sourceQuote?.es_siniestro ?? false)),
        creado_por: createDto.creado_por ?? null,
        presupuesto_id: sourceQuote?.id ?? null,
        elementos_vehiculo: createDto.elementos_vehiculo ?? [],
        elementos_personales: createDto.elementos_personales ?? [],
        ubicacion_actual_id: createDto.ubicacion_actual_id ?? null,
        etapa_actual_id: defaultStage?.id ?? null,
        estado: WorkOrderStatus.RECIBIDO,
      });
      newOrder.tarjeta_verde = createDto.tarjeta_verde ?? null;

      const lastOrder = await queryRunner.manager
        .createQueryBuilder(OrdenTrabajo, 'o')
        .orderBy('o.numero_orden', 'DESC')
        .setLock('pessimistic_write')
        .getOne();
      newOrder.numero_orden = (lastOrder?.numero_orden ?? 0) + 1;

      const savedOrder = await queryRunner.manager.save(newOrder);

      if (sourceQuote) {
        await this.copyFromPresupuesto(sourceQuote, savedOrder, queryRunner);
      }
      if (createDto.repuestosItems?.length) {
        await this.createRepuestosInTransaction(
          createDto.repuestosItems,
          savedOrder.id,
          queryRunner,
        );
      }
      if (createDto.tareasItems?.length) {
        await this.createTareasInTransaction(
          createDto.tareasItems,
          savedOrder.id,
          queryRunner,
        );
      }

      await queryRunner.commitTransaction();
      return savedOrder;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  private async copyFromPresupuesto(
    sourceQuote: Presupuesto,
    savedOrder: OrdenTrabajo,
    qr: QueryRunner,
  ): Promise<void> {
    await qr.manager.update(
      Presupuesto,
      { id: sourceQuote.id },
      { estado: EstadoPresupuesto.APROBADO },
    );

    const tareasPresupuesto = await qr.manager.find(Tarea, {
      where: { presupuesto_id: sourceQuote.id },
    });
    if (!tareasPresupuesto.length) return;

    const tareasOT = tareasPresupuesto.map((t) =>
      qr.manager.create(Tarea, {
        orden_trabajo_id: savedOrder.id,
        presupuesto_id: null,
        tipo_tarea_id: t.tipo_tarea_id,
        pieza_id: t.pieza_id,
        descripcion: t.descripcion,
        operario_id: t.operario_id,
        asignado_por: t.asignado_por,
        estado: EstadoTarea.PENDIENTE,
      }),
    );
    await qr.manager.save(Tarea, tareasOT);
  }

  private async createRepuestosInTransaction(
    items: NonNullable<CreateWorkOrderDto['repuestosItems']>,
    workOrderId: string,
    qr: QueryRunner,
  ): Promise<void> {
    const lastPart = await qr.manager
      .createQueryBuilder(Repuesto, 'r')
      .orderBy('CAST(r.nro_repuesto AS INTEGER)', 'DESC')
      .setLock('pessimistic_write')
      .getOne();

    const nroCounter = lastPart ? parseInt(lastPart.nro_repuesto, 10) : 0;

    const parts = items.map((item, i) =>
      qr.manager.create(Repuesto, {
        orden_trabajo_id: workOrderId,
        presupuesto_id: null,
        nro_repuesto: String(nroCounter + i + 1),
        descripcion: item.descripcion,
        marca: item.marca ?? null,
        cantidad: item.cantidad ?? 1,
        precio_unitario: item.precioUnitario ?? null,
        estado: EstadoRepuesto.EN_TALLER,
        es_bloqueante: false,
        separado: false,
        categoria: item.categoria ?? null,
      }),
    );
    await qr.manager.save(Repuesto, parts);
  }

  private async createTareasInTransaction(
    tareasItems: NonNullable<CreateWorkOrderDto['tareasItems']>,
    workOrderId: string,
    qr: QueryRunner,
  ): Promise<void> {
    const tareas = tareasItems.map(({ piezaId, tipoTareaId }) =>
      qr.manager.create(Tarea, {
        orden_trabajo_id: workOrderId,
        presupuesto_id: null,
        pieza_id: piezaId,
        tipo_tarea_id: tipoTareaId,
        estado: EstadoTarea.PENDIENTE,
      }),
    );
    await qr.manager.save(Tarea, tareas);
  }

  private async notificarIngreso(ordenId: string): Promise<void> {
    try {
      const order = await this.workOrderRepository.findOne({
        where: { id: ordenId },
        relations: ['vehiculo', 'vehiculo.cliente'],
      });
      const cliente = order?.vehiculo?.cliente;
      if (!cliente?.telefono) return;

      const [taller = null] = await this.tallerConfigRepository.find({
        select: ['nombre_empresa'],
        take: 1,
      });
      const tallerName = taller?.nombre_empresa ?? 'el taller';
      const trackingLink = `${this.configService.get('FRONTEND_URL')}/tracking/${ordenId}`;
      const mensaje =
        `¡Hola ${cliente.nombre_completo}! 👋\n` +
        `Nos comunicamos desde *${tallerName}*.\n` +
        `Seguí el estado de tu reparación acá:\n${trackingLink}\n\n` +
        `¡Gracias por confiar en nosotros!`;

      await this.notificationsService.sendWhatsApp(cliente.telefono, mensaje);
    } catch (error) {
      this.logger.error('Error al enviar notificación de ingreso:', error);
    }
  }

  private async notificarCambioEtapa(
    ordenId: string,
    stageName: string,
  ): Promise<void> {
    try {
      const order = await this.workOrderRepository.findOne({
        where: { id: ordenId },
        relations: ['vehiculo', 'vehiculo.cliente'],
      });
      const cliente = order?.vehiculo?.cliente;
      if (!cliente?.telefono) return;

      const [taller = null] = await this.tallerConfigRepository.find({
        select: ['nombre_empresa'],
        take: 1,
      });
      const tallerName = taller?.nombre_empresa ?? 'el taller';
      const vehiculo = order?.vehiculo;
      const descripcionVehiculo = vehiculo
        ? `${vehiculo.marca} ${vehiculo.modelo} (${vehiculo.patente})`
        : 'tu vehículo';
      const trackingLink = `${this.configService.get('FRONTEND_URL')}/tracking/${ordenId}`;

      const mensaje =
        `¡Hola ${cliente.nombre_completo}! 👋\n` +
        `Nos comunicamos desde *${tallerName}*.\n` +
        `Tu vehículo *${descripcionVehiculo}* ha avanzado a la etapa: *${stageName}*. 👨‍🔧\n\n` +
        `Seguí el estado de tu reparación acá:\n${trackingLink}\n\n` +
        `¡Gracias por confiar en nosotros!`;

      await this.notificationsService.sendWhatsApp(cliente.telefono, mensaje);
    } catch (error) {
      this.logger.error(
        'Error al enviar notificación de cambio de etapa:',
        error,
      );
    }
  }

  async changeStage(
    id: string,
    changeStageDto: ChangeStageDto,
    file: Express.Multer.File | undefined,
    user: ActiveUserData,
  ) {
    const order = await this.findOrderForStageChange(id, file);
    await this.validateStageChangePermissions(order, user, file);
    const targetStage = await this.resolveTargetStage(
      changeStageDto,
      order,
      file,
    );

    const previousStageName = order.etapa_actual?.nombre ?? 'Sin etapa';
    const previousUpdatedAt = order.fecha_actualizacion;

    const savedOrder = await this.applyStageChange(
      order,
      targetStage,
      changeStageDto,
      file,
    );

    const hoursInPreviousStage = previousUpdatedAt
      ? parseFloat(
          (
            BusinessHoursUtil.calculateSeconds(previousUpdatedAt, new Date()) /
            3600
          ).toFixed(2),
        )
      : 0;
    void this.timelineService.etapaCambiada(
      { actorId: user.sub, ordenTrabajoId: order.id },
      targetStage.notifica_cliente,
      {
        etapa_anterior: previousStageName,
        etapa_nueva: targetStage.nombre,
        horas_trabajadas: hoursInPreviousStage,
      },
    );

    if (targetStage.notifica_cliente) {
      void this.notificarCambioEtapa(order.id, targetStage.nombre);
    }

    if (file) {
      await this.imageQueue.add(
        'process-image',
        {
          workOrderId: order.id,
          actor: { id: user.sub, name: user.correo, role: user.rol },
          originalName: file.originalname,
          tempFilePath: file.path,
          mimeType: file.mimetype,
        },
        {
          attempts: 3,
          backoff: { type: 'exponential', delay: 5000 },
          removeOnComplete: true,
          removeOnFail: false,
        },
      );
    }

    return savedOrder;
  }

  private async cleanupTempFile(
    file: Express.Multer.File | undefined,
  ): Promise<void> {
    if (!file) return;
    try {
      const { unlink } = await import('fs/promises');
      await unlink(file.path);
    } catch (e) {
      this.logger.warn('Error al limpiar archivo temporal:', e);
    }
  }

  private async findOrderForStageChange(
    id: string,
    file: Express.Multer.File | undefined,
  ): Promise<OrdenTrabajo> {
    const order = await this.workOrderRepository.findOne({
      where: { id },
      relations: [
        'etapa_actual',
        'vehiculo',
        'vehiculo.cliente',
        'ubicacion_actual',
      ],
    });
    if (!order) {
      await this.cleanupTempFile(file);
      throw new NotFoundException('Orden no encontrada');
    }
    return order;
  }

  private async validateStageChangePermissions(
    order: OrdenTrabajo,
    user: ActiveUserData,
    file: Express.Multer.File | undefined,
  ): Promise<void> {
    const isFromBloqueado = order.etapa_actual?.es_bloqueante === true;

    if (isFromBloqueado) {
      if (user.rol === UserRole.ENCARGADO_AREA) {
        await this.cleanupTempFile(file);
        throw new ForbiddenException(
          'Solo el dueño o jefe de taller puede mover una orden bloqueada.',
        );
      }
      return;
    }

    if (
      user.rol === UserRole.ENCARGADO_AREA &&
      order.etapa_actual?.encargado_id !== user.sub
    ) {
      await this.cleanupTempFile(file);
      throw new ForbiddenException(
        'Solo el encargado de la etapa actual puede avanzarla.',
      );
    }

    if (order.etapa_actual_id) {
      const pendingTasks = await this.workOrderTaskRepository
        .createQueryBuilder('t')
        .innerJoin('t.tipo_tarea', 'tt')
        .where('t.orden_trabajo_id = :orderId', { orderId: order.id })
        .andWhere('tt.etapa_id = :etapaId', { etapaId: order.etapa_actual_id })
        .andWhere('t.estado != :estado', { estado: EstadoTarea.COMPLETADA })
        .getCount();
      if (pendingTasks > 0) {
        await this.cleanupTempFile(file);
        throw new BadRequestException(
          `No se puede cambiar la etapa: hay ${pendingTasks} tarea(s) pendientes de aprobación en la etapa actual.`,
        );
      }
    }
  }

  private async resolveTargetStage(
    changeStageDto: ChangeStageDto,
    order: OrdenTrabajo,
    file: Express.Multer.File | undefined,
  ): Promise<Etapa> {
    const targetStage = await this.stageRepository.findOne({
      where: { id: changeStageDto.targetStageId },
    });
    if (!targetStage) {
      await this.cleanupTempFile(file);
      throw new BadRequestException('La etapa destino no existe');
    }
    if (order.etapa_actual && targetStage.orden < order.etapa_actual.orden) {
      await this.cleanupTempFile(file);
      throw new BadRequestException(
        `No se puede retroceder de etapa: "${order.etapa_actual.nombre}" (pos. ${order.etapa_actual.orden}) ` +
          `→ "${targetStage.nombre}" (pos. ${targetStage.orden}). El flujo de etapas es unidireccional.`,
      );
    }
    return targetStage;
  }

  private async applyStageChange(
    order: OrdenTrabajo,
    targetStage: Etapa,
    changeStageDto: ChangeStageDto,
    file: Express.Multer.File | undefined,
  ): Promise<OrdenTrabajo> {
    try {
      order.etapa_actual = targetStage;

      if (
        changeStageDto.locationId &&
        changeStageDto.locationId !== order.ubicacion_actual_id
      ) {
        const location = await this.locationRepository.findOne({
          where: { id: changeStageDto.locationId },
        });
        if (location) order.ubicacion_actual_id = location.id;
      }

      return await this.workOrderRepository.save(order);
    } catch (error) {
      await this.cleanupTempFile(file);
      throw error;
    }
  }

  async getTimeline(id: string) {
    const order = await this.workOrderRepository.findOne({
      where: { id },
    });
    if (!order) throw new NotFoundException('Orden no encontrada');

    const events = await this.timelineService.getByOrdenTrabajo(id);

    const actorIds = [
      ...new Set(events.map((e) => e.actor_id).filter(Boolean)),
    ];
    const actors = actorIds.length
      ? await this.userRepository.find({
          where: { id: In(actorIds) },
          select: ['id', 'nombre_completo'],
        })
      : [];
    const actorMap = new Map(actors.map((a) => [a.id, a.nombre_completo]));

    return events.map((e) => ({
      ...e,
      actor_nombre: actorMap.get(e.actor_id) ?? null,
    }));
  }

  async getKanbanBoard() {
    const stages = await this.stageRepository.find({
      order: { orden: 'ASC' },
    });

    const orders = await this.workOrderRepository.find({
      where: {
        estado: Not(In(TERMINAL_WORK_ORDER_STATUSES)),
      },
      relations: ['vehiculo', 'etapa_actual', 'ubicacion_actual'],
      order: { fecha_actualizacion: 'DESC' },
    });

    const blockingParts = await this.sparePartRepository.find({
      where: {
        es_bloqueante: true,
        estado: Not(EstadoRepuesto.EN_TALLER),
      },
      select: ['orden_trabajo_id'],
    });
    const blockingOrderIds = new Set(
      blockingParts.map((p) => p.orden_trabajo_id),
    );

    const mapCard = (o: OrdenTrabajo) => ({
      id: o.id,
      numero_orden: o.numero_orden,
      patente: o.vehiculo?.patente,
      marca: o.vehiculo?.marca,
      modelo: o.vehiculo?.modelo,
      estado: o.estado,
      prioridad: o.prioridad,
      es_siniestro: o.es_siniestro,
      nivel_combustible: o.nivel_combustible,
      fecha_estimada_entrega: o.fecha_estimada_entrega,
      fecha_actualizacion: o.fecha_actualizacion,
      ubicacion_actual: o.ubicacion_actual
        ? { id: o.ubicacion_actual.id, nombre: o.ubicacion_actual.nombre }
        : null,
      tiene_repuestos_bloqueantes: blockingOrderIds.has(o.id),
    });

    const kanban = stages.map((stage) => ({
      id: stage.id,
      name: stage.nombre,
      color: stage.color,
      order: stage.orden,
      workOrders: orders
        .filter((o) => o.etapa_actual_id === stage.id)
        .map(mapCard),
    }));

    return kanban;
  }

  async uploadEvidence(
    id: string,
    file: Express.Multer.File,
    user: ActiveUserData,
    taskId?: string,
  ) {
    const order = await this.workOrderRepository.findOne({
      where: { id },
      relations: ['etapa_actual'],
    });

    if (!order) {
      await this.cleanupTempFile(file);
      throw new NotFoundException('Orden no encontrada');
    }

    if (taskId) {
      const task = await this.workOrderTaskRepository.findOne({
        where: { id: taskId, orden_trabajo_id: order.id },
      });
      if (!task) {
        await this.cleanupTempFile(file);
        throw new NotFoundException('Tarea no encontrada en esta orden.');
      }
    }

    await this.imageQueue.add(
      'process-image',
      {
        workOrderId: order.id,
        actor: { id: user.sub, name: user.correo, role: user.rol },
        originalName: file.originalname,
        tempFilePath: file.path,
        mimeType: file.mimetype,
        taskId: taskId ?? null,
      },
      {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 5000,
        },
        removeOnComplete: true,
        removeOnFail: false,
      },
    );
    return {
      message: 'Foto recibida. Se está procesando en segundo plano.',
      status: 'processing',
    };
  }

  async getPublicTracking(id: string) {
    const order = await this.workOrderRepository.findOne({
      where: { id },
      relations: ['vehiculo', 'etapa_actual'],
      select: {
        id: true,
        estado: true,
        fecha_creacion: true,
        fecha_estimada_entrega: true,
        etapa_actual: { nombre: true, orden: true, color: true },
        vehiculo: {
          marca: true,
          modelo: true,
          anio: true,
          color: true,
          patente: true,
        },
      },
    });

    if (!order) throw new NotFoundException('Orden no encontrada');

    const timeline = await this.timelineService.getByOrdenTrabajo(id);
    const etapas = timeline
      .filter((e) => e.tipo_evento === TipoEvento.ETAPA_CAMBIADA)
      .map((e) => ({
        nombre: e.metadata?.etapa_nueva ?? null,
        fecha: e.created_at,
      }));

    return {
      vehiculo: order.vehiculo,
      estado: order.estado,
      etapa_actual: order.etapa_actual,
      fecha_ingreso: order.fecha_creacion,
      fecha_estimada_entrega: order.fecha_estimada_entrega ?? null,
      etapas,
    };
  }

  async changeStatus(
    id: string,
    dto: UpdateWorkOrderStatusDto,
    user: ActiveUserData,
  ): Promise<OrdenTrabajo> {
    const order = await this.workOrderRepository.findOne({
      where: { id },
    });
    if (!order) throw new NotFoundException('Orden no encontrada');

    if (order.estado !== null && this.TERMINAL_STATUSES.has(order.estado)) {
      throw new BadRequestException(
        'Esta orden ya está en un estado terminal y no puede ser modificada.',
      );
    }

    if (dto.status === WorkOrderStatus.CANCELADO) {
      if (![UserRole.DUEÑO, UserRole.ADMINISTRADOR].includes(user.rol)) {
        throw new ForbiddenException(
          'Solo el dueño o administrador pueden cancelar una orden.',
        );
      }
    } else if (order.estado !== null) {
      const allowed = this.VALID_TRANSITIONS[order.estado] ?? [];
      if (!allowed.includes(dto.status)) {
        throw new BadRequestException(
          `Transición inválida: no se puede pasar de "${order.estado}" a "${dto.status}".`,
        );
      }
    }

    if (
      order.estado === WorkOrderStatus.EN_REPARACION &&
      dto.status === WorkOrderStatus.BLOQUEADO
    ) {
      if (!dto.notes?.trim()) {
        throw new BadRequestException('Debe indicar el motivo.');
      }
    }

    if (
      order.estado === WorkOrderStatus.BLOQUEADO &&
      dto.status === WorkOrderStatus.EN_REPARACION
    ) {
      const blockingParts = await this.sparePartRepository.find({
        where: { orden_trabajo_id: order.id, es_bloqueante: true },
      });
      const pendingBlocking = blockingParts.filter(
        (p) => p.estado !== EstadoRepuesto.EN_TALLER,
      );
      if (pendingBlocking.length > 0) {
        throw new BadRequestException(
          `Hay repuestos bloqueantes no disponibles aún.`,
        );
      }
    }

    order.estado = dto.status;

    if (
      dto.status === WorkOrderStatus.EN_REPARACION &&
      order.etapa_actual_id === null
    ) {
      const defaultStage = await this.stageRepository.findOne({
        where: { es_predeterminada: true },
      });
      if (!defaultStage)
        throw new BadRequestException(
          'No hay una etapa predeterminada configurada.',
        );
      order.etapa_actual_id = defaultStage.id;
    }

    if (this.TERMINAL_STATUSES.has(dto.status)) {
      order.fecha_finalizacion = new Date();
    }

    const savedOrder = await this.workOrderRepository.save(order);

    if (dto.status === WorkOrderStatus.CANCELADO) {
      void this.timelineService.ordenCancelada(
        { actorId: user.sub, ordenTrabajoId: order.id },
        { motivo: dto.notes ?? undefined },
      );
    } else if (dto.status === WorkOrderStatus.BLOQUEADO) {
      void this.timelineService.ordenBloqueada(
        { actorId: user.sub, ordenTrabajoId: order.id },
        { motivo: dto.notes! },
      );
    }

    return savedOrder;
  }

  async closeOrder(id: string, user: ActiveUserData) {
    const order = await this.workOrderRepository.findOne({
      where: { id },
      relations: ['vehiculo', 'vehiculo.cliente'],
    });

    if (!order) throw new NotFoundException('Orden no encontrada');

    if (order.fecha_finalizacion)
      throw new BadRequestException('Esta orden ya fue finalizada');

    if (order.estado !== WorkOrderStatus.LISTO_PARA_ENTREGA) {
      throw new BadRequestException(
        'La orden debe tener la inspección final aprobada antes de finalizarse.',
      );
    }

    const openTasks = await this.workOrderTaskRepository.find({
      where: {
        orden_trabajo_id: id,
        estado: In([
          EstadoTarea.PENDIENTE,
          EstadoTarea.EN_PROGRESO,
          EstadoTarea.EN_REVISION,
          EstadoTarea.RECHAZADA,
        ]),
      },
      select: ['id', 'descripcion', 'estado'],
    });

    if (openTasks.length > 0) {
      throw new BadRequestException(`Hay tareas sin completar.`);
    }

    const now = new Date();

    order.estado = WorkOrderStatus.FINALIZADO;
    order.fecha_finalizacion = now;
    await this.workOrderRepository.save(order);

    void this.timelineService.ordenFinalizada(
      { actorId: user.sub, ordenTrabajoId: order.id },
      { numero_orden: order.numero_orden ?? null },
    );

    return order;
  }

  async findAll(filters: GetWorkOrdersDto) {
    const query = this.workOrderRepository
      .createQueryBuilder('order')
      .leftJoinAndSelect('order.vehiculo', 'vehicle')
      .leftJoinAndSelect('vehicle.cliente', 'client')
      .leftJoinAndSelect('order.etapa_actual', 'stage')
      .leftJoinAndSelect('order.creadoPor', 'receivedBy')
      .orderBy(
        `CASE order.prioridad WHEN 'alta' THEN 0 WHEN 'media' THEN 1 WHEN 'baja' THEN 2 END`,
        'ASC',
      )
      .addOrderBy('order.fecha_actualizacion', 'DESC');

    if (filters.status === WorkOrderFilterStatus.ACTIVE) {
      query.andWhere('order.fecha_finalizacion IS NULL');
    } else if (filters.status === WorkOrderFilterStatus.COMPLETED) {
      query.andWhere('order.fecha_finalizacion IS NOT NULL');
    }
    if (filters.search) {
      const searchTerm = `%${filters.search}%`;

      query.andWhere(
        new Brackets((qb) => {
          qb.where('vehicle.patente ILIKE :search', { search: searchTerm })
            .orWhere('vehicle.marca ILIKE :search', { search: searchTerm })
            .orWhere('vehicle.modelo ILIKE :search', { search: searchTerm })
            .orWhere('client.nombre_completo ILIKE :search', {
              search: searchTerm,
            });
        }),
      );
    }

    return query.getMany();
  }

  async findOne(id: string) {
    const order = await this.workOrderRepository.findOne({
      where: { id },
      relations: ['vehiculo', 'vehiculo.cliente', 'etapa_actual', 'creadoPor'],
    });

    if (!order) throw new NotFoundException('Orden no encontrada');

    return order;
  }

  async findOneForAdminSheet(id: string): Promise<{
    order: OrdenTrabajo;
    taller: TallerConfig | null;
    spareParts: Repuesto[];
    sections: {
      name: string;
      parts: { name: string; taskTypeNames: Set<string> }[];
    }[];
    taskTypes: { id: string; name: string }[];
  }> {
    const [order, spareParts, tareas, configSections, taskTypes] =
      await Promise.all([
        this.workOrderRepository.findOne({
          where: { id },
          relations: ['vehiculo', 'vehiculo.cliente', 'creadoPor'],
        }),
        this.sparePartRepository.find({
          where: { orden_trabajo_id: id },
        }),
        this.workOrderTaskRepository.find({
          where: { orden_trabajo_id: id },
          relations: ['pieza', 'pieza.seccion', 'tipo_tarea'],
        }),
        this.vehicleSectionRepository.find({
          order: { orden: 'ASC' },
        }),
        this.taskTypeRepository.find({
          order: { orden: 'ASC' },
        }),
      ]);

    const [taller = null] = await this.tallerConfigRepository.find({ take: 1 });

    if (!order) {
      throw new NotFoundException(`La orden de trabajo no existe.`);
    }

    const tareasConPieza = tareas.filter((t) => t.pieza_id && t.pieza);

    let sections: {
      name: string;
      parts: { name: string; taskTypeNames: Set<string> }[];
    }[];

    if (tareasConPieza.length > 0) {
      const sectionOrderMap = new Map<string, number>(
        configSections.map((s) => [s.id, s.orden]),
      );

      const sectionMap = new Map<
        string,
        { name: string; order: number; parts: Map<string, Set<string>> }
      >();

      for (const tarea of tareasConPieza) {
        const seccion = tarea.pieza!.seccion;
        const key = seccion?.id ?? tarea.pieza!.seccion_id;
        if (!sectionMap.has(key)) {
          sectionMap.set(key, {
            name: seccion?.nombre ?? key,
            order: sectionOrderMap.get(key) ?? 9999,
            parts: new Map(),
          });
        }
        const sec = sectionMap.get(key)!;
        const partName = tarea.pieza!.nombre;
        if (!sec.parts.has(partName)) {
          sec.parts.set(partName, new Set());
        }
        if (tarea.tipo_tarea) {
          sec.parts.get(partName)!.add(tarea.tipo_tarea.nombre);
        }
      }

      sections = [...sectionMap.values()]
        .sort((a, b) => a.order - b.order)
        .map((sec) => ({
          name: sec.name,
          parts: [...sec.parts.entries()].map(([name, taskTypeNames]) => ({
            name,
            taskTypeNames,
          })),
        }));
    } else {
      sections = configSections.map((s) => ({
        name: s.nombre,
        parts: [],
      }));
    }

    return {
      order,
      taller,
      spareParts,
      sections,
      taskTypes: taskTypes.map((t) => ({ id: t.id, name: t.nombre })),
    };
  }

  async updateOrder(id: string, dto: UpdateWorkOrderDto) {
    const order = await this.workOrderRepository.findOne({ where: { id } });
    if (!order) throw new NotFoundException('Orden no encontrada');

    if (
      order.fecha_finalizacion ||
      (order.estado !== null && this.TERMINAL_STATUSES.has(order.estado))
    ) {
      throw new BadRequestException(
        'No se puede editar una orden finalizada o cancelada.',
      );
    }

    this.validateUpdatePayload(order, dto);
    this.applyUpdateScalarFields(order, dto);
    await this.resolveUpdateRelations(order, dto);

    return this.workOrderRepository.save(order);
  }

  private validateUpdatePayload(
    order: OrdenTrabajo,
    dto: UpdateWorkOrderDto,
  ): void {
    if (dto.fecha_estimada_entrega !== undefined) {
      const deliveryDate = new Date(dto.fecha_estimada_entrega);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (deliveryDate < today) {
        throw new BadRequestException(
          'La fecha estimada de entrega debe ser igual o posterior a hoy.',
        );
      }
    }

    if (dto.kilometraje !== undefined && order.kilometraje != null) {
      if (dto.kilometraje < order.kilometraje) {
        throw new BadRequestException(
          `El kilometraje no puede ser menor al ya registrado (${order.kilometraje} km).`,
        );
      }
    }
  }

  private applyUpdateScalarFields(
    order: OrdenTrabajo,
    dto: UpdateWorkOrderDto,
  ): void {
    const set = <K extends keyof OrdenTrabajo>(
      key: K,
      value: OrdenTrabajo[K] | undefined,
    ) => {
      if (value !== undefined) order[key] = value;
    };

    set('descripcion', dto.descripcion);
    set(
      'nivel_combustible',
      dto.nivel_combustible != null ? String(dto.nivel_combustible) : undefined,
    );
    set('kilometraje', dto.kilometraje);
    set(
      'fecha_estimada_entrega',
      dto.fecha_estimada_entrega
        ? new Date(dto.fecha_estimada_entrega)
        : undefined,
    );
    set('prioridad', dto.prioridad);
    set('es_siniestro', dto.es_siniestro);
    set('compania_seguro', dto.compania_seguro);
    set('numero_siniestro', dto.numero_siniestro);
    set('elementos_vehiculo', dto.elementos_vehiculo);
    set('elementos_personales', dto.elementos_personales);
    set('vehiculo_lavado', dto.vehiculo_lavado);
    set('tarjeta_verde', dto.tarjeta_verde);
  }

  private async resolveUpdateRelations(
    order: OrdenTrabajo,
    dto: UpdateWorkOrderDto,
  ): Promise<void> {
    if (dto.ubicacion_actual_id !== undefined) {
      const location = await this.locationRepository.findOne({
        where: { id: dto.ubicacion_actual_id },
      });
      if (!location)
        throw new NotFoundException('La ubicación indicada no existe.');
      order.ubicacion_actual_id = dto.ubicacion_actual_id;
    }

    if (dto.creado_por !== undefined) {
      const receiver = await this.userRepository.findOne({
        where: { id: dto.creado_por, activo: true },
        select: ['id', 'rol'],
      });
      if (
        !receiver ||
        (receiver.rol !== UserRole.DUEÑO &&
          receiver.rol !== UserRole.ADMINISTRADOR)
      ) {
        throw new BadRequestException(
          'El usuario recibidor no existe o esta inactivo.',
        );
      }
      order.creado_por = dto.creado_por;
    }
  }

  async updateVehicleLocation(
    id: string,
    locationId: string,
  ): Promise<OrdenTrabajo> {
    const order = await this.workOrderRepository.findOne({
      where: { id },
      relations: ['ubicacion_actual'],
    });

    if (!order) throw new NotFoundException('Orden no encontrada');
    if (
      order.fecha_finalizacion ||
      (order.estado !== null && this.TERMINAL_STATUSES.has(order.estado))
    ) {
      throw new BadRequestException(
        'Esta orden ya fue finalizada o cancelada.',
      );
    }

    const location = await this.locationRepository.findOne({
      where: { id: locationId },
    });

    if (!location)
      throw new NotFoundException('Ubicación no encontrada o inactiva');

    if (order.ubicacion_actual_id === locationId) return order;

    order.ubicacion_actual_id = locationId;
    const savedOrder = await this.workOrderRepository.save(order);

    return savedOrder;
  }

  async delete(id: string): Promise<void> {
    const order = await this.workOrderRepository.findOne({
      where: { id },
    });

    if (!order) throw new NotFoundException('Orden no encontrada.');

    if (!order.estado || order.estado !== WorkOrderStatus.RECIBIDO) {
      throw new BadRequestException(
        'No se puede eliminar una orden con estado diferente a RECIBIDO',
      );
    }

    await this.workOrderRepository.delete({ id });
    await this.timelineService.deleteByOrdenTrabajo(id);
  }
}
