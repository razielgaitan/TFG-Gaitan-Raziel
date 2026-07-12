import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { TimelineService } from '../../../timeline/application/services/timeline.service';
import { Presupuesto } from '../../domain/entities/presupuesto.entity';
import { EstadoPresupuesto } from '../../domain/enums/estado-presupuesto.enum';
import { CreateQuoteDto } from '../../dto/create-quote.dto';
import { UpdateQuoteDto } from '../../dto/update-quote.dto';
import {
  QueryQuotesDto,
  QuotesSortBy,
  SortOrder,
} from '../../dto/query-quotes.dto';
import { UpdateQuoteStatusDto } from '../../dto/update-quote-status.dto';
import { ActiveUserData } from 'src/modules/iam/interfaces/active-user-data.interface';
import { Vehiculo } from 'src/modules/vehicles/domain/entities/vehiculo.entity';
import { Usuario } from 'src/modules/iam/domain/entities/usuario.entity';
import { UserRole } from 'src/modules/iam/domain/enums/user-role.enum';
import { Repuesto } from 'src/modules/spare-parts/domain/entities/repuesto.entity';
import { EstadoRepuesto } from 'src/modules/spare-parts/domain/enums/part-status.enum';
import { OrdenTrabajo } from 'src/modules/work-orders/domain/entities/orden-trabajo.entity';
import { TipoTarea } from 'src/modules/settings/domain/entities/tipo-tarea.entity';
import { SeccionVehiculo } from 'src/modules/settings/domain/entities/seccion-vehiculo.entity';
import { QuoteFotosService } from './quote-fotos.service';

const ALLOWED_TRANSITIONS: Record<EstadoPresupuesto, EstadoPresupuesto[]> = {
  [EstadoPresupuesto.BORRADOR]: [
    EstadoPresupuesto.APROBADO,
    EstadoPresupuesto.RECHAZADO,
  ],
  [EstadoPresupuesto.APROBADO]: [EstadoPresupuesto.BORRADOR],
  [EstadoPresupuesto.RECHAZADO]: [],
};

@Injectable()
export class QuotesService {
  constructor(
    @InjectRepository(Presupuesto)
    private readonly presupuestoRepository: Repository<Presupuesto>,
    @InjectRepository(Vehiculo)
    private readonly vehicleRepository: Repository<Vehiculo>,
    @InjectRepository(Usuario)
    private readonly userRepository: Repository<Usuario>,
    @InjectRepository(Repuesto)
    private readonly repuestoRepository: Repository<Repuesto>,
    @InjectRepository(TipoTarea)
    private readonly tipoTareaRepository: Repository<TipoTarea>,
    @InjectRepository(SeccionVehiculo)
    private readonly seccionVehiculoRepository: Repository<SeccionVehiculo>,
    private readonly dataSource: DataSource,
    private readonly timelineService: TimelineService,
    private readonly fotosService: QuoteFotosService,
  ) {}

  async create(
    dto: CreateQuoteDto,
    user: ActiveUserData,
  ): Promise<Presupuesto> {
    let vehiculoId: string;

    if (dto.ordenTrabajoId) {
      const ot = await this.dataSource.getRepository(OrdenTrabajo).findOne({
        where: { id: dto.ordenTrabajoId },
        select: { id: true, vehiculo_id: true, presupuesto_id: true },
      });
      if (!ot) throw new NotFoundException('La orden de trabajo no existe.');
      if (ot.presupuesto_id)
        throw new BadRequestException(
          'Esta orden de trabajo ya tiene un presupuesto vinculado.',
        );
      vehiculoId = ot.vehiculo_id;
    } else {
      if (!dto.vehiculoId)
        throw new BadRequestException(
          'Debe indicar vehiculoId o ordenTrabajoId.',
        );
      vehiculoId = dto.vehiculoId;
    }

    const vehicle = await this.vehicleRepository.findOne({
      where: { id: vehiculoId },
    });
    if (!vehicle) {
      throw new NotFoundException('El vehículo no existe.');
    }

    const quoter = await this.userRepository.findOne({
      where: { id: dto.creadoPor, activo: true },
      select: ['id', 'rol'],
    });
    if (
      !quoter ||
      (quoter.rol !== UserRole.DUEÑO && quoter.rol !== UserRole.ADMINISTRADOR)
    ) {
      throw new BadRequestException(
        'El empleado indicado no existe, está inactivo, o no tiene el rol requerido.',
      );
    }

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    let saved: Presupuesto;

    try {
      const last = await queryRunner.manager
        .createQueryBuilder(Presupuesto, 'p')
        .orderBy('CAST(p.numero_presupuesto AS INTEGER)', 'DESC')
        .setLock('pessimistic_write')
        .getOne();

      const nextSeq = last ? parseInt(last.numero_presupuesto, 10) + 1 : 1;
      const numero_presupuesto = String(nextSeq);

      const mo_chapa = dto.moChapa ?? 0;
      const mo_mecanica = dto.moMecanica ?? 0;
      const pintura = dto.pintura ?? 0;
      const repuestos = dto.repuestos ?? 0;
      const varios = dto.varios ?? 0;
      const importe_total =
        mo_chapa + mo_mecanica + pintura + repuestos + varios;

      const nuevo = queryRunner.manager.create(Presupuesto, {
        vehiculo_id: vehiculoId,
        creado_por: dto.creadoPor ?? null,
        numero_presupuesto,
        estado: dto.ordenTrabajoId
          ? EstadoPresupuesto.APROBADO
          : EstadoPresupuesto.BORRADOR,
        es_siniestro: dto.esSiniestro ?? false,
        compania_seguro: dto.companiaSeguro ?? null,
        numero_siniestro: dto.numeroSiniestro ?? null,
        numero_cleas: dto.numeroCleas ?? null,
        plazo_validez: dto.plazoValidez ?? 10,
        mo_chapa,
        mo_mecanica,
        pintura,
        repuestos,
        varios,
        importe_total,
        observaciones: dto.observaciones ?? null,
      });

      saved = await queryRunner.manager.save(nuevo);

      if (dto.repuestoItems?.length) {
        const lastRepuesto = await queryRunner.manager
          .createQueryBuilder(Repuesto, 'r')
          .orderBy('CAST(r.nro_repuesto AS INTEGER)', 'DESC')
          .setLock('pessimistic_write')
          .getOne();
        const baseNro = lastRepuesto
          ? parseInt(lastRepuesto.nro_repuesto, 10) + 1
          : 1;

        const items = dto.repuestoItems.map((item, i) =>
          queryRunner.manager.create(Repuesto, {
            presupuesto_id: saved.id,
            orden_trabajo_id: null,
            nro_repuesto: String(baseNro + i),
            descripcion: item.descripcion,
            marca: item.marca ?? null,
            cantidad: item.cantidad ?? 1,
            precio_unitario: item.precioUnitario ?? null,
            categoria: item.categoria ?? null,
            estado: EstadoRepuesto.PENDIENTE,
          }),
        );
        await queryRunner.manager.save(Repuesto, items);
      }

      if (dto.ordenTrabajoId) {
        await queryRunner.manager.update(OrdenTrabajo, dto.ordenTrabajoId, {
          presupuesto_id: saved.id,
        });
      }

      await queryRunner.commitTransaction();
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }

    if (dto.fotosTempKeys?.length) {
      await this.fotosService.procesarFotosTemporal(
        dto.fotosTempKeys,
        saved.id,
        user,
      );
    }

    void this.timelineService.presupuestoCreado(
      { actorId: user.sub, presupuestoId: saved.id },
      {
        numero_presupuesto: saved.numero_presupuesto,
        patente: vehicle.patente ?? undefined,
      },
    );

    return this.findOne(saved.id);
  }

  async findAll(query: QueryQuotesDto): Promise<{
    data: Presupuesto[];
    total: number;
    page: number;
    limit: number;
  }> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const sortBy = query.sortBy ?? QuotesSortBy.FECHA_CREACION;
    const sortOrder = query.sortOrder ?? SortOrder.DESC;

    const idsQb = this.presupuestoRepository
      .createQueryBuilder('p')
      .select('p.id')
      .skip(skip)
      .take(limit);

    if (query.estado)
      idsQb.andWhere('p.estado = :estado', { estado: query.estado });
    if (query.vehiculoId)
      idsQb.andWhere('p.vehiculo_id = :vehiculo_id', {
        vehiculo_id: query.vehiculoId,
      });

    if (query.search) {
      idsQb
        .leftJoin('p.vehiculo', 'vehiculo')
        .leftJoin('vehiculo.cliente', 'client')
        .andWhere(
          '(vehiculo.patente ILIKE :search OR CAST(vehiculo.marca AS TEXT) ILIKE :search OR vehiculo.modelo ILIKE :search OR client.nombre_completo ILIKE :search)',
          { search: `%${query.search}%` },
        );
    }

    if (query.fechaDesde)
      idsQb.andWhere('p.fecha_creacion >= :fechaDesde', {
        fechaDesde: query.fechaDesde,
      });
    if (query.fechaHasta)
      idsQb.andWhere('p.fecha_creacion <= :fechaHasta', {
        fechaHasta: `${query.fechaHasta} 23:59:59`,
      });

    if (sortBy === QuotesSortBy.NUMERO_PRESUPUESTO) {
      idsQb
        .addSelect('p.numero_presupuesto')
        .orderBy('CAST(p.numero_presupuesto AS INTEGER)', sortOrder);
    } else {
      idsQb.addSelect(`p.${sortBy}`).orderBy(`p.${sortBy}`, sortOrder);
    }

    const [idResults, total] = await idsQb.getManyAndCount();
    const ids = idResults.map((p) => p.id);

    if (ids.length === 0) return { data: [], total, page, limit };

    const data = await this.presupuestoRepository
      .createQueryBuilder('p')
      .leftJoinAndSelect('p.vehiculo', 'vehiculo')
      .leftJoinAndSelect('vehiculo.cliente', 'client')
      .leftJoinAndSelect('p.creadoPor', 'creadoPor')
      .where('p.id IN (:...ids)', { ids })
      .getMany();

    const idOrder = new Map(ids.map((id, i) => [id, i]));
    data.sort((a, b) => (idOrder.get(a.id) ?? 0) - (idOrder.get(b.id) ?? 0));

    return { data, total, page, limit };
  }

  async findOne(id: string): Promise<Presupuesto> {
    const presupuesto = await this.presupuestoRepository.findOne({
      where: { id },
      relations: [
        'vehiculo',
        'vehiculo.cliente',
        'creadoPor',
        'repuesto_items',
      ],
    });
    if (!presupuesto) {
      throw new NotFoundException('El presupuesto no existe.');
    }
    presupuesto.orden_trabajo =
      (await this.dataSource
        .getRepository(OrdenTrabajo)
        .findOne({ where: { presupuesto_id: id } })) ?? null;
    return presupuesto;
  }

  async update(
    id: string,
    dto: UpdateQuoteDto,
    user: ActiveUserData,
  ): Promise<Presupuesto> {
    const presupuesto = await this.presupuestoRepository.findOne({
      where: { id },
    });
    if (!presupuesto) {
      throw new NotFoundException('El presupuesto no existe.');
    }
    if (presupuesto.estado !== EstadoPresupuesto.BORRADOR) {
      throw new BadRequestException(
        'Solo se pueden editar presupuestos en estado BORRADOR.',
      );
    }

    if (dto.vehiculoId !== undefined) {
      const vehicle = await this.vehicleRepository.findOne({
        where: { id: dto.vehiculoId },
      });
      if (!vehicle) {
        throw new NotFoundException('El vehículo no existe.');
      }
    }

    if (dto.creadoPor !== undefined && dto.creadoPor !== null) {
      const quoter = await this.userRepository.findOne({
        where: { id: dto.creadoPor, activo: true },
        select: ['id', 'rol'],
      });
      if (
        !quoter ||
        (quoter.rol !== UserRole.DUEÑO && quoter.rol !== UserRole.ADMINISTRADOR)
      ) {
        throw new BadRequestException(
          'El empleado indicado no existe, está inactivo, o no tiene el rol requerido.',
        );
      }
    }

    const updatedCompania =
      dto.companiaSeguro !== undefined
        ? dto.companiaSeguro
        : presupuesto.compania_seguro;
    const updatedEsSiniestro =
      dto.esSiniestro !== undefined
        ? dto.esSiniestro
        : updatedCompania
          ? presupuesto.es_siniestro
          : false;

    Object.assign(presupuesto, {
      vehiculo_id:
        dto.vehiculoId !== undefined ? dto.vehiculoId : presupuesto.vehiculo_id,
      creado_por:
        dto.creadoPor !== undefined ? dto.creadoPor : presupuesto.creado_por,
      es_siniestro: updatedEsSiniestro,
      compania_seguro: updatedCompania,
      numero_siniestro:
        dto.numeroSiniestro !== undefined
          ? dto.numeroSiniestro
          : presupuesto.numero_siniestro,
      numero_cleas:
        dto.numeroCleas !== undefined
          ? dto.numeroCleas
          : presupuesto.numero_cleas,
      plazo_validez:
        dto.plazoValidez !== undefined
          ? dto.plazoValidez
          : presupuesto.plazo_validez,
      mo_chapa: dto.moChapa !== undefined ? dto.moChapa : presupuesto.mo_chapa,
      mo_mecanica:
        dto.moMecanica !== undefined ? dto.moMecanica : presupuesto.mo_mecanica,
      pintura: dto.pintura !== undefined ? dto.pintura : presupuesto.pintura,
      varios: dto.varios !== undefined ? dto.varios : presupuesto.varios,
      observaciones:
        dto.observaciones !== undefined
          ? dto.observaciones
          : presupuesto.observaciones,
    });

    presupuesto.importe_total =
      Number(presupuesto.mo_chapa) +
      Number(presupuesto.mo_mecanica) +
      Number(presupuesto.pintura) +
      Number(presupuesto.repuestos) +
      Number(presupuesto.varios);

    await this.presupuestoRepository.save(presupuesto);

    if (dto.fotosTempKeys?.length) {
      await this.fotosService.procesarFotosTemporal(
        dto.fotosTempKeys,
        id,
        user,
      );
    }

    return this.findOne(id);
  }

  async remove(id: string): Promise<void> {
    const presupuesto = await this.presupuestoRepository.findOne({
      where: { id },
    });
    if (!presupuesto) {
      throw new NotFoundException('El presupuesto no existe.');
    }
    if (presupuesto.estado !== EstadoPresupuesto.BORRADOR) {
      throw new BadRequestException(
        'Solo se pueden eliminar presupuestos en estado BORRADOR.',
      );
    }
    await this.presupuestoRepository.remove(presupuesto);
  }

  async updateStatus(
    id: string,
    dto: UpdateQuoteStatusDto,
    user: ActiveUserData,
  ): Promise<Presupuesto> {
    const presupuesto = await this.presupuestoRepository.findOne({
      where: { id },
    });
    if (!presupuesto) {
      throw new NotFoundException('El presupuesto no existe.');
    }

    const allowed = ALLOWED_TRANSITIONS[presupuesto.estado];
    if (!allowed.includes(dto.estado)) {
      throw new BadRequestException(
        `No se puede pasar de ${presupuesto.estado} a ${dto.estado}.`,
      );
    }

    const estadoAnterior = presupuesto.estado;
    presupuesto.estado = dto.estado;
    await this.presupuestoRepository.save(presupuesto);

    if (dto.estado === EstadoPresupuesto.APROBADO) {
      const repuestos = await this.repuestoRepository.find({
        where: { presupuesto_id: id },
      });
      if (repuestos.length) {
        for (const r of repuestos) {
          if (!r.compania && presupuesto.compania_seguro)
            r.compania = presupuesto.compania_seguro;
          if (!r.nro_siniestro && presupuesto.numero_siniestro)
            r.nro_siniestro = presupuesto.numero_siniestro;
        }
        await this.repuestoRepository.save(repuestos);
      }
    }

    if (dto.estado === EstadoPresupuesto.RECHAZADO) {
      await this.repuestoRepository.delete({ presupuesto_id: id });
    }

    void this.timelineService.presupuestoEstadoCambiado(
      { actorId: user.sub, presupuestoId: id },
      {
        estado_anterior: estadoAnterior,
        estado_nuevo: dto.estado,
        numero_presupuesto: presupuesto.numero_presupuesto,
      },
    );

    return this.findOne(id);
  }

  async getMatrizPresupuesto() {
    const [tipos_tarea, secciones] = await Promise.all([
      this.tipoTareaRepository.find({ order: { orden: 'ASC' } }),
      this.seccionVehiculoRepository.find({
        relations: ['piezas'],
        order: { orden: 'ASC' },
      }),
    ]);

    return {
      tipos_tarea: tipos_tarea.map((t) => ({
        id: t.id,
        nombre: t.nombre,
        abreviatura: t.abreviatura,
        orden: t.orden,
      })),
      secciones: secciones.map((s) => ({
        id: s.id,
        nombre: s.nombre,
        orden: s.orden,
        piezas: (s.piezas ?? [])
          .sort((a, b) => a.orden - b.orden)
          .map((p) => ({ id: p.id, nombre: p.nombre })),
      })),
    };
  }
}
