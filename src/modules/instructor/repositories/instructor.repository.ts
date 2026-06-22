import { Injectable } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Instructor } from '../entities/instructor.entity';
import { InstructorRepositoryInterface } from './instructor-repository.interface';

@Injectable()
export class InstructorRepository implements InstructorRepositoryInterface {
  constructor(
    @InjectRepository(Instructor)
    private readonly repo: Repository<Instructor>,
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) {}

  findByUuid(uuid: string): Promise<Instructor | null> {
    return this.repo.findOneBy({ uuid });
  }

  findPaginated(page: number, limit: number): Promise<[Instructor[], number]> {
    return this.repo.findAndCount({
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
  }

  save(instructor: Instructor): Promise<Instructor> {
    return this.repo.save(instructor);
  }

  async softRemove(instructor: Instructor): Promise<void> {
    await this.repo.softRemove(instructor);
  }

  async countActiveDisciplines(uuids: string[]): Promise<number> {
    if (uuids.length === 0) return 0;
    const row = await this.dataSource
      .createQueryBuilder()
      .from('disciplines', 'd')
      .where(
        `d.uuid = ANY(:uuids) AND d.status = 'active' AND d.deleted_at IS NULL`,
        { uuids },
      )
      .select('COUNT(*)', 'count')
      .getRawOne<{ count: string }>();
    return Number(row?.count ?? 0);
  }
}
