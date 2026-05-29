import { CreateMembershipPlanDto } from '../dto/create-membership-plan.dto';
import { MembershipPlanResponseDto } from '../dto/membership-plan-response.dto';
import { UpdateMembershipPlanDto } from '../dto/update-membership-plan.dto';
import { PaginatedResponseDto } from '../../../shared/dto/paginated-response.dto';

export const MEMBERSHIP_PLAN_SERVICE = 'MEMBERSHIP_PLAN_SERVICE';

export interface MembershipPlanServiceInterface {
  create(dto: CreateMembershipPlanDto): Promise<MembershipPlanResponseDto>;
  findByUuid(uuid: string): Promise<MembershipPlanResponseDto>;
  findAll(
    page: number,
    limit: number,
  ): Promise<PaginatedResponseDto<MembershipPlanResponseDto>>;
  update(
    uuid: string,
    dto: UpdateMembershipPlanDto,
  ): Promise<MembershipPlanResponseDto>;
  delete(uuid: string): Promise<void>;
  activate(uuid: string): Promise<MembershipPlanResponseDto>;
  deactivate(uuid: string): Promise<MembershipPlanResponseDto>;
}
