import { CreateMemberDto } from '../dto/create-member.dto';
import { MemberResponseDto } from '../dto/member-response.dto';
import { UpdateMemberDto } from '../dto/update-member.dto';
import { PaginatedResponseDto } from '../../../shared/dto/paginated-response.dto';

export const MEMBER_SERVICE = 'MEMBER_SERVICE';

export interface MemberServiceInterface {
  create(dto: CreateMemberDto): Promise<MemberResponseDto>;
  findByUuid(uuid: string): Promise<MemberResponseDto>;
  findAll(
    page: number,
    limit: number,
  ): Promise<PaginatedResponseDto<MemberResponseDto>>;
  update(uuid: string, dto: UpdateMemberDto): Promise<MemberResponseDto>;
  delete(uuid: string): Promise<void>;
  activate(uuid: string): Promise<MemberResponseDto>;
  deactivate(uuid: string): Promise<MemberResponseDto>;
  updateAvatar(uuid: string, avatarUrl: string): Promise<MemberResponseDto>;
}
