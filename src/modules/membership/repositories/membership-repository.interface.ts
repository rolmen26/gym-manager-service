import { Membership } from '../entities/membership.entity';

export const MEMBERSHIP_REPOSITORY = 'MEMBERSHIP_REPOSITORY';

export interface MembershipRepositoryInterface {
  findByUuid(uuid: string): Promise<Membership | null>;
  findPaginated(
    page: number,
    limit: number,
    memberUuid?: string,
  ): Promise<[Membership[], number]>;
  save(membership: Membership): Promise<Membership>;
  memberExists(memberUuid: string): Promise<boolean>;
}
