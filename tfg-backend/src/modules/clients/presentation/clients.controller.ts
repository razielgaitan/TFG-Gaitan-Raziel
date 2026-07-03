import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Query,
  Param,
  Body,
  UseGuards,
  ParseUUIDPipe,
  HttpCode,
  HttpStatus,
  ValidationPipe,
} from '@nestjs/common';
import { ClientsService } from '../application/services/clients.service';
import type { ActiveUserData } from 'src/modules/iam/interfaces/active-user-data.interface';
import { ActiveUser } from 'src/modules/iam/infrastructure/authentication/decorators/active-user.decorator';
import { AuthGuard } from '@nestjs/passport';
import { CreateClientDto } from '../dto/create-client.dto';
import { UpdateClientDto } from '../dto/update-client.dto';
import { ListClientsDto } from '../dto/list-clients.dto';

@UseGuards(AuthGuard('jwt'))
@Controller('clients')
export class ClientsController {
  constructor(private readonly clientsService: ClientsService) {}

  @Get()
  findAll(
    @ActiveUser() user: ActiveUserData,
    @Query(new ValidationPipe({ transform: true, whitelist: true }))
    dto: ListClientsDto,
  ) {
    return this.clientsService.findAll(user, dto);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.clientsService.findOne(id);
  }

  @Get(':id/work-orders')
  findWorkOrders(@Param('id', ParseUUIDPipe) id: string) {
    return this.clientsService.findWorkOrders(id);
  }

  @Post()
  create(@Body() createClientDto: CreateClientDto) {
    return this.clientsService.create(createClientDto);
  }

  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateClientDto: UpdateClientDto,
  ) {
    return this.clientsService.update(id, updateClientDto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.clientsService.remove(id);
  }
}
