import { GymClass } from '../entities/gym-class.entity';

export const GYM_CLASS_REPOSITORY = 'GYM_CLASS_REPOSITORY';

export interface InstructorSnapshot {
  name: string;
  status: string;
  specialtyUuids: string[];
}

export interface DisciplineSnapshot {
  name: string;
  status: string;
}

export interface GymClassRepositoryInterface {
  findByUuid(uuid: string): Promise<GymClass | null>;
  findByName(name: string): Promise<GymClass | null>;
  findPaginated(
    page: number,
    limit: number,
    disciplineUuid?: string,
  ): Promise<[GymClass[], number]>;
  save(gymClass: GymClass): Promise<GymClass>;
  softRemove(gymClass: GymClass): Promise<void>;
  findInstructor(uuid: string): Promise<InstructorSnapshot | null>;
  findDiscipline(uuid: string): Promise<DisciplineSnapshot | null>;
}
