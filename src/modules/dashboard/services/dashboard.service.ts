import { Inject, Injectable } from '@nestjs/common';
import { DashboardServiceInterface } from '../contracts/dashboard-service.interface';
import { DashboardStatsDto } from '../dto/dashboard-stats.dto';
import {
  DASHBOARD_REPOSITORY,
  type DashboardRepositoryInterface,
} from '../repositories/dashboard-repository.interface';

@Injectable()
export class DashboardService implements DashboardServiceInterface {
  constructor(
    @Inject(DASHBOARD_REPOSITORY)
    private readonly dashboardRepository: DashboardRepositoryInterface,
  ) {}

  async getStats(): Promise<DashboardStatsDto> {
    const stats = await this.dashboardRepository.getMemberStats();
    return {
      totalMembers: stats.totalMembers,
      newThisMonth: stats.newThisMonth,
      activeMembers: stats.activeMembers,
      inactiveMembers: stats.inactiveMembers,
      suspendedMembers: stats.suspendedMembers,
    };
  }
}
