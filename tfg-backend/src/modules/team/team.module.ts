import { Module } from '@nestjs/common';
import { TeamController } from './presentation/team.controller';
import { Usuario } from '../iam/domain/entities/usuario.entity';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TeamService } from './appilcation/services/team.service';
import { HashingService } from '../iam/application/services/hashing.service';

@Module({
  imports: [TypeOrmModule.forFeature([Usuario])],
  controllers: [TeamController],
  providers: [TeamService, HashingService],
})
export class TeamModule {}
