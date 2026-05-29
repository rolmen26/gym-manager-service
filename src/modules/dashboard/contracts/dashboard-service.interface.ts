import { DashboardStatsDto } from '../dto/dashboard-stats.dto';

export const DASHBOARD_SERVICE = 'DASHBOARD_SERVICE';

export interface DashboardServiceInterface {
  getStats(): Promise<DashboardStatsDto>;
}
