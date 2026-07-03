import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Etapa } from 'src/modules/work-orders/domain/entities/etapa.entity';
import { UbicacionTaller } from 'src/modules/settings/domain/entities/ubicacion-taller.entity';
import { SeccionVehiculo } from 'src/modules/settings/domain/entities/seccion-vehiculo.entity';
import { TipoTarea } from 'src/modules/settings/domain/entities/tipo-tarea.entity';
import { PuntoInspeccionConfig } from 'src/modules/settings/domain/entities/punto-inspeccion-config.entity';
import { SettingsService } from './application/services/settings.service';
import { SettingsController } from './presentation/settings.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Etapa,
      UbicacionTaller,
      SeccionVehiculo,
      TipoTarea,
      PuntoInspeccionConfig,
    ]),
  ],
  controllers: [SettingsController],
  providers: [SettingsService],
  exports: [TypeOrmModule],
})
export class SettingsModule {}
