import { CreateMembershipDto } from '../dto/create-membership.dto';
import { MembershipQueryDto } from '../dto/membership-query.dto';
import { MembershipResponseDto } from '../dto/membership-response.dto';
import { PaginatedResponseDto } from '../../../shared/dto/paginated-response.dto';

export const MEMBERSHIP_SERVICE = 'MEMBERSHIP_SERVICE';

export interface MembershipServiceInterface {
  create(dto: CreateMembershipDto): Promise<MembershipResponseDto>;
  findByUuid(uuid: string): Promise<MembershipResponseDto>;
  findAll(
    query: MembershipQueryDto,
  ): Promise<PaginatedResponseDto<MembershipResponseDto>>;
  cancel(uuid: string): Promise<MembershipResponseDto>;
  freeze(uuid: string): Promise<MembershipResponseDto>;
  unfreeze(uuid: string): Promise<MembershipResponseDto>;
}
