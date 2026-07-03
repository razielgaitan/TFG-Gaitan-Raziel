import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Repuesto } from 'src/modules/spare-parts/domain/entities/repuesto.entity';
import { Presupuesto } from '../../domain/entities/presupuesto.entity';
import { EstadoPresupuesto } from '../../domain/enums/estado-presupuesto.enum';
import { EstadoRepuesto } from 'src/modules/spare-parts/domain/enums/part-status.enum';
import { CreateRepuestoPresupuestoDto } from '../../dto/create-repuesto-presupuesto.dto';

@Injectable()
export class QuoteRepuestosService {
  constructor(
    @InjectRepository(Repuesto)
    private readonly repuestoRepository: Repository<Repuesto>,
    @InjectRepository(Presupuesto)
    private readonly presupuestoRepository: Repository<Presupuesto>,
    private readonly dataSource: DataSource,
  ) {}

  async addRepuesto(
    presupuestoId: string,
    dto: CreateRepuestoPresupuestoDto,
  ): Promise<Repuesto> {
    const presupuesto = await this.presupuestoRepository.findOne({
      where: { id: presupuestoId },
    });
    if (!presupuesto) throw new NotFoundException('El presupuesto no existe.');
    if (presupuesto.estado !== EstadoPresupuesto.BORRADOR) {
      throw new BadRequestException(
        'Solo se pueden modificar repuestos de presupuestos en estado BORRADOR.',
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

      const repuesto = qr.manager.create(Repuesto, {
        presupuesto_id: presupuestoId,
        orden_trabajo_id: null,
        nro_repuesto,
        descripcion: dto.descripcion,
        marca: dto.marca ?? null,
        cantidad: dto.cantidad ?? 1,
        precio_unitario: dto.precioUnitario ?? null,
        categoria: dto.categoria ?? null,
        estado: EstadoRepuesto.PENDIENTE,
      });
      saved = await qr.manager.save(repuesto);
      await qr.commitTransaction();
    } catch (err) {
      await qr.rollbackTransaction();
      throw err;
    } finally {
      await qr.release();
    }

    await this.recalcularRepuestos(presupuestoId);
    return saved;
  }

  async getRepuestos(presupuestoId: string): Promise<Repuesto[]> {
    const presupuesto = await this.presupuestoRepository.findOne({
      where: { id: presupuestoId },
    });
    if (!presupuesto)
      throw new NotFoundException('El presupuesto no existe en este taller.');

    return this.repuestoRepository.find({
      where: { presupuesto_id: presupuestoId },
      relations: [],
      order: { fecha_creacion: 'ASC' },
    });
  }

  async updateRepuesto(
    presupuestoId: string,
    repuestoId: string,
    dto: Partial<CreateRepuestoPresupuestoDto>,
  ): Promise<Repuesto> {
    const presupuesto = await this.presupuestoRepository.findOne({
      where: { id: presupuestoId },
    });
    if (!presupuesto)
      throw new NotFoundException('El presupuesto no existe en este taller.');
    if (presupuesto.estado !== EstadoPresupuesto.BORRADOR) {
      throw new BadRequestException(
        'Solo se pueden modificar repuestos de presupuestos en estado BORRADOR.',
      );
    }

    const repuesto = await this.repuestoRepository.findOne({
      where: { id: repuestoId, presupuesto_id: presupuestoId },
    });
    if (!repuesto)
      throw new NotFoundException(
        'Repuesto no encontrado en este presupuesto.',
      );

    if (dto.descripcion !== undefined) repuesto.descripcion = dto.descripcion;
    if (dto.marca !== undefined) repuesto.marca = dto.marca ?? null;
    if (dto.cantidad !== undefined) repuesto.cantidad = dto.cantidad;
    if (dto.precioUnitario !== undefined)
      repuesto.precio_unitario = dto.precioUnitario ?? null;
    if (dto.categoria !== undefined) repuesto.categoria = dto.categoria ?? null;

    const saved = await this.repuestoRepository.save(repuesto);
    await this.recalcularRepuestos(presupuestoId);
    return saved;
  }

  async removeRepuesto(
    presupuestoId: string,
    repuestoId: string,
  ): Promise<void> {
    const presupuesto = await this.presupuestoRepository.findOne({
      where: { id: presupuestoId },
    });
    if (!presupuesto)
      throw new NotFoundException('El presupuesto no existe en este taller.');
    if (presupuesto.estado !== EstadoPresupuesto.BORRADOR) {
      throw new BadRequestException(
        'Solo se pueden modificar repuestos de presupuestos en estado BORRADOR.',
      );
    }

    const repuesto = await this.repuestoRepository.findOne({
      where: { id: repuestoId, presupuesto_id: presupuestoId },
    });
    if (!repuesto)
      throw new NotFoundException(
        'Repuesto no encontrado en este presupuesto.',
      );

    await this.repuestoRepository.remove(repuesto);
    await this.recalcularRepuestos(presupuestoId);
  }

  private async recalcularRepuestos(presupuestoId: string): Promise<void> {
    const items = await this.repuestoRepository.find({
      where: { presupuesto_id: presupuestoId },
    });

    const totalRepuestos = items.reduce((sum, r) => {
      if (r.precio_unitario === null) return sum;
      return sum + Number(r.cantidad) * Number(r.precio_unitario);
    }, 0);

    const presupuesto = await this.presupuestoRepository.findOne({
      where: { id: presupuestoId },
    });
    if (!presupuesto) return;

    presupuesto.repuestos = totalRepuestos;
    presupuesto.importe_total =
      Number(presupuesto.mo_chapa) +
      Number(presupuesto.mo_mecanica) +
      Number(presupuesto.pintura) +
      totalRepuestos +
      Number(presupuesto.varios);

    await this.presupuestoRepository.save(presupuesto);
  }
}
