import { Member } from '../entities/member.entity';

export const MEMBER_REPOSITORY = 'MEMBER_REPOSITORY';

export interface MemberRepositoryInterface {
  findByUuid(uuid: string): Promise<Member | null>;
  findByEmail(email: string): Promise<Member | null>;
  findPaginated(page: number, limit: number): Promise<[Member[], number]>;
  save(member: Member): Promise<Member>;
  softRemove(member: Member): Promise<void>;
}
