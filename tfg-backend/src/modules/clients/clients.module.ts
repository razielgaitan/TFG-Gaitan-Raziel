import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ClientsService } from './application/services/clients.service';
import { ClientsController } from './presentation/clients.controller';
import { Cliente } from './domain/entities/cliente.entity';
import { OrdenTrabajo } from '../work-orders/domain/entities/orden-trabajo.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Cliente, OrdenTrabajo])],
  controllers: [ClientsController],
  providers: [ClientsService],
})
export class ClientsModule {}
