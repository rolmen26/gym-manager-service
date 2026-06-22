import { MemberRank } from '../entities/member-rank.entity';
import { DisciplineSnapshot } from './discipline-snapshot.interface';

export const MEMBER_RANK_REPOSITORY = 'MEMBER_RANK_REPOSITORY';

export interface MemberRankRepositoryInterface {
  findByUuid(uuid: string): Promise<MemberRank | null>;
  findPaginated(
    page: number,
    limit: number,
    memberUuid?: string,
    disciplineUuid?: string,
  ): Promise<[MemberRank[], number]>;
  save(rank: MemberRank): Promise<MemberRank>;
  softRemove(rank: MemberRank): Promise<void>;
  existsRank(
    memberUuid: string,
    disciplineUuid: string,
    rank: string,
  ): Promise<boolean>;
  memberExists(memberUuid: string): Promise<boolean>;
  findDiscipline(disciplineUuid: string): Promise<DisciplineSnapshot | null>;
}
