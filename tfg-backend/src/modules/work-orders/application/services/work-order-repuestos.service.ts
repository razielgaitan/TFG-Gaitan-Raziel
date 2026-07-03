import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Repuesto } from 'src/modules/spare-parts/domain/entities/repuesto.entity';
import { EstadoRepuesto } from 'src/modules/spare-parts/domain/enums/part-status.enum';
import { OrdenTrabajo } from '../../domain/entities/orden-trabajo.entity';
import { WorkOrderStatus } from '../../domain/enums/work-order-status.enum';
import { CreateSparePartDto } from 'src/modules/spare-parts/dto/create-spare-part.dto';

@Injectable()
export class WorkOrderRepuestosService {
  constructor(
    @InjectRepository(Repuesto)
    private readonly repuestoRepository: Repository<Repuesto>,
    @InjectRepository(OrdenTrabajo)
    private readonly workOrderRepository: Repository<OrdenTrabajo>,
    private readonly dataSource: DataSource,
  ) {}

  async addRepuesto(
    workOrderId: string,
    dto: CreateSparePartDto,
  ): Promise<Repuesto & { blockedOt: boolean }> {
    const order = await this.workOrderRepository.findOne({
      where: { id: workOrderId },
      select: ['id', 'presupuesto_id'],
    });
    if (!order) throw new NotFoundException('Orden de trabajo no encontrada');
    if (order.presupuesto_id) {
      throw new BadRequestException(
        'No se pueden agregar repuestos a una orden originada desde un presupuesto.',
      );
    }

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
        orden_trabajo_id: workOrderId,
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

    let blockedOt = false;
    if (saved.es_bloqueante) {
      const current = await this.workOrderRepository.findOne({
        where: { id: workOrderId },
        select: ['id', 'estado'],
      });
      if (current?.estado === WorkOrderStatus.EN_REPARACION) {
        await this.workOrderRepository.update(
          { id: workOrderId },
          { estado: WorkOrderStatus.BLOQUEADO },
        );
        blockedOt = true;
      }
    }

    return Object.assign(saved, { blockedOt });
  }

  async findByWorkOrder(workOrderId: string): Promise<Repuesto[]> {
    return this.repuestoRepository.find({
      where: { orden_trabajo_id: workOrderId },
      relations: ['orden_trabajo', 'orden_trabajo.vehiculo'],
      order: { fecha_creacion: 'ASC' },
    });
  }

  async removeRepuesto(
    workOrderId: string,
    repuestoId: string,
  ): Promise<{ message: string; otResumed: boolean }> {
    const part = await this.repuestoRepository.findOne({
      where: { id: repuestoId, orden_trabajo_id: workOrderId },
    });
    if (!part)
      throw new NotFoundException('Repuesto no encontrado en esta orden.');

    const { es_bloqueante } = part;
    await this.repuestoRepository.remove(part);

    let otResumed = false;
    if (es_bloqueante) {
      const order = await this.workOrderRepository.findOne({
        where: { id: workOrderId },
        select: ['id', 'estado'],
      });
      if (order?.estado === WorkOrderStatus.BLOQUEADO) {
        const canResume = await this.allPartsAvailable(workOrderId);
        if (canResume) {
          await this.workOrderRepository.update(
            { id: workOrderId },
            { estado: WorkOrderStatus.EN_REPARACION },
          );
          otResumed = true;
        }
      }
    }

    return { message: 'Repuesto eliminado.', otResumed };
  }

  async updateStatus(
    workOrderId: string,
    repuestoId: string,
    status: EstadoRepuesto,
  ): Promise<{
    id: string;
    descripcion: string | null;
    estado: EstadoRepuesto;
    allBlockingReceived: boolean;
  }> {
    const part = await this.repuestoRepository.findOne({
      where: { id: repuestoId, orden_trabajo_id: workOrderId },
    });
    if (!part)
      throw new NotFoundException('Repuesto no encontrado en esta orden.');

    part.estado = status;
    await this.repuestoRepository.save(part);

    const allBlockingReceived = await this.allPartsAvailable(workOrderId);

    return {
      id: part.id,
      descripcion: part.descripcion,
      estado: status,
      allBlockingReceived,
    };
  }

  async markAllReceived(
    workOrderId: string,
  ): Promise<{ updatedCount: number; allBlockingReceived: true }> {
    const parts = await this.repuestoRepository.find({
      where: { orden_trabajo_id: workOrderId },
    });
    if (!parts.length)
      throw new NotFoundException('Esta orden no tiene repuestos registrados.');

    await this.repuestoRepository.update(
      { orden_trabajo_id: workOrderId },
      { estado: EstadoRepuesto.EN_TALLER },
    );

    return { updatedCount: parts.length, allBlockingReceived: true };
  }

  async allPartsAvailable(workOrderId: string): Promise<boolean> {
    const blockingParts = await this.repuestoRepository.find({
      where: { orden_trabajo_id: workOrderId, es_bloqueante: true },
    });
    if (!blockingParts.length) return true;
    return blockingParts.every((p) => p.estado === EstadoRepuesto.EN_TALLER);
  }
}
