import { DashboardRepositoryInterface } from '../../../../src/modules/dashboard/repositories/dashboard-repository.interface';
import { DashboardService } from '../../../../src/modules/dashboard/services/dashboard.service';

describe('DashboardService', () => {
  let service: DashboardService;
  let dashboardRepository: jest.Mocked<DashboardRepositoryInterface>;

  beforeEach(() => {
    dashboardRepository = {
      getMemberStats: jest.fn(),
    };
    service = new DashboardService(dashboardRepository);
  });

  it('maps repository counts to the DTO', async () => {
    dashboardRepository.getMemberStats.mockResolvedValue({
      totalMembers: 10,
      newThisMonth: 3,
      activeMembers: 7,
      inactiveMembers: 2,
      suspendedMembers: 1,
    });

    const stats = await service.getStats();

    expect(stats).toEqual({
      totalMembers: 10,
      newThisMonth: 3,
      activeMembers: 7,
      inactiveMembers: 2,
      suspendedMembers: 1,
    });
    expect(dashboardRepository.getMemberStats).toHaveBeenCalledTimes(1);
  });
});
