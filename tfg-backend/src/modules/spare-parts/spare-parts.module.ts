import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Repuesto } from './domain/entities/repuesto.entity';
import { SparePartsService } from './application/services/spare-parts.service';
import { SparePartsController } from './presentation/spare-parts.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Repuesto])],
  controllers: [SparePartsController],
  providers: [SparePartsService],
  exports: [SparePartsService],
})
export class SparePartsModule {}
