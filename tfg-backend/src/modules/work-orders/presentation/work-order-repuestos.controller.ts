import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Roles } from 'src/modules/iam/infrastructure/authentication/decorators/active-user.decorator';
import { RolesGuard } from 'src/modules/iam/infrastructure/authentication/guards/roles.guard';
import { UserRole } from 'src/modules/iam/domain/enums/user-role.enum';
import { WorkOrderRepuestosService } from '../application/services/work-order-repuestos.service';
import { CreateSparePartDto } from 'src/modules/spare-parts/dto/create-spare-part.dto';
import { EstadoRepuesto } from 'src/modules/spare-parts/domain/enums/part-status.enum';

@UseGuards(AuthGuard('jwt'), RolesGuard)
@Controller('work-orders')
export class WorkOrderRepuestosController {
  constructor(
    private readonly workOrderRepuestosService: WorkOrderRepuestosService,
  ) {}

  @Post(':workOrderId/repuestos')
  @Roles(
    UserRole.DUEÑO,
    UserRole.ADMINISTRADOR,
    UserRole.JEFE_TALLER,
    UserRole.ENCARGADO_AREA,
  )
  addRepuesto(
    @Param('workOrderId', ParseUUIDPipe) workOrderId: string,
    @Body() dto: CreateSparePartDto,
  ) {
    return this.workOrderRepuestosService.addRepuesto(workOrderId, dto);
  }

  @Get(':workOrderId/repuestos')
  @Roles(
    UserRole.DUEÑO,
    UserRole.ADMINISTRADOR,
    UserRole.JEFE_TALLER,
    UserRole.ENCARGADO_AREA,
    UserRole.OPERARIO,
  )
  findByWorkOrder(@Param('workOrderId', ParseUUIDPipe) workOrderId: string) {
    return this.workOrderRepuestosService.findByWorkOrder(workOrderId);
  }

  @Patch(':workOrderId/repuestos/received')
  @Roles(
    UserRole.DUEÑO,
    UserRole.ADMINISTRADOR,
    UserRole.JEFE_TALLER,
    UserRole.ENCARGADO_AREA,
  )
  markAllReceived(@Param('workOrderId', ParseUUIDPipe) workOrderId: string) {
    return this.workOrderRepuestosService.markAllReceived(workOrderId);
  }

  @Patch(':workOrderId/repuestos/:repuestoId/status')
  @Roles(
    UserRole.DUEÑO,
    UserRole.ADMINISTRADOR,
    UserRole.JEFE_TALLER,
    UserRole.ENCARGADO_AREA,
  )
  updateStatus(
    @Param('workOrderId', ParseUUIDPipe) workOrderId: string,
    @Param('repuestoId', ParseUUIDPipe) repuestoId: string,
    @Body('status') status: EstadoRepuesto,
  ) {
    return this.workOrderRepuestosService.updateStatus(
      workOrderId,
      repuestoId,
      status,
    );
  }

  @Delete(':workOrderId/repuestos/:repuestoId')
  @Roles(
    UserRole.DUEÑO,
    UserRole.ADMINISTRADOR,
    UserRole.JEFE_TALLER,
    UserRole.ENCARGADO_AREA,
  )
  @HttpCode(HttpStatus.OK)
  removeRepuesto(
    @Param('workOrderId', ParseUUIDPipe) workOrderId: string,
    @Param('repuestoId', ParseUUIDPipe) repuestoId: string,
  ) {
    return this.workOrderRepuestosService.removeRepuesto(
      workOrderId,
      repuestoId,
    );
  }
}
