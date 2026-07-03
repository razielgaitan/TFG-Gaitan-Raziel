import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { InspeccionFinal } from '../../domain/entities/inspeccion-final.entity';
import { PuntoInspeccion } from '../../domain/entities/punto-inspeccion.entity';
import { OrdenTrabajo } from '../../domain/entities/orden-trabajo.entity';
import { Tarea } from '../../domain/entities/tarea.entity';
import { PuntoInspeccionConfig } from 'src/modules/settings/domain/entities/punto-inspeccion-config.entity';
import { TallerConfig } from 'src/modules/iam/domain/entities/taller-config.entity';
import { ResultadoPunto } from '../../domain/enums/resultado-punto.enum';
import { WorkOrderStatus } from '../../domain/enums/work-order-status.enum';
import { EstadoTarea } from '../../domain/enums/estado-tarea.enum';
import { ActiveUserData } from 'src/modules/iam/interfaces/active-user-data.interface';
import { UserRole } from 'src/modules/iam/domain/enums/user-role.enum';
import { ResolveInspectionPointDto } from '../../dto/resolve-inspection-point.dto';
import { NotificationsService } from 'src/modules/notifications/application/services/notifications.service';

@Injectable()
export class InspeccionService {
  private readonly logger = new Logger(InspeccionService.name);

  constructor(
    @InjectRepository(InspeccionFinal)
    private readonly inspeccionRepository: Repository<InspeccionFinal>,
    @InjectRepository(PuntoInspeccion)
    private readonly puntoRepository: Repository<PuntoInspeccion>,
    @InjectRepository(PuntoInspeccionConfig)
    private readonly configRepository: Repository<PuntoInspeccionConfig>,
    @InjectRepository(OrdenTrabajo)
    private readonly ordenRepository: Repository<OrdenTrabajo>,
    @InjectRepository(Tarea)
    private readonly tareaRepository: Repository<Tarea>,
    @InjectRepository(TallerConfig)
    private readonly tallerConfigRepository: Repository<TallerConfig>,
    private readonly notificationsService: NotificationsService,
  ) {}

  async getOrCreate(ordenTrabajoId: string): Promise<InspeccionFinal> {
    const existing = await this.inspeccionRepository.findOne({
      where: { orden_trabajo_id: ordenTrabajoId },
    });
    if (existing) return existing;

    const inspeccion = this.inspeccionRepository.create({
      orden_trabajo_id: ordenTrabajoId,
      completada: false,
    });
    return this.inspeccionRepository.save(inspeccion);
  }

  async getByWorkOrder(ordenTrabajoId: string) {
    const inspeccion = await this.getOrCreate(ordenTrabajoId);

    const [configs, resultados] = await Promise.all([
      this.configRepository.find({
        where: { activo: true },
        order: { orden: 'ASC', fecha_creacion: 'ASC' },
      }),
      this.puntoRepository.find({
        where: { inspeccion_id: inspeccion.id },
      }),
    ]);

    const puntos = configs.map((cfg) => {
      const resultado = resultados.find((r) => r.config_id === cfg.id);
      return {
        config_id: cfg.id,
        descripcion: cfg.descripcion,
        orden: cfg.orden,
        resultado: resultado?.resultado ?? 'PENDIENTE',
        nota: resultado?.nota ?? null,
        resuelto_por_id: resultado?.resuelto_por_id ?? null,
        fecha_resolucion: resultado?.fecha_resolucion ?? null,
      };
    });

    return {
      id: inspeccion.id,
      orden_trabajo_id: inspeccion.orden_trabajo_id,
      completada: inspeccion.completada,
      completada_por_id: inspeccion.completada_por_id,
      fecha_completada: inspeccion.fecha_completada,
      fecha_creacion: inspeccion.fecha_creacion,
      puntos,
    };
  }

  async resolvePoint(
    caller: ActiveUserData,
    ordenTrabajoId: string,
    configId: string,
    dto: ResolveInspectionPointDto,
  ): Promise<PuntoInspeccion> {
    if (caller.rol !== UserRole.DUEÑO && caller.rol !== UserRole.JEFE_TALLER) {
      throw new ForbiddenException(
        'Solo el dueño o jefe de taller puede resolver puntos de inspección.',
      );
    }

    const config = await this.configRepository.findOne({
      where: { id: configId, activo: true },
    });
    if (!config) {
      throw new BadRequestException(
        'Punto de inspección no encontrado o inactivo.',
      );
    }

    const inspeccion = await this.inspeccionRepository.findOne({
      where: { orden_trabajo_id: ordenTrabajoId },
    });
    if (!inspeccion) {
      throw new NotFoundException(
        'Inspección final no encontrada para esta orden.',
      );
    }

    let punto = await this.puntoRepository.findOne({
      where: { inspeccion_id: inspeccion.id, config_id: configId },
    });

    if (!punto) {
      punto = this.puntoRepository.create({
        inspeccion_id: inspeccion.id,
        config_id: configId,
      });
    }

    punto.resultado = dto.resultado;
    punto.nota = dto.nota?.trim() ?? null;
    punto.resuelto_por_id = caller.sub;
    punto.fecha_resolucion = new Date();
    await this.puntoRepository.save(punto);

    const activeConfigCount = await this.configRepository.count({
      where: { activo: true },
    });
    const resolvedCount = await this.puntoRepository.count({
      where: {
        inspeccion_id: inspeccion.id,
        resultado: In([ResultadoPunto.APROBADO, ResultadoPunto.NO_APLICA]),
      },
    });

    const completada = resolvedCount === activeConfigCount;

    if (completada && !inspeccion.completada) {
      const openTasks = await this.tareaRepository.count({
        where: {
          orden_trabajo_id: ordenTrabajoId,
          estado: In([
            EstadoTarea.PENDIENTE,
            EstadoTarea.EN_PROGRESO,
            EstadoTarea.EN_REVISION,
            EstadoTarea.RECHAZADA,
          ]),
        },
      });
      if (openTasks > 0) {
        throw new BadRequestException(
          `La inspección está completa pero hay ${openTasks} tarea(s) sin terminar. Completá todas las tareas antes de aprobar la inspección.`,
        );
      }

      inspeccion.completada = true;
      inspeccion.completada_por_id = caller.sub;
      inspeccion.fecha_completada = new Date();
      await this.inspeccionRepository.save(inspeccion);

      const orden = await this.ordenRepository.findOne({
        where: { id: ordenTrabajoId },
        relations: ['vehiculo', 'vehiculo.cliente'],
      });
      if (orden) {
        orden.estado = WorkOrderStatus.LISTO_PARA_ENTREGA;
        await this.ordenRepository.save(orden);
        void this.notificarListoParaRetiro(orden);
      }
    } else if (!completada && inspeccion.completada) {
      inspeccion.completada = false;
      inspeccion.completada_por_id = null;
      inspeccion.fecha_completada = null;
      await this.inspeccionRepository.save(inspeccion);
    }

    return punto;
  }

  private async notificarListoParaRetiro(orden: OrdenTrabajo): Promise<void> {
    try {
      const cliente = orden.vehiculo?.cliente;
      if (!cliente?.telefono) return;

      const [taller = null] = await this.tallerConfigRepository.find({
        select: ['nombre_empresa', 'config'],
        take: 1,
      });

      const nombreTaller = taller?.nombre_empresa ?? 'el taller';
      const horario =
        taller?.config?.workingHours ?? 'en nuestros horarios habituales';
      const vehiculo = orden.vehiculo;
      const descripcionVehiculo = vehiculo
        ? `${vehiculo.marca} ${vehiculo.modelo} (${vehiculo.patente})`
        : 'tu vehículo';

      const mensaje =
        `Hola ${cliente.nombre_completo}! Tu ${descripcionVehiculo} ya está listo para retirar en ${nombreTaller}. ` +
        `Podés pasar ${horario}. ¡Gracias por elegirnos!`;

      await this.notificationsService.sendWhatsApp(cliente.telefono, mensaje);
    } catch (error) {
      this.logger.error(
        'Error al enviar notificación de listo para retiro:',
        error,
      );
    }
  }
}
