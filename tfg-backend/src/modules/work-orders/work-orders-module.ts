import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { OrdenTrabajo } from './domain/entities/orden-trabajo.entity';
import { Etapa } from './domain/entities/etapa.entity';
import { Tarea } from './domain/entities/tarea.entity';
import { Pieza } from '../settings/domain/entities/pieza.entity';
import { Vehiculo } from '../vehicles/domain/entities/vehiculo.entity';
import { Usuario } from '../iam/domain/entities/usuario.entity';
import { TallerConfig } from '../iam/domain/entities/taller-config.entity';
import { UbicacionTaller } from '../settings/domain/entities/ubicacion-taller.entity';
import { SeccionVehiculo } from '../settings/domain/entities/seccion-vehiculo.entity';
import { TipoTarea } from '../settings/domain/entities/tipo-tarea.entity';
import { Repuesto } from '../spare-parts/domain/entities/repuesto.entity';
import { Presupuesto } from '../quotes/domain/entities/presupuesto.entity';
import { InspeccionFinal } from './domain/entities/inspeccion-final.entity';
import { PuntoInspeccion } from './domain/entities/punto-inspeccion.entity';
import { PuntoInspeccionConfig } from '../settings/domain/entities/punto-inspeccion-config.entity';
import { WorkOrdersController } from './presentation/work-orders.controller';
import { WorkOrdersService } from './application/services/work-orders.service';
import { ClientTrackingController } from './presentation/client-tracking.controller';
import { TimelineModule } from '../timeline/timeline.module';
import { BullModule } from '@nestjs/bullmq';
import { StagesController } from './presentation/stages.controller';
import { ImageProcessor } from './processors/image.processor';
import { CommonModule } from 'src/common/common.module';
import { TasksService } from './application/services/tasks.service';
import { InspeccionService } from './application/services/inspeccion.service';
import { WorkOrderRepuestosService } from './application/services/work-order-repuestos.service';
import { WorkOrderRepuestosController } from './presentation/work-order-repuestos.controller';
import { TasksController } from './presentation/tasks.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      OrdenTrabajo,
      Etapa,
      Tarea,
      Vehiculo,
      Usuario,
      TallerConfig,
      UbicacionTaller,
      SeccionVehiculo,
      TipoTarea,
      Pieza,
      Repuesto,
      Presupuesto,
      InspeccionFinal,
      PuntoInspeccion,
      PuntoInspeccionConfig,
    ]),
    TimelineModule,
    BullModule.registerQueue({
      name: 'image-queue',
    }),
    BullModule.registerQueue({
      name: 'whatsapp-queue',
    }),
    CommonModule,
  ],
  controllers: [
    WorkOrdersController,
    ClientTrackingController,
    StagesController,
    WorkOrderRepuestosController,
    TasksController,
  ],
  providers: [
    WorkOrdersService,
    ImageProcessor,
    TasksService,
    InspeccionService,
    WorkOrderRepuestosService,
  ],
  exports: [TasksService],
})
export class WorkOrdersModule {}
