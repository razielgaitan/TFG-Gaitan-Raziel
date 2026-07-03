import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Turno } from './domain/entities/turno.entity';
import { TurnosService } from './application/services/turnos.service';
import { TurnosController } from './presentation/turnos.controller';
import { TimelineModule } from '../timeline/timeline.module';
import { TallerConfig } from '../iam/domain/entities/taller-config.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Turno, TallerConfig]), TimelineModule],
  controllers: [TurnosController],
  providers: [TurnosService],
  exports: [TypeOrmModule],
})
export class AppointmentsModule {}
