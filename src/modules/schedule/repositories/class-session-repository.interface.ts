import { ClassSession } from '../entities/class-session.entity';

export const CLASS_SESSION_REPOSITORY = 'CLASS_SESSION_REPOSITORY';

export interface ClassSessionRepositoryInterface {
  findByUuid(uuid: string): Promise<ClassSession | null>;
  findPaginated(
    page: number,
    limit: number,
    classUuid?: string,
  ): Promise<[ClassSession[], number]>;
  save(session: ClassSession): Promise<ClassSession>;
  saveMany(sessions: ClassSession[]): Promise<ClassSession[]>;
}
