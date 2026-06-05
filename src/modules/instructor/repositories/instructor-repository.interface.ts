import { Instructor } from '../entities/instructor.entity';

export const INSTRUCTOR_REPOSITORY = 'INSTRUCTOR_REPOSITORY';

export interface InstructorRepositoryInterface {
  findByUuid(uuid: string): Promise<Instructor | null>;
  findPaginated(page: number, limit: number): Promise<[Instructor[], number]>;
  save(instructor: Instructor): Promise<Instructor>;
  softRemove(instructor: Instructor): Promise<void>;
  countActiveDisciplines(uuids: string[]): Promise<number>;
}
