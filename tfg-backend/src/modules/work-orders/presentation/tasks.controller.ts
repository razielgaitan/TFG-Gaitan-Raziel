import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import {
  ActiveUser,
  Roles,
} from 'src/modules/iam/infrastructure/authentication/decorators/active-user.decorator';
import type { ActiveUserData } from 'src/modules/iam/interfaces/active-user-data.interface';
import { RolesGuard } from 'src/modules/iam/infrastructure/authentication/guards/roles.guard';
import { UserRole } from 'src/modules/iam/domain/enums/user-role.enum';
import { TasksService } from '../application/services/tasks.service';
import { CreateTaskDto } from '../dto/create-task.dto';
import { UpdateTaskStatusDto } from '../dto/update-task-status.dto';

@UseGuards(AuthGuard('jwt'), RolesGuard)
@Controller('operators')
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Post(':operatorId/tasks')
  @Roles(UserRole.DUEÑO, UserRole.ADMINISTRADOR, UserRole.JEFE_TALLER)
  createTask(
    @Param('operatorId') operatorId: string,
    @ActiveUser() user: ActiveUserData,
    @Body() createTaskDto: CreateTaskDto,
  ) {
    return this.tasksService.createTask(user, operatorId, createTaskDto);
  }

  @Get(':operatorId/tasks')
  @Roles(
    UserRole.DUEÑO,
    UserRole.ADMINISTRADOR,
    UserRole.JEFE_TALLER,
    UserRole.OPERARIO,
  )
  getTasksByOperator(
    @Param('operatorId') operatorId: string,
    @ActiveUser() user: ActiveUserData,
  ) {
    return this.tasksService.getTasksByOperator(user, operatorId);
  }

  @Patch('tasks/:taskId/status')
  @Roles(
    UserRole.DUEÑO,
    UserRole.ADMINISTRADOR,
    UserRole.JEFE_TALLER,
    UserRole.OPERARIO,
  )
  updateTaskStatus(
    @Param('taskId') taskId: string,
    @ActiveUser() user: ActiveUserData,
    @Body() updateTaskStatusDto: UpdateTaskStatusDto,
  ) {
    return this.tasksService.updateTaskStatus(user, taskId, updateTaskStatusDto);
  }

  @Delete('tasks/:taskId')
  @Roles(UserRole.DUEÑO, UserRole.ADMINISTRADOR)
  @HttpCode(HttpStatus.OK)
  deleteTask(@Param('taskId') taskId: string) {
    return this.tasksService.deleteTask(taskId);
  }
}
