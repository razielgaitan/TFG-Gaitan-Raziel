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
  Query,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { TeamService } from '../appilcation/services/team.service';
import { CreateEmployeeDto } from '../dto/create-employee.dto';
import {
  ActiveUser,
  Roles,
} from 'src/modules/iam/infrastructure/authentication/decorators/active-user.decorator';
import type { ActiveUserData } from 'src/modules/iam/interfaces/active-user-data.interface';
import { RolesGuard } from 'src/modules/iam/infrastructure/authentication/guards/roles.guard';
import { UserRole } from 'src/modules/iam/domain/enums/user-role.enum';
import { UpdateEmployeeDto } from '../dto/update-employee.dto';
import { GetTeamQueryDto } from '../dto/get-team-query.dto';

@UseGuards(AuthGuard('jwt'), RolesGuard)
@Controller('team')
export class TeamController {
  constructor(private readonly teamService: TeamService) {}

  @Post()
  @Roles(UserRole.DUEÑO, UserRole.ADMINISTRADOR)
  create(
    @ActiveUser() user: ActiveUserData,
    @Body() createEmployeeDto: CreateEmployeeDto,
  ) {
    return this.teamService.create(user, createEmployeeDto);
  }

  @Get()
  @Roles(UserRole.DUEÑO, UserRole.ADMINISTRADOR)
  findAll(@ActiveUser() user: ActiveUserData, @Query() query: GetTeamQueryDto) {
    return this.teamService.findAll(query.roles);
  }

  @Get('operators')
  @Roles(
    UserRole.DUEÑO,
    UserRole.ADMINISTRADOR,
    UserRole.JEFE_TALLER,
    UserRole.ENCARGADO_AREA,
  )
  findOperators() {
    return this.teamService.findAll([UserRole.OPERARIO]);
  }

  @Patch(':id/toggle-status')
  @Roles(UserRole.DUEÑO, UserRole.ADMINISTRADOR)
  toggleStatus(@Param('id') id: string, @ActiveUser() user: ActiveUserData) {
    return this.teamService.toggleStatus(user, id);
  }

  @Patch(':id')
  @Roles(UserRole.DUEÑO, UserRole.ADMINISTRADOR)
  updateEmployee(
    @Param('id') id: string,
    @ActiveUser() user: ActiveUserData,
    @Body() updateEmployeeDto: UpdateEmployeeDto,
  ) {
    return this.teamService.updateEmployee(user, id, updateEmployeeDto);
  }

  @Delete(':id')
  @Roles(UserRole.DUEÑO, UserRole.ADMINISTRADOR)
  @HttpCode(HttpStatus.OK)
  remove(@Param('id') id: string, @ActiveUser() user: ActiveUserData) {
    return this.teamService.remove(user, id);
  }
}
