import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DashboardController } from './presentation/dashboard.controller';
import { DashboardService } from './application/services/dashboard.service';
import { OrdenTrabajo } from '../work-orders/domain/entities/orden-trabajo.entity';
import { Tarea } from '../work-orders/domain/entities/tarea.entity';

@Module({
  imports: [TypeOrmModule.forFeature([OrdenTrabajo, Tarea])],
  controllers: [DashboardController],
  providers: [DashboardService],
  exports: [DashboardService],
})
export class DashboardModule {}
