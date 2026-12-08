import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  MaxFileSizeValidator,
  Param,
  ParseFilePipe,
  Patch,
  Post,
  Query,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ActiveUser } from '../../iam/infrastructure/authentication/decorators/active-user.decorator';
import type { ActiveUserData } from '../../iam/interfaces/active-user-data.interface';
import { WorkOrdersService } from '../application/services/work-orders.service';
import { CreateWorkOrderDto } from '../dto/create-work-order.dto';
import { ChangeStageDto } from '../dto/change-stage.dto';
import { UpdateWorkOrderDto } from '../dto/update-work-order.dto';
import { extname } from 'path';
import { diskStorage } from 'multer';
import { FileInterceptor } from '@nestjs/platform-express';
import { CustomImageValidator } from 'src/common/validators/image-file.validator';
import { GetWorkOrdersDto } from '../dto/get-work-orders.dto';
import type { Response } from 'express';
import { PdfService } from 'src/common/services/pdf.service';
import { Roles } from 'src/modules/iam/infrastructure/authentication/decorators/active-user.decorator';
import { RolesGuard } from 'src/modules/iam/infrastructure/authentication/guards/roles.guard';
import { UserRole } from 'src/modules/iam/domain/enums/user-role.enum';
import { TasksService } from '../application/services/tasks.service';
import { UpdateLocationDto } from '../dto/update-vehicle-location.dto';
import { UpdateWorkOrderStatusDto } from '../dto/update-work-order-status.dto';
import { GetTasksDto } from '../dto/get-tasks.dto';
import { AssignTaskOperatorDto } from '../dto/assign-task-operator.dto';
import { UpdateTaskStatusDto } from '../dto/update-task-status.dto';
import { WorkOrderStatus } from '../domain/enums/work-order-status.enum';
import { InspeccionService } from '../application/services/inspeccion.service';
import { ResolveInspectionPointDto } from '../dto/resolve-inspection-point.dto';
import { ParseUUIDPipe } from '@nestjs/common';

@UseGuards(AuthGuard('jwt'))
@Controller('work-orders')
export class WorkOrdersController {
  constructor(
    private readonly workOrdersService: WorkOrdersService,
    private readonly tasksService: TasksService,
    private readonly pdfService: PdfService,
    private readonly inspeccionService: InspeccionService,
  ) {}

  @Post()
  create(
    @Body() createDto: CreateWorkOrderDto,
    @ActiveUser() user: ActiveUserData,
  ) {
    return this.workOrdersService.create(createDto, user);
  }

  @Get('pending-quote/:vehiculoId')
  getPendingQuote(@Param('vehiculoId', ParseUUIDPipe) vehiculoId: string) {
    return this.workOrdersService.getPendingQuoteForVehicle(vehiculoId);
  }

  @Get('statuses')
  getStatuses() {
    return Object.values(WorkOrderStatus);
  }

  @Get()
  findAll(@Query() filters: GetWorkOrdersDto) {
    return this.workOrdersService.findAll(filters);
  }

  @Patch(':id/stage')
  @Roles(UserRole.DUEÑO, UserRole.JEFE_TALLER, UserRole.ENCARGADO_AREA)
  @UseGuards(RolesGuard)
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: './uploads',
        filename: (req, file, callback) => {
          const uniqueSuffix =
            Date.now() + '-' + Math.round(Math.random() * 1e9);
          const ext = extname(file.originalname);
          callback(null, `${file.fieldname}-${uniqueSuffix}${ext}`);
        },
      }),
    }),
  )
  changeStage(
    @Param('id') id: string,
    @Body() changeStageDto: ChangeStageDto,
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({ maxSize: 1024 * 1024 * 10 }),
          new CustomImageValidator({}),
        ],
        fileIsRequired: false,
      }),
    )
    file: Express.Multer.File | undefined,
    @ActiveUser() user: ActiveUserData,
  ) {
    return this.workOrdersService.changeStage(id, changeStageDto, file, user);
  }

  @Get(':id/timeline')
  getTimeline(@Param('id') id: string) {
    return this.workOrdersService.getTimeline(id);
  }

  @Get('kanban')
  getKanban() {
    return this.workOrdersService.getKanbanBoard();
  }

  @Get('tasks')
  listTasks(@Query() filters: GetTasksDto) {
    return this.tasksService.listTasks(filters);
  }

  @Patch('tasks/:taskId/assign')
  @Roles(UserRole.DUEÑO, UserRole.JEFE_TALLER, UserRole.ENCARGADO_AREA)
  @UseGuards(RolesGuard)
  assignOperatorToTask(
    @Param('taskId') taskId: string,
    @Body() dto: AssignTaskOperatorDto,
    @ActiveUser() user: ActiveUserData,
  ) {
    return this.tasksService.assignOperatorToTask(user, taskId, dto.operatorId);
  }

  @Patch('tasks/:taskId/status')
  updateTaskStatus(
    @Param('taskId') taskId: string,
    @Body() dto: UpdateTaskStatusDto,
    @ActiveUser() user: ActiveUserData,
  ) {
    return this.tasksService.updateTaskStatus(user, taskId, dto);
  }

  @Patch(':id/status')
  changeStatus(
    @Param('id') id: string,
    @Body() dto: UpdateWorkOrderStatusDto,
    @ActiveUser() user: ActiveUserData,
  ) {
    return this.workOrdersService.changeStatus(id, dto, user);
  }

  @Get(':id/tasks')
  getTasksByWorkOrder(@Param('id') id: string) {
    return this.tasksService.getTasksByWorkOrder(id);
  }

  @Get(':id/inspection')
  getInspection(@Param('id', ParseUUIDPipe) id: string) {
    return this.inspeccionService.getByWorkOrder(id);
  }

  @Patch(':id/inspection/points/:configId')
  @Roles(UserRole.DUEÑO, UserRole.JEFE_TALLER)
  @UseGuards(RolesGuard)
  resolveInspectionPoint(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('configId', ParseUUIDPipe) configId: string,
    @Body() dto: ResolveInspectionPointDto,
    @ActiveUser() user: ActiveUserData,
  ) {
    return this.inspeccionService.resolvePoint(user, id, configId, dto);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.workOrdersService.findOne(id);
  }

  @Post(':id/photos')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: './uploads',
        filename: (req, file, callback) => {
          const uniqueSuffix =
            Date.now() + '-' + Math.round(Math.random() * 1e9);
          const ext = extname(file.originalname);
          callback(null, `${file.fieldname}-${uniqueSuffix}${ext}`);
        },
      }),
    }),
  )
  uploadPhoto(
    @Param('id') id: string,
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({ maxSize: 1024 * 1024 * 10 }),
          new CustomImageValidator({}),
        ],
      }),
    )
    file: Express.Multer.File,
    @Body('taskId') taskId: string | undefined,
    @ActiveUser() user: ActiveUserData,
  ) {
    return this.workOrdersService.uploadEvidence(id, file, user, taskId);
  }

  @Patch(':id/close')
  closeOrder(@Param('id') id: string, @ActiveUser() user: ActiveUserData) {
    return this.workOrdersService.closeOrder(id, user);
  }

  @Get(':id/traveler-sheet')
  async downloadTravelerSheet(@Param('id') id: string, @Res() res: Response) {
    const order = await this.workOrdersService.findOne(id);
    await this.pdfService.generateTravelerSheet(order, res);
  }

  @Get(':id/admin-sheet')
  @Roles(UserRole.DUEÑO, UserRole.ADMINISTRADOR)
  @UseGuards(RolesGuard)
  async downloadAdminSheet(@Param('id') id: string, @Res() res: Response) {
    const { order, taller } =
      await this.workOrdersService.findOneForAdminSheet(id);
    this.pdfService.generateAdminSheet(order, res, taller);
  }

  @Patch(':id/location')
  updateVehicleLocation(
    @Param('id') id: string,
    @Body() dto: UpdateLocationDto,
  ) {
    return this.workOrdersService.updateVehicleLocation(id, dto.locationId);
  }

  @Patch(':id')
  @Roles(UserRole.DUEÑO, UserRole.ADMINISTRADOR)
  @UseGuards(RolesGuard)
  updateOrder(
    @Param('id') id: string,
    @Body() updateWorkOrderDto: UpdateWorkOrderDto,
  ) {
    return this.workOrdersService.updateOrder(id, updateWorkOrderDto);
  }

  @Delete(':id')
  @Roles(UserRole.DUEÑO, UserRole.ADMINISTRADOR)
  @UseGuards(RolesGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  deleteOrder(@Param('id') id: string) {
    return this.workOrdersService.delete(id);
  }
}
