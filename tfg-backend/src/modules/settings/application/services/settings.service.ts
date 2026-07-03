import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, Repository } from 'typeorm';
import { Etapa } from 'src/modules/work-orders/domain/entities/etapa.entity';
import { UbicacionTaller } from 'src/modules/settings/domain/entities/ubicacion-taller.entity';
import { CreateStageDto } from '../../dto/create-stage.dto';
import { UpdateStageDto } from '../../dto/update-stage.dto';
import { ReorderStagesDto } from '../../dto/reorder-stages.dto';
import { CreateLocationDto } from '../../dto/create-location.dto';
import { UpdateLocationDto } from '../../dto/update-location.dto';
import { SeccionVehiculo } from '../../domain/entities/seccion-vehiculo.entity';
import { TipoTarea } from '../../domain/entities/tipo-tarea.entity';
import { PuntoInspeccionConfig } from '../../domain/entities/punto-inspeccion-config.entity';
import { CreateInspectionPointDto } from '../../dto/create-inspection-point.dto';
import { UpdateInspectionPointDto } from '../../dto/update-inspection-point.dto';

@Injectable()
export class SettingsService {
  constructor(
    @InjectRepository(Etapa)
    private readonly stageRepository: Repository<Etapa>,
    @InjectRepository(UbicacionTaller)
    private readonly locationRepository: Repository<UbicacionTaller>,
    @InjectRepository(SeccionVehiculo)
    private readonly vehicleSectionRepository: Repository<SeccionVehiculo>,
    @InjectRepository(TipoTarea)
    private readonly taskTypeRepository: Repository<TipoTarea>,
    @InjectRepository(PuntoInspeccionConfig)
    private readonly inspectionPointRepository: Repository<PuntoInspeccionConfig>,
  ) {}

  async createStage(dto: CreateStageDto) {
    const existing = await this.stageRepository.findOne({
      where: { nombre: dto.nombre },
    });
    if (existing) {
      throw new ConflictException('Ya existe una etapa con ese nombre');
    }

    const count = await this.stageRepository.count();
    const esPredeterminada =
      count === 0 ? true : (dto.esPredeterminada ?? false);

    if (esPredeterminada) {
      await this.stageRepository.update({}, { es_predeterminada: false });
    }

    const stage = this.stageRepository.create({
      nombre: dto.nombre,
      color: dto.color,
      orden: dto.orden,
      es_predeterminada: esPredeterminada,
      es_bloqueante: dto.esBloqueante ?? false,
      notifica_cliente: dto.notificaCliente ?? false,
      encargado_id: dto.encargadoId ?? null,
    });

    return this.stageRepository.save(stage);
  }

  async updateStage(id: string, dto: UpdateStageDto) {
    const stage = await this.stageRepository.findOne({ where: { id } });
    if (!stage) throw new NotFoundException('Etapa no encontrada');

    if (dto.nombre && dto.nombre !== stage.nombre) {
      const existing = await this.stageRepository.findOne({
        where: { nombre: dto.nombre },
      });
      if (existing)
        throw new ConflictException('Ya existe una etapa con ese nombre');
    }

    if (dto.esPredeterminada === true) {
      await this.stageRepository.update({}, { es_predeterminada: false });
    }

    if (dto.esPredeterminada === false && stage.es_predeterminada === true) {
      const otraPredeterminada = await this.stageRepository.findOne({
        where: { es_predeterminada: true, id: Not(id) },
      });
      if (!otraPredeterminada)
        throw new ConflictException(
          'No puedes quitar la etapa predeterminada sin asignar otra',
        );
    }

    if (dto.nombre !== undefined) stage.nombre = dto.nombre;
    if (dto.color !== undefined) stage.color = dto.color;
    if (dto.orden !== undefined) stage.orden = dto.orden;
    if (dto.esPredeterminada !== undefined)
      stage.es_predeterminada = dto.esPredeterminada;
    if (dto.esBloqueante !== undefined) stage.es_bloqueante = dto.esBloqueante;
    if (dto.notificaCliente !== undefined)
      stage.notifica_cliente = dto.notificaCliente;
    if (dto.encargadoId !== undefined)
      stage.encargado_id = dto.encargadoId ?? null;

    return this.stageRepository.save(stage);
  }

  async removeStage(id: string) {
    const stage = await this.stageRepository.findOne({ where: { id } });
    if (!stage) throw new NotFoundException('Etapa no encontrada');

    const total = await this.stageRepository.count();
    if (total <= 1)
      throw new ConflictException(
        'No se puede eliminar la única etapa configurada.',
      );

    if (stage.es_predeterminada)
      throw new ConflictException(
        'No se puede eliminar la etapa predeterminada. Asigná otra como predeterminada antes de eliminar esta.',
      );

    await this.stageRepository.remove(stage);
  }

  async reorderStages(dto: ReorderStagesDto) {
    const updates = dto.stages.map((item) =>
      this.stageRepository.update({ id: item.id }, { orden: item.order }),
    );
    await Promise.all(updates);
  }

  async getLocations() {
    return this.locationRepository.find({ order: { nombre: 'ASC' } });
  }

  async createLocation(dto: CreateLocationDto) {
    const existing = await this.locationRepository.findOne({
      where: { nombre: dto.nombre },
    });
    if (existing)
      throw new ConflictException('Ya existe una ubicación con ese nombre');

    const location = this.locationRepository.create({ ...dto });
    return this.locationRepository.save(location);
  }

  async updateLocation(id: string, dto: UpdateLocationDto) {
    const location = await this.locationRepository.findOne({ where: { id } });
    if (!location) throw new NotFoundException('Ubicación no encontrada');

    if (dto.nombre && dto.nombre !== location.nombre) {
      const existing = await this.locationRepository.findOne({
        where: { nombre: dto.nombre },
      });
      if (existing)
        throw new ConflictException('Ya existe una ubicación con ese nombre');
    }

    Object.assign(location, dto);
    return this.locationRepository.save(location);
  }

  async removeLocation(id: string) {
    const location = await this.locationRepository.findOne({ where: { id } });
    if (!location) throw new NotFoundException('Ubicación no encontrada');
    await this.locationRepository.remove(location);
  }

  async getSeccionVehiculos() {
    return this.vehicleSectionRepository.find({ order: { orden: 'ASC' } });
  }

  async getMatrizConfig() {
    const [tipos_tarea, secciones] = await Promise.all([
      this.taskTypeRepository.find({
        order: { orden: 'ASC', fecha_creacion: 'ASC' },
        select: ['id', 'nombre', 'abreviatura', 'color', 'orden', 'etapa_id'],
      }),
      this.vehicleSectionRepository.find({
        relations: ['piezas'],
        order: { orden: 'ASC' },
      }),
    ]);

    secciones.forEach((s) => s.piezas?.sort((a, b) => a.orden - b.orden));

    return { tipos_tarea, secciones };
  }

  async getTaskTypes(): Promise<TipoTarea[]> {
    return this.taskTypeRepository.find({
      relations: ['etapa'],
      order: { orden: 'ASC', fecha_creacion: 'ASC' },
    });
  }

  async getInspectionPoints() {
    return this.inspectionPointRepository.find({
      order: { orden: 'ASC', fecha_creacion: 'ASC' },
    });
  }

  async createInspectionPoint(dto: CreateInspectionPointDto) {
    const orden = dto.orden ?? 0;
    const existing = await this.inspectionPointRepository.findOne({
      where: { orden },
    });
    if (existing) {
      throw new ConflictException(`Ya existe un punto con orden ${orden}.`);
    }
    const punto = this.inspectionPointRepository.create({
      descripcion: dto.descripcion,
      orden,
    });
    return this.inspectionPointRepository.save(punto);
  }

  async updateInspectionPoint(id: string, dto: UpdateInspectionPointDto) {
    const punto = await this.inspectionPointRepository.findOne({
      where: { id },
    });
    if (!punto)
      throw new NotFoundException('Punto de inspección no encontrado');

    if (dto.orden !== undefined && dto.orden !== punto.orden) {
      const existing = await this.inspectionPointRepository.findOne({
        where: { orden: dto.orden },
      });
      if (existing) {
        throw new ConflictException(
          `Ya existe un punto con orden ${dto.orden}.`,
        );
      }
      punto.orden = dto.orden;
    }
    if (dto.descripcion !== undefined) punto.descripcion = dto.descripcion;
    if (dto.activo !== undefined) punto.activo = dto.activo;
    return this.inspectionPointRepository.save(punto);
  }

  async deleteInspectionPoint(id: string) {
    const punto = await this.inspectionPointRepository.findOne({
      where: { id },
    });
    if (!punto)
      throw new NotFoundException('Punto de inspección no encontrado');
    await this.inspectionPointRepository.remove(punto);
  }
}
