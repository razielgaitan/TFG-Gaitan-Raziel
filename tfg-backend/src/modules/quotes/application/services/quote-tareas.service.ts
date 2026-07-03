import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Tarea } from 'src/modules/work-orders/domain/entities/tarea.entity';
import { TipoTarea } from 'src/modules/settings/domain/entities/tipo-tarea.entity';
import { Pieza } from 'src/modules/settings/domain/entities/pieza.entity';
import { Presupuesto } from '../../domain/entities/presupuesto.entity';
import { EstadoPresupuesto } from '../../domain/enums/estado-presupuesto.enum';
import { EstadoTarea } from 'src/modules/work-orders/domain/enums/estado-tarea.enum';
import { CreateTareasPresupuestoDto } from '../../dto/create-tareas-presupuesto.dto';

@Injectable()
export class QuoteTareasService {
  constructor(
    @InjectRepository(Tarea)
    private readonly tareaRepository: Repository<Tarea>,
    @InjectRepository(TipoTarea)
    private readonly tipoTareaRepository: Repository<TipoTarea>,
    @InjectRepository(Pieza)
    private readonly piezaRepository: Repository<Pieza>,
    @InjectRepository(Presupuesto)
    private readonly presupuestoRepository: Repository<Presupuesto>,
  ) {}

  async crearTareasDesdeMatriz(
    presupuestoId: string,
    dto: CreateTareasPresupuestoDto,
  ): Promise<Tarea[]> {
    const presupuesto = await this.presupuestoRepository.findOne({
      where: { id: presupuestoId },
    });
    if (!presupuesto) throw new NotFoundException('El presupuesto no existe.');
    if (presupuesto.estado !== EstadoPresupuesto.BORRADOR) {
      throw new BadRequestException(
        'Solo se pueden agregar tareas a presupuestos en estado BORRADOR.',
      );
    }

    const piezaIds = [...new Set(dto.tareas.map((t) => t.piezaId))];
    const tipoIds = [...new Set(dto.tareas.map((t) => t.tipoTareaId))];

    const [piezas, tipos] = await Promise.all([
      this.piezaRepository.find({ where: piezaIds.map((id) => ({ id })) }),
      this.tipoTareaRepository.find({ where: tipoIds.map((id) => ({ id })) }),
    ]);

    const piezaMap = new Map(piezas.map((p) => [p.id, p]));
    const tipoMap = new Map(tipos.map((t) => [t.id, t]));

    const tareas = dto.tareas.map(({ piezaId, tipoTareaId }) => {
      if (!piezaMap.has(piezaId))
        throw new NotFoundException(`Pieza ${piezaId} no encontrada.`);
      if (!tipoMap.has(tipoTareaId))
        throw new NotFoundException(
          `Tipo de tarea ${tipoTareaId} no encontrado.`,
        );
      return this.tareaRepository.create({
        presupuesto_id: presupuestoId,
        pieza_id: piezaId,
        tipo_tarea_id: tipoTareaId,
        estado: EstadoTarea.PENDIENTE,
      });
    });

    return this.tareaRepository.save(tareas);
  }

  async getTareasPresupuesto(presupuestoId: string): Promise<Tarea[]> {
    const presupuesto = await this.presupuestoRepository.findOne({
      where: { id: presupuestoId },
    });
    if (!presupuesto) throw new NotFoundException('El presupuesto no existe.');

    return this.tareaRepository.find({
      where: { presupuesto_id: presupuestoId },
      relations: ['pieza', 'tipo_tarea', 'operario'],
      order: { fecha_creacion: 'ASC' },
    });
  }
}
