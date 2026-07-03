import { Controller, Get, UseGuards } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuthGuard } from '@nestjs/passport';

import { Etapa } from '../domain/entities/etapa.entity';
@UseGuards(AuthGuard('jwt'))
@Controller('stages')
export class StagesController {
  constructor(
    @InjectRepository(Etapa)
    private readonly stageRepository: Repository<Etapa>,
  ) {}

  @Get()
  async getStages() {
    return this.stageRepository.find({
      relations: ['encargado', 'tipos_tarea'],
      order: { orden: 'ASC' },
    });
  }
}
