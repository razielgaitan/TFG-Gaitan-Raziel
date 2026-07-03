import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ActiveUserData } from 'src/modules/iam/interfaces/active-user-data.interface';
import { Cliente } from 'src/modules/clients/domain/entities/cliente.entity';
import { DataSource, Repository, Brackets } from 'typeorm';
import { CreateClientDto } from '../../dto/create-client.dto';
import { UpdateClientDto } from '../../dto/update-client.dto';
import { ListClientsDto } from '../../dto/list-clients.dto';
import { OrdenTrabajo } from 'src/modules/work-orders/domain/entities/orden-trabajo.entity';
import { WorkOrderStatus, TERMINAL_WORK_ORDER_STATUSES } from 'src/modules/work-orders/domain/enums/work-order-status.enum';

@Injectable()
export class ClientsService {
  constructor(
    @InjectRepository(Cliente)
    private readonly clientRepository: Repository<Cliente>,
    @InjectRepository(OrdenTrabajo)
    private readonly workOrderRepository: Repository<OrdenTrabajo>,
    private readonly dataSource: DataSource,
  ) {}

  async findAll(user: ActiveUserData, dto: ListClientsDto = {}) {
    const {
      page = 1,
      limit = 20,
      search,
      sortBy = 'fecha_creacion',
      sortOrder = 'DESC',
    } = dto;

    const query = this.clientRepository.createQueryBuilder('client');

    if (search) {
      query.where(
        new Brackets((qb) => {
          qb.where('client.nombre_completo ILIKE :search', {
            search: `%${search}%`,
          })
            .orWhere('client.correo ILIKE :search', { search: `%${search}%` })
            .orWhere('client.telefono ILIKE :search', {
              search: `%${search}%`,
            });
        }),
      );
    }

    query.leftJoinAndSelect('client.vehiculos', 'vehiculos');
    query.orderBy(`client.${sortBy}`, sortOrder);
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

  async findOne(id: string): Promise<Cliente> {
    const client = await this.clientRepository.findOne({
      where: { id },
      relations: ['vehiculos'],
    });

    if (!client) {
      throw new NotFoundException(`Cliente con id ${id} no encontrado`);
    }

    return client;
  }

  private normalizePhone(phone: string): string {
    const digits = phone.replace(/\D/g, '');
    if (digits.startsWith('549')) return digits;
    if (digits.startsWith('54')) return '549' + digits.slice(2);
    return '549' + digits;
  }

  async create(dto: CreateClientDto): Promise<Cliente> {
    const client = this.clientRepository.create({
      ...dto,
      telefono: this.normalizePhone(dto.telefono),
      ...(dto.telefono_auxiliar
        ? { telefono_auxiliar: this.normalizePhone(dto.telefono_auxiliar) }
        : {}),
    });

    return await this.clientRepository.save(client);
  }

  async update(id: string, dto: UpdateClientDto): Promise<Cliente> {
    const client = await this.findOne(id);

    Object.assign(client, {
      ...dto,
      ...(dto.telefono ? { telefono: this.normalizePhone(dto.telefono) } : {}),
      ...(dto.telefono_auxiliar
        ? { telefono_auxiliar: this.normalizePhone(dto.telefono_auxiliar) }
        : dto.telefono_auxiliar === ''
          ? { telefono_auxiliar: null }
          : {}),
    });

    return await this.clientRepository.save(client);
  }

  async remove(id: string): Promise<{ message: string }> {
    const client = await this.findOne(id);

    return await this.dataSource.transaction(async (manager) => {
      const activeOrdersCount = await manager
        .createQueryBuilder(OrdenTrabajo, 'order')
        .innerJoin('order.vehiculo', 'vehicle')
        .where('vehicle.cliente_id = :clientId', { clientId: id })
        .andWhere('order.estado NOT IN (:...statuses)', {
          statuses: TERMINAL_WORK_ORDER_STATUSES,
        })
        .setLock('pessimistic_read')
        .getCount();

      if (activeOrdersCount > 0) {
        throw new ConflictException(
          `No se puede eliminar al cliente porque tiene ${activeOrdersCount} orden${activeOrdersCount > 1 ? 'es' : ''} de trabajo activa${activeOrdersCount > 1 ? 's' : ''}`,
        );
      }

      await manager.remove(client);

      return {
        message: `Cliente ${client.nombre_completo} eliminado correctamente`,
      };
    });
  }

  async findWorkOrders(clientId: string) {
    await this.findOne(clientId);

    return this.workOrderRepository
      .createQueryBuilder('order')
      .leftJoinAndSelect('order.vehiculo', 'vehicle')
      .leftJoinAndSelect('order.etapa_actual', 'stage')
      .where('vehicle.cliente_id = :clientId', { clientId })
      .orderBy('order.fecha_creacion', 'DESC')
      .getMany();
  }
}
