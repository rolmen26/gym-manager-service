import { CreateMemberRankDto } from '../dto/create-member-rank.dto';
import { MemberRankQueryDto } from '../dto/member-rank-query.dto';
import { MemberRankResponseDto } from '../dto/member-rank-response.dto';
import { PaginatedResponseDto } from '../../../shared/dto/paginated-response.dto';

export const MEMBER_RANK_SERVICE = 'MEMBER_RANK_SERVICE';

export interface MemberRankServiceInterface {
  create(dto: CreateMemberRankDto): Promise<MemberRankResponseDto>;
  findByUuid(uuid: string): Promise<MemberRankResponseDto>;
  findAll(
    query: MemberRankQueryDto,
  ): Promise<PaginatedResponseDto<MemberRankResponseDto>>;
  delete(uuid: string): Promise<void>;
}
