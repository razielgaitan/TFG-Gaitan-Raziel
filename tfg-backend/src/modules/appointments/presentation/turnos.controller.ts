import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ActiveUser } from 'src/modules/iam/infrastructure/authentication/decorators/active-user.decorator';
import type { ActiveUserData } from 'src/modules/iam/interfaces/active-user-data.interface';
import { TurnosService } from '../application/services/turnos.service';
import { CreateTurnoDto } from '../dto/create-turno.dto';
import { UpdateTurnoDto } from '../dto/update-turno.dto';
import { QueryTurnosDto } from '../dto/query-turnos.dto';
import { CancelTurnoDto } from '../dto/cancel-turno.dto';

@UseGuards(AuthGuard('jwt'))
@Controller('appointments')
export class TurnosController {
  constructor(private readonly turnosService: TurnosService) {}

  @Post()
  create(@Body() dto: CreateTurnoDto, @ActiveUser() user: ActiveUserData) {
    return this.turnosService.create(dto, user);
  }

  @Get()
  findAll(@Query() query: QueryTurnosDto) {
    return this.turnosService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.turnosService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateTurnoDto) {
    return this.turnosService.update(id, dto);
  }

  @Patch(':id/cancel')
  cancel(@Param('id', ParseUUIDPipe) id: string, @Body() dto: CancelTurnoDto) {
    return this.turnosService.cancel(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.turnosService.remove(id);
  }
}
