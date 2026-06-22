import { Injectable } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { GymClass } from '../entities/gym-class.entity';
import {
  DisciplineSnapshot,
  GymClassRepositoryInterface,
  InstructorSnapshot,
} from './gym-class-repository.interface';

@Injectable()
export class GymClassRepository implements GymClassRepositoryInterface {
  constructor(
    @InjectRepository(GymClass)
    private readonly repo: Repository<GymClass>,
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) {}

  findByUuid(uuid: string): Promise<GymClass | null> {
    return this.repo.findOneBy({ uuid });
  }

  findByName(name: string): Promise<GymClass | null> {
    return this.repo.findOneBy({ name });
  }

  findPaginated(
    page: number,
    limit: number,
    disciplineUuid?: string,
  ): Promise<[GymClass[], number]> {
    const where = disciplineUuid ? { disciplineUuid } : {};
    return this.repo.findAndCount({
      where,
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
  }

  save(gymClass: GymClass): Promise<GymClass> {
    return this.repo.save(gymClass);
  }

  async softRemove(gymClass: GymClass): Promise<void> {
    await this.repo.softRemove(gymClass);
  }

  async findInstructor(uuid: string): Promise<InstructorSnapshot | null> {
    const row = await this.dataSource
      .createQueryBuilder()
      .from('instructors', 'i')
      .where('i.uuid = :uuid AND i.deleted_at IS NULL', { uuid })
      .select('i.name', 'name')
      .addSelect('i.status', 'status')
      .addSelect('i.specialty_uuids', 'specialtyUuids')
      .limit(1)
      .getRawOne<{
        name: string;
        status: string;
        specialtyUuids: string[] | null;
      }>();
    if (!row) return null;
    return {
      name: row.name,
      status: row.status,
      specialtyUuids: row.specialtyUuids ?? [],
    };
  }

  async findDiscipline(uuid: string): Promise<DisciplineSnapshot | null> {
    const row = await this.dataSource
      .createQueryBuilder()
      .from('disciplines', 'd')
      .where('d.uuid = :uuid AND d.deleted_at IS NULL', { uuid })
      .select('d.name', 'name')
      .addSelect('d.status', 'status')
      .limit(1)
      .getRawOne<DisciplineSnapshot>();
    return row ?? null;
  }
}
