import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, DataSource, Repository } from 'typeorm';
import { Vehiculo } from '../../domain/entities/vehiculo.entity';
import { Cliente } from '../../../clients/domain/entities/cliente.entity';
import { OrdenTrabajo } from '../../../work-orders/domain/entities/orden-trabajo.entity';
import { CreateVehicleDto } from '../../dto/create-vehicle.dto';
import { UpdateVehicleDto } from '../../dto/update-vehicle.dto';
import { ListVehiclesDto } from '../../dto/list-vehicles.dto';
import { TERMINAL_WORK_ORDER_STATUSES } from 'src/modules/work-orders/domain/enums/work-order-status.enum';

@Injectable()
export class VehiclesService {
  constructor(
    @InjectRepository(Vehiculo)
    private readonly vehicleRepository: Repository<Vehiculo>,
    @InjectRepository(OrdenTrabajo)
    private readonly workOrderRepository: Repository<OrdenTrabajo>,
    private readonly dataSource: DataSource,
  ) {}

  async create(createVehicleDto: CreateVehicleDto) {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const cleanPlate = createVehicleDto.patente
        .toUpperCase()
        .replace(/\s/g, '');
      const existingVehicle = await queryRunner.manager.findOne(Vehiculo, {
        where: {
          patente: cleanPlate,
        },
      });

      if (existingVehicle) {
        throw new ConflictException(
          `El vehículo con patente ${cleanPlate} ya existe.`,
        );
      }

      let client: Cliente | null;

      if (createVehicleDto.cliente_id) {
        client = await queryRunner.manager.findOne(Cliente, {
          where: { id: createVehicleDto.cliente_id },
        });

        if (!client) {
          throw new NotFoundException('El cliente seleccionado no existe.');
        }
      } else {
        const newClient = queryRunner.manager.create(Cliente, {
          nombre_completo: createVehicleDto.clientName,
          telefono: createVehicleDto.clientPhone,
          telefono_auxiliar: createVehicleDto.clientPhoneAux,
          correo: createVehicleDto.clientEmail,
        });

        client = await queryRunner.manager.save(newClient);
      }

      const vehicle = queryRunner.manager.create(Vehiculo, {
        patente: cleanPlate,
        marca: createVehicleDto.marca,
        modelo: createVehicleDto.modelo,
        anio: createVehicleDto.anio,
        color: createVehicleDto.color,
        numero_chasis: createVehicleDto.numero_chasis,
        cliente: client,
      });

      const savedVehicle = await queryRunner.manager.save(vehicle);
      await queryRunner.commitTransaction();
      return savedVehicle;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async findAll(dto: ListVehiclesDto = {}) {
    const {
      page = 1,
      limit = 20,
      search,
      sortBy = 'fecha_creacion',
      sortOrder = 'DESC',
    } = dto;

    const query = this.vehicleRepository.createQueryBuilder('vehicle');
    query.leftJoinAndSelect('vehicle.cliente', 'cliente');

    if (search) {
      query.andWhere(
        new Brackets((qb) => {
          qb.where('vehicle.patente ILIKE :search', { search: `%${search}%` })
            .orWhere('vehicle.modelo ILIKE :search', { search: `%${search}%` })
            .orWhere('vehicle.marca ILIKE :search', { search: `%${search}%` });
        }),
      );
    }

    query.orderBy(`vehicle.${sortBy}`, sortOrder);
    query.skip((page - 1) * limit).take(limit);

    const [data, total] = await query.getManyAndCount();

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async update(id: string, dto: UpdateVehicleDto) {
    const vehicle = await this.vehicleRepository.findOne({
      where: { id },
    });

    if (!vehicle) {
      throw new NotFoundException('Vehículo no encontrado');
    }

    if (dto.patente && dto.patente !== vehicle.patente) {
      const plateExists = await this.vehicleRepository.findOne({
        where: { patente: dto.patente },
      });
      if (plateExists) {
        throw new ConflictException(
          `Ya existe un vehículo con la patente ${dto.patente}.`,
        );
      }
    }

    if (dto.cliente_id) {
      const clientExists = await this.dataSource
        .getRepository(Cliente)
        .findOne({
          where: { id: dto.cliente_id },
        });
      if (!clientExists) {
        throw new NotFoundException('El cliente seleccionado no existe.');
      }
    }

    const { cliente_id, ...vehicleFields } = dto;
    Object.assign(vehicle, vehicleFields);
    if (cliente_id) vehicle.cliente_id = cliente_id;

    return this.vehicleRepository.save(vehicle);
  }

  async findWorkOrders(id: string) {
    const vehicle = await this.vehicleRepository.findOne({
      where: { id },
    });

    if (!vehicle) {
      throw new NotFoundException('Vehículo no encontrado');
    }

    return this.workOrderRepository
      .createQueryBuilder('order')
      .leftJoinAndSelect('order.etapa_actual', 'stage')
      .where('order.vehiculo_id = :vehicleId', { vehicleId: id })
      .orderBy('order.fecha_creacion', 'DESC')
      .getMany();
  }

  async delete(id: string) {
    return await this.dataSource.transaction(async (manager) => {
      const vehicle = await manager.findOne(Vehiculo, {
        where: { id },
        lock: { mode: 'pessimistic_write' },
      });

      if (!vehicle) {
        throw new NotFoundException('Vehículo no encontrado');
      }

      const activeOrdersCount = await manager
        .createQueryBuilder(OrdenTrabajo, 'order')
        .where('order.vehiculo_id = :vehicleId', { vehicleId: id })
        .andWhere('order.estado NOT IN (:...statuses)', {
          statuses: TERMINAL_WORK_ORDER_STATUSES,
        })
        .setLock('pessimistic_read')
        .getCount();

      if (activeOrdersCount > 0) {
        throw new ConflictException(
          `No se puede eliminar el vehículo porque tiene el vehiculo tiene una orden activa`,
        );
      }

      await manager.remove(vehicle);

      return { message: 'Vehículo eliminado correctamente' };
    });
  }
}
