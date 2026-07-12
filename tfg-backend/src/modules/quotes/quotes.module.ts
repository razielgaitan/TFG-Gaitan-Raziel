import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Presupuesto } from './domain/entities/presupuesto.entity';
import { FotoInspeccion } from './domain/entities/foto-inspeccion.entity';
import { Vehiculo } from '../vehicles/domain/entities/vehiculo.entity';
import { Usuario } from '../iam/domain/entities/usuario.entity';
import { Repuesto } from '../spare-parts/domain/entities/repuesto.entity';
import { Tarea } from '../work-orders/domain/entities/tarea.entity';
import { TipoTarea } from '../settings/domain/entities/tipo-tarea.entity';
import { Pieza } from '../settings/domain/entities/pieza.entity';
import { SeccionVehiculo } from '../settings/domain/entities/seccion-vehiculo.entity';
import { QuotesService } from './application/services/quotes.service';
import { QuoteFotosService } from './application/services/quote-fotos.service';
import { QuoteRepuestosService } from './application/services/quote-repuestos.service';
import { QuoteTareasService } from './application/services/quote-tareas.service';
import { QuotesController } from './presentation/quotes.controller';
import { CommonModule } from 'src/common/common.module';
import { TimelineModule } from '../timeline/timeline.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Presupuesto,
      FotoInspeccion,
      Vehiculo,
      Usuario,
      Repuesto,
      Tarea,
      TipoTarea,
      Pieza,
      SeccionVehiculo,
    ]),
    TimelineModule,
    CommonModule,
  ],
  controllers: [QuotesController],
  providers: [
    QuotesService,
    QuoteFotosService,
    QuoteRepuestosService,
    QuoteTareasService,
  ],
  exports: [QuotesService],
})
export class QuotesModule {}
