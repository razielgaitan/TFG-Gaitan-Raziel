import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository, SelectQueryBuilder } from 'typeorm';
import * as ExcelJS from 'exceljs';
import { Repuesto } from '../../domain/entities/repuesto.entity';
import { EstadoRepuesto } from '../../domain/enums/part-status.enum';
import { CategoriaRepuesto } from '../../domain/enums/categoria-repuesto.enum';
import { CreateSparePartDto } from '../../dto/create-spare-part.dto';
import { UpdateSparePartDto } from '../../dto/update-spare-part.dto';
import {
  QuerySparePartsDto,
  SortByRepuesto,
  SortOrderRepuesto,
} from '../../dto/query-spare-parts.dto';
import { EstadoPresupuesto } from 'src/modules/quotes/domain/enums/estado-presupuesto.enum';

@Injectable()
export class SparePartsService {
  constructor(
    @InjectRepository(Repuesto)
    private readonly repuestoRepository: Repository<Repuesto>,
    private readonly dataSource: DataSource,
  ) {}

  async create(dto: CreateSparePartDto): Promise<Repuesto> {
    const qr = this.dataSource.createQueryRunner();
    await qr.connect();
    await qr.startTransaction();

    let saved: Repuesto;
    try {
      const last = await qr.manager
        .createQueryBuilder(Repuesto, 'r')
        .orderBy('CAST(r.nro_repuesto AS INTEGER)', 'DESC')
        .setLock('pessimistic_write')
        .getOne();

      const nro_repuesto = String(
        last ? parseInt(last.nro_repuesto, 10) + 1 : 1,
      );

      const part = qr.manager.create(Repuesto, {
        orden_trabajo_id: null,
        presupuesto_id: null,
        nro_repuesto,
        descripcion: dto.descripcion,
        marca: dto.marca ?? null,
        cantidad: dto.cantidad ?? 1,
        precio_unitario: dto.precioUnitario ?? null,
        estado: dto.estado ?? EstadoRepuesto.PENDIENTE,
        es_bloqueante: dto.esBloqueante ?? false,
        separado: dto.separado ?? false,
        categoria: dto.categoria ?? null,
        fecha_estimada_llegada: dto.fechaEstimadaLlegada
          ? new Date(dto.fechaEstimadaLlegada)
          : null,
        fecha_remito: dto.fechaRemito ? new Date(dto.fechaRemito) : null,
        nro_remito: dto.nroRemito ?? null,
        proveedor: dto.proveedor ?? null,
        compania: dto.compania ?? null,
        nro_siniestro: dto.nroSiniestro ?? null,
        notas: dto.notas ?? null,
      });

      saved = await qr.manager.save(part);
      await qr.commitTransaction();
    } catch (err) {
      await qr.rollbackTransaction();
      throw err;
    } finally {
      await qr.release();
    }

    return saved;
  }

  private buildFilteredQuery(query: QuerySparePartsDto): {
    qb: SelectQueryBuilder<Repuesto>;
    orderCol: string;
    sortOrder: SortOrderRepuesto;
  } {
    const {
      search,
      estado,
      workOrderId,
      presupuestoId,
      sortBy = SortByRepuesto.NRO_REPUESTO,
      sortOrder = SortOrderRepuesto.DESC,
    } = query;

    const qb = this.repuestoRepository
      .createQueryBuilder('sp')
      .addSelect('CAST(sp.nro_repuesto AS INTEGER)', 'nro_repuesto_num')
      .leftJoinAndSelect('sp.orden_trabajo', 'wo')
      .leftJoinAndSelect('wo.vehiculo', 'v')
      .leftJoin('sp.presupuesto', 'presupuesto')
      .where(
        '(sp.presupuesto_id IS NULL OR presupuesto.estado = :estadoAprobado)',
        { estadoAprobado: EstadoPresupuesto.APROBADO },
      );

    if (workOrderId)
      qb.andWhere('sp.orden_trabajo_id = :workOrderId', { workOrderId });
    if (presupuestoId)
      qb.andWhere('sp.presupuesto_id = :presupuestoId', { presupuestoId });
    if (estado) qb.andWhere('sp.estado = :estado', { estado });
    if (search) {
      qb.andWhere('(sp.descripcion ILIKE :search OR sp.marca ILIKE :search)', {
        search: `%${search}%`,
      });
    }

    const orderCol =
      sortBy === SortByRepuesto.NRO_REPUESTO
        ? 'nro_repuesto_num'
        : `sp.${sortBy}`;
    return { qb, orderCol, sortOrder };
  }

  async findAll(
    query: QuerySparePartsDto,
  ): Promise<{ data: Repuesto[]; total: number; page: number; limit: number }> {
    const { page = 1, limit = 20 } = query;
    const { qb, orderCol, sortOrder } = this.buildFilteredQuery(query);

    const [data, total] = await qb
      .orderBy(orderCol, sortOrder)
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return { data, total, page, limit };
  }

  async exportToExcel(query: QuerySparePartsDto): Promise<Buffer> {
    const { qb, orderCol, sortOrder } = this.buildFilteredQuery(query);
    const data = await qb.orderBy(orderCol, sortOrder).getMany();

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Repuestos');

    sheet.columns = [
      { header: 'N°', key: 'nro_repuesto', width: 8 },
      { header: 'N° REMITO', key: 'nro_remito', width: 15 },
      { header: 'FECHA REMITO', key: 'fecha_remito', width: 15 },
      { header: 'PROVEEDOR', key: 'proveedor', width: 25 },
      { header: 'COMPAÑIA', key: 'compania', width: 20 },
      { header: 'N° SINIESTRO', key: 'nro_siniestro', width: 18 },
      { header: 'DESCRIPCION', key: 'descripcion', width: 30 },
      { header: 'NOTAS', key: 'notas', width: 35 },
    ];

    sheet.getRow(1).font = { bold: true };

    for (const r of data) {
      sheet.addRow({
        nro_repuesto: r.nro_repuesto,
        nro_remito: r.nro_remito ?? '',
        fecha_remito: r.fecha_remito
          ? new Date(r.fecha_remito).toLocaleDateString('es-AR')
          : '',
        proveedor: r.proveedor ?? '',
        compania: r.compania ?? '',
        nro_siniestro: r.nro_siniestro ?? '',
        descripcion: r.descripcion ?? '',
        notas: r.notas ?? '',
      });
    }

    return workbook.xlsx.writeBuffer() as unknown as Promise<Buffer>;
  }

  async findOne(id: string): Promise<Repuesto> {
    const part = await this.repuestoRepository.findOne({ where: { id } });
    if (!part) throw new NotFoundException('Repuesto no encontrado.');
    return part;
  }

  async update(id: string, dto: UpdateSparePartDto): Promise<Repuesto> {
    const part = await this.findOne(id);
    if (dto.descripcion !== undefined) part.descripcion = dto.descripcion;
    if (dto.marca !== undefined) part.marca = dto.marca ?? null;
    if (dto.cantidad !== undefined) part.cantidad = dto.cantidad;
    if (dto.precioUnitario !== undefined)
      part.precio_unitario = dto.precioUnitario ?? null;
    if (dto.esBloqueante !== undefined) part.es_bloqueante = dto.esBloqueante;
    if (dto.separado !== undefined) part.separado = dto.separado;
    if (dto.categoria !== undefined) part.categoria = dto.categoria ?? null;
    if (dto.fechaEstimadaLlegada !== undefined) {
      part.fecha_estimada_llegada = dto.fechaEstimadaLlegada
        ? new Date(dto.fechaEstimadaLlegada)
        : null;
    }
    if (dto.fechaRemito !== undefined) {
      part.fecha_remito = dto.fechaRemito ? new Date(dto.fechaRemito) : null;
    }
    if (dto.nroRemito !== undefined) part.nro_remito = dto.nroRemito ?? null;
    if (dto.proveedor !== undefined) part.proveedor = dto.proveedor ?? null;
    if (dto.compania !== undefined) part.compania = dto.compania ?? null;
    if (dto.nroSiniestro !== undefined)
      part.nro_siniestro = dto.nroSiniestro ?? null;
    if (dto.notas !== undefined) part.notas = dto.notas ?? null;
    return this.repuestoRepository.save(part);
  }

  async remove(id: string): Promise<{ message: string }> {
    const part = await this.findOne(id);
    await this.repuestoRepository.remove(part);
    return { message: 'Repuesto eliminado.' };
  }

  findAllCategories(): string[] {
    return Object.values(CategoriaRepuesto);
  }
}
