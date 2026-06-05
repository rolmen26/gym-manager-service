import { Discipline } from '../entities/discipline.entity';

export const DISCIPLINE_REPOSITORY = 'DISCIPLINE_REPOSITORY';

export interface DisciplineRepositoryInterface {
  findByUuid(uuid: string): Promise<Discipline | null>;
  findByName(name: string): Promise<Discipline | null>;
  findPaginated(page: number, limit: number): Promise<[Discipline[], number]>;
  save(discipline: Discipline): Promise<Discipline>;
  softRemove(discipline: Discipline): Promise<void>;
}
