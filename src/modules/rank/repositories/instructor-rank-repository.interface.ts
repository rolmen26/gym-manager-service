import { InstructorRank } from '../entities/instructor-rank.entity';
import { DisciplineSnapshot } from './discipline-snapshot.interface';

export const INSTRUCTOR_RANK_REPOSITORY = 'INSTRUCTOR_RANK_REPOSITORY';

export interface InstructorRankRepositoryInterface {
  findByUuid(uuid: string): Promise<InstructorRank | null>;
  findPaginated(
    page: number,
    limit: number,
    instructorUuid?: string,
    disciplineUuid?: string,
  ): Promise<[InstructorRank[], number]>;
  save(rank: InstructorRank): Promise<InstructorRank>;
  softRemove(rank: InstructorRank): Promise<void>;
  existsRank(
    instructorUuid: string,
    disciplineUuid: string,
    rank: string,
  ): Promise<boolean>;
  instructorExists(instructorUuid: string): Promise<boolean>;
  findDiscipline(disciplineUuid: string): Promise<DisciplineSnapshot | null>;
}
