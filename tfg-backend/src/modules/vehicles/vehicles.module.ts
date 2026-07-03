import { Module } from '@nestjs/common';
import { VehiclesController } from './presentation/vehicles.controller';
import { VehiclesService } from './application/services/vehicles.service';
import { TypeOrmModule } from '@nestjs/typeorm/dist/typeorm.module';
import { Vehiculo } from './domain/entities/vehiculo.entity';
import { Cliente } from '../clients/domain/entities/cliente.entity';
import { OrdenTrabajo } from '../work-orders/domain/entities/orden-trabajo.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Vehiculo, Cliente, OrdenTrabajo])],
  controllers: [VehiclesController],
  providers: [VehiclesService],
})
export class VehiclesModule {}
