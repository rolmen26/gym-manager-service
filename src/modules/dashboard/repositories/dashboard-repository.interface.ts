export const DASHBOARD_REPOSITORY = 'DASHBOARD_REPOSITORY';

export interface MemberStatsRow {
  totalMembers: number;
  newThisMonth: number;
  activeMembers: number;
  inactiveMembers: number;
  suspendedMembers: number;
}

export interface DashboardRepositoryInterface {
  getMemberStats(): Promise<MemberStatsRow>;
}
