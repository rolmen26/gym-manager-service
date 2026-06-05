import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ClassSession } from '../entities/class-session.entity';
import { ClassSessionRepositoryInterface } from './class-session-repository.interface';

@Injectable()
export class ClassSessionRepository implements ClassSessionRepositoryInterface {
  constructor(
    @InjectRepository(ClassSession)
    private readonly repo: Repository<ClassSession>,
  ) {}

  findByUuid(uuid: string): Promise<ClassSession | null> {
    return this.repo.findOneBy({ uuid });
  }

  findPaginated(
    page: number,
    limit: number,
    classUuid?: string,
  ): Promise<[ClassSession[], number]> {
    const where = classUuid ? { classUuid } : {};
    return this.repo.findAndCount({
      where,
      order: { startsAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
  }

  save(session: ClassSession): Promise<ClassSession> {
    return this.repo.save(session);
  }

  saveMany(sessions: ClassSession[]): Promise<ClassSession[]> {
    return this.repo.save(sessions);
  }
}
