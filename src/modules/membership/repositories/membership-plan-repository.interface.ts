import { MembershipPlan } from '../entities/membership-plan.entity';

export const MEMBERSHIP_PLAN_REPOSITORY = 'MEMBERSHIP_PLAN_REPOSITORY';

export interface MembershipPlanRepositoryInterface {
  findByUuid(uuid: string): Promise<MembershipPlan | null>;
  findByName(name: string): Promise<MembershipPlan | null>;
  findPaginated(
    page: number,
    limit: number,
  ): Promise<[MembershipPlan[], number]>;
  save(plan: MembershipPlan): Promise<MembershipPlan>;
  softRemove(plan: MembershipPlan): Promise<void>;
}
