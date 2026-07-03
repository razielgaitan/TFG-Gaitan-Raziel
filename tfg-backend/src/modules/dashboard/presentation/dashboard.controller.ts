import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { DashboardService } from '../application/services/dashboard.service';
import { Roles } from 'src/modules/iam/infrastructure/authentication/decorators/active-user.decorator';
import { AuthGuard } from '@nestjs/passport';
import { UserRole } from 'src/modules/iam/domain/enums/user-role.enum';
import { RolesGuard } from 'src/modules/iam/infrastructure/authentication/guards/roles.guard';
import { QueryOperariosDashboardDto } from '../dto/query-operarios-dashboard.dto';

@Controller('dashboard')
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Roles(UserRole.DUEÑO)
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('resumen')
  getResumen() {
    return this.dashboardService.getResumen();
  }

  @Get('operarios')
  getOperarios(@Query() query: QueryOperariosDashboardDto) {
    return this.dashboardService.getOperarios(query);
  }
}
