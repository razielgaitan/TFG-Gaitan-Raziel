import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Turno } from '../../domain/entities/turno.entity';
import { EstadoTurno } from '../../domain/enums/estado-turno.enum';
import { CreateTurnoDto } from '../../dto/create-turno.dto';
import { UpdateTurnoDto } from '../../dto/update-turno.dto';
import { QueryTurnosDto } from '../../dto/query-turnos.dto';
import { CancelTurnoDto } from '../../dto/cancel-turno.dto';
import type { ActiveUserData } from 'src/modules/iam/interfaces/active-user-data.interface';
import { TimelineService } from '../../../timeline/application/services/timeline.service';
import { TallerConfig } from '../../../iam/domain/entities/taller-config.entity';
import { BusinessHoursUtil } from 'src/common/utils/business-hours.util';
import { NotificationsService } from '../../../notifications/application/services/notifications.service';

@Injectable()
export class TurnosService {
  private readonly logger = new Logger(TurnosService.name);

  constructor(
    @InjectRepository(Turno)
    private readonly turnoRepository: Repository<Turno>,
    @InjectRepository(TallerConfig)
    private readonly tallerConfigRepository: Repository<TallerConfig>,
    private readonly timelineService: TimelineService,
    private readonly notificationsService: NotificationsService,
  ) {}

  private async validateHora(fecha: string, hora: string): Promise<void> {
    const [tallerConfig] = await this.tallerConfigRepository.find({ take: 1 });
    const cfg = tallerConfig?.config ?? {};

    const [h, m] = hora.split(':').map(Number);
    const date = new Date(`${fecha}T00:00:00`);
    date.setHours(h, m, 0, 0);

    const inRange = BusinessHoursUtil.isWithinBusinessHours(date, {
      workDayStart: cfg.workDayStart,
      workDayEnd: cfg.workDayEnd,
      workingDays: cfg.workingDays,
    });

    if (!inRange) {
      const start = cfg.workDayStart ?? 8;
      const end = cfg.workDayEnd ?? 18;
      throw new BadRequestException(
        `La hora ${hora} está fuera del horario de atención (${String(start).padStart(2, '0')}:00 – ${String(end).padStart(2, '0')}:00).`,
      );
    }
  }

  async create(dto: CreateTurnoDto, user: ActiveUserData): Promise<Turno> {
    const today = new Date().toISOString().slice(0, 10);
    if (dto.fecha < today)
      throw new BadRequestException(
        'No se puede agendar un turno en una fecha que ya pasó.',
      );

    const turnoActivoExistente = await this.turnoRepository
      .createQueryBuilder('t')
      .where('t.vehiculo_id = :vehiculoId', { vehiculoId: dto.vehiculo_id })
      .andWhere('t.estado = :estado', { estado: EstadoTurno.CONFIRMADO })
      .andWhere('t.fecha >= CURRENT_DATE')
      .getOne();

    if (turnoActivoExistente)
      throw new ConflictException(
        'El vehículo ya tiene un turno activo. Cancelá el turno existente antes de agendar uno nuevo.',
      );

    if (dto.hora) await this.validateHora(dto.fecha, dto.hora);

    const turno = this.turnoRepository.create({
      fecha: dto.fecha as unknown as Date,
      hora: dto.hora,
      observaciones: dto.observaciones ?? null,
      prioridad: dto.prioridad,
      tipo: dto.tipo,
      estado: EstadoTurno.CONFIRMADO,
      vehiculo_id: dto.vehiculo_id,
    });

    const saved = await this.turnoRepository.save(turno);

    void this.timelineService.turnoAgendado(
      { actorId: user.sub, turnoId: saved.id },
      {
        fecha: String(saved.fecha),
        hora: saved.hora ?? undefined,
        tipo: saved.tipo,
      },
    );

    void this.notificarTurnoAgendado(saved.id);

    return saved;
  }

  private async notificarTurnoAgendado(turnoId: string): Promise<void> {
    try {
      const turno = await this.turnoRepository.findOne({
        where: { id: turnoId },
        relations: ['vehiculo', 'vehiculo.cliente'],
      });
      const cliente = turno?.vehiculo?.cliente;
      if (!cliente?.telefono) return;

      const [taller = null] = await this.tallerConfigRepository.find({
        select: ['nombre_empresa', 'direccion', 'config'],
        take: 1,
      });
      const nombreTaller = taller?.nombre_empresa ?? 'el taller';
      const direccion = taller?.direccion ?? '';
      const vehiculo = turno?.vehiculo;
      const descripcionVehiculo = vehiculo
        ? `${vehiculo.marca} ${vehiculo.modelo} (${vehiculo.patente})`
        : 'tu vehículo';

      const fecha = new Date(`${String(turno!.fecha)}T00:00:00`);
      const fechaStr = fecha.toLocaleDateString('es-AR', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
      });
      const horaStr = turno!.hora ? ` a las *${turno!.hora} hs*` : '';

      const mensaje =
        `¡Hola ${cliente.nombre_completo}! 🚗\n` +
        `Tu turno en *${nombreTaller}* está confirmado para el *${fechaStr}*${horaStr}.\n\n` +
        (direccion ? `Te esperamos en: ${direccion}\n\n` : '') +
        `Recordá traer tu vehículo *${descripcionVehiculo}*. ¡Cualquier duda, escribinos!`;

      await this.notificationsService.sendWhatsApp(cliente.telefono, mensaje);
    } catch (error) {
      this.logger.error(
        'Error al enviar notificación de turno agendado:',
        error,
      );
    }
  }

  async findAll(query: QueryTurnosDto) {
    const { estado, tipo, desde, hasta, page = 1, limit = 200 } = query;

    const qb = this.turnoRepository
      .createQueryBuilder('turno')
      .leftJoinAndSelect('turno.vehiculo', 'vehiculo')
      .leftJoinAndSelect('vehiculo.cliente', 'cliente');

    if (estado) qb.andWhere('turno.estado = :estado', { estado });
    if (tipo) qb.andWhere('turno.tipo = :tipo', { tipo });
    if (desde) qb.andWhere('turno.fecha >= :desde', { desde });
    if (hasta) qb.andWhere('turno.fecha <= :hasta', { hasta });

    qb.orderBy('turno.fecha', 'ASC').addOrderBy('turno.hora', 'ASC');
    qb.skip((page - 1) * limit).take(limit);

    const [data, total] = await qb.getManyAndCount();
    return { data, total, page, limit };
  }

  async findOne(id: string): Promise<Turno> {
    const turno = await this.turnoRepository.findOne({
      where: { id },
      relations: ['vehiculo', 'vehiculo.cliente'],
    });
    if (!turno) throw new NotFoundException('Turno no encontrado');
    return turno;
  }

  async update(id: string, dto: UpdateTurnoDto): Promise<Turno> {
    const turno = await this.turnoRepository.findOne({ where: { id } });
    if (!turno) throw new NotFoundException('Turno no encontrado');
    if (turno.estado === EstadoTurno.CANCELADO)
      throw new ConflictException('No se puede modificar un turno cancelado.');

    const today = new Date().toISOString().slice(0, 10);

    if (dto.fecha !== undefined && dto.fecha < today)
      throw new BadRequestException(
        'No se puede mover un turno a una fecha que ya pasó.',
      );

    const fechaTurno =
      turno.fecha instanceof Date
        ? turno.fecha.toISOString().slice(0, 10)
        : String(turno.fecha);
    if (fechaTurno < today)
      throw new ConflictException(
        'No se puede modificar un turno que ya pasó.',
      );

    if (dto.fecha !== undefined) turno.fecha = dto.fecha as unknown as Date;

    const horaFinal = dto.hora !== undefined ? dto.hora : turno.hora;
    if ((dto.fecha !== undefined || dto.hora !== undefined) && horaFinal) {
      const fechaBase =
        dto.fecha ??
        (turno.fecha instanceof Date
          ? turno.fecha.toISOString().slice(0, 10)
          : String(turno.fecha));
      await this.validateHora(fechaBase, horaFinal);
    }
    if (dto.hora !== undefined) turno.hora = dto.hora;
    if (dto.observaciones !== undefined)
      turno.observaciones = dto.observaciones ?? null;
    if (dto.prioridad !== undefined) turno.prioridad = dto.prioridad;
    if (dto.tipo !== undefined) turno.tipo = dto.tipo;

    return this.turnoRepository.save(turno);
  }

  async cancel(id: string, dto: CancelTurnoDto): Promise<Turno> {
    const turno = await this.turnoRepository.findOne({ where: { id } });
    if (!turno) throw new NotFoundException('Turno no encontrado');
    if (turno.estado === EstadoTurno.CANCELADO)
      throw new ConflictException('El turno ya está cancelado.');

    turno.estado = EstadoTurno.CANCELADO;
    turno.fecha_cancelacion = new Date();
    if (dto.observaciones) turno.observaciones = dto.observaciones;
    return this.turnoRepository.save(turno);
  }

  async remove(id: string): Promise<void> {
    const turno = await this.turnoRepository.findOne({ where: { id } });
    if (!turno) throw new NotFoundException('Turno no encontrado');
    await this.turnoRepository.remove(turno);
  }
}
