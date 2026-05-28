import { Controller, Get, Inject } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  DASHBOARD_SERVICE,
  type DashboardServiceInterface,
} from '../contracts/dashboard-service.interface';
import { DashboardStatsDto } from '../dto/dashboard-stats.dto';
import { Roles } from '../../../shared/decorators/roles.decorator';
import { UserRole } from '../../../shared/enums/user-role.enum';

@ApiTags('dashboard')
@ApiBearerAuth()
@Roles(UserRole.Admin, UserRole.Staff)
@Controller('dashboard')
export class DashboardController {
  constructor(
    @Inject(DASHBOARD_SERVICE)
    private readonly dashboardService: DashboardServiceInterface,
  ) {}

  @Get('stats')
  @ApiOperation({ summary: 'Métricas generales del gimnasio' })
  getStats(): Promise<DashboardStatsDto> {
    return this.dashboardService.getStats();
  }
}
