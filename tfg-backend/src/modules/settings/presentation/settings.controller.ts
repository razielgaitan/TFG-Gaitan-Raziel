import {
  Body,
  Controller,
  Delete,
  Get,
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
import { SettingsService } from '../application/services/settings.service';
import { CreateStageDto } from '../dto/create-stage.dto';
import { UpdateStageDto } from '../dto/update-stage.dto';
import { ReorderStagesDto } from '../dto/reorder-stages.dto';
import { CreateLocationDto } from '../dto/create-location.dto';
import { UpdateLocationDto } from '../dto/update-location.dto';
import { CreateInspectionPointDto } from '../dto/create-inspection-point.dto';
import { UpdateInspectionPointDto } from '../dto/update-inspection-point.dto';

@UseGuards(AuthGuard('jwt'), RolesGuard)
@Roles(UserRole.DUEÑO, UserRole.ADMINISTRADOR)
@Controller('settings')
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  @Post('stages')
  createStage(@Body() dto: CreateStageDto) {
    return this.settingsService.createStage(dto);
  }

  @Patch('stages/reorder')
  reorderStages(@Body() dto: ReorderStagesDto) {
    return this.settingsService.reorderStages(dto);
  }

  @Patch('stages/:id')
  updateStage(@Param('id') id: string, @Body() dto: UpdateStageDto) {
    return this.settingsService.updateStage(id, dto);
  }

  @Delete('stages/:id')
  removeStage(@Param('id') id: string) {
    return this.settingsService.removeStage(id);
  }

  @Get('ubicaciones')
  @Roles(
    UserRole.DUEÑO,
    UserRole.ADMINISTRADOR,
    UserRole.JEFE_TALLER,
    UserRole.ENCARGADO_AREA,
    UserRole.OPERARIO,
  )
  getLocations() {
    return this.settingsService.getLocations();
  }

  @Post('ubicaciones')
  createLocation(@Body() dto: CreateLocationDto) {
    return this.settingsService.createLocation(dto);
  }

  @Patch('ubicaciones/:id')
  updateLocation(@Param('id') id: string, @Body() dto: UpdateLocationDto) {
    return this.settingsService.updateLocation(id, dto);
  }

  @Delete('ubicaciones/:id')
  removeLocation(@Param('id') id: string) {
    return this.settingsService.removeLocation(id);
  }

  @Get('vehicle-sections')
  getSeccionVehiculos() {
    return this.settingsService.getSeccionVehiculos();
  }

  @Get('matriz-presupuesto')
  getMatrizConfig() {
    return this.settingsService.getMatrizConfig();
  }

  @Get('task-types')
  getTaskTypes() {
    return this.settingsService.getTaskTypes();
  }

  @Get('inspection-points')
  getInspectionPoints() {
    return this.settingsService.getInspectionPoints();
  }

  @Post('inspection-points')
  createInspectionPoint(@Body() dto: CreateInspectionPointDto) {
    return this.settingsService.createInspectionPoint(dto);
  }

  @Patch('inspection-points/:id')
  updateInspectionPoint(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateInspectionPointDto,
  ) {
    return this.settingsService.updateInspectionPoint(id, dto);
  }

  @Delete('inspection-points/:id')
  deleteInspectionPoint(@Param('id', ParseUUIDPipe) id: string) {
    return this.settingsService.deleteInspectionPoint(id);
  }
}
