import { Injectable } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { InstructorRank } from '../entities/instructor-rank.entity';
import { DisciplineSnapshot } from './discipline-snapshot.interface';
import { InstructorRankRepositoryInterface } from './instructor-rank-repository.interface';

@Injectable()
export class InstructorRankRepository implements InstructorRankRepositoryInterface {
  constructor(
    @InjectRepository(InstructorRank)
    private readonly repo: Repository<InstructorRank>,
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) {}

  findByUuid(uuid: string): Promise<InstructorRank | null> {
    return this.repo.findOneBy({ uuid });
  }

  findPaginated(
    page: number,
    limit: number,
    instructorUuid?: string,
    disciplineUuid?: string,
  ): Promise<[InstructorRank[], number]> {
    const where: Record<string, string> = {};
    if (instructorUuid) where.instructorUuid = instructorUuid;
    if (disciplineUuid) where.disciplineUuid = disciplineUuid;
    return this.repo.findAndCount({
      where,
      order: { achievedAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
  }

  save(rank: InstructorRank): Promise<InstructorRank> {
    return this.repo.save(rank);
  }

  async softRemove(rank: InstructorRank): Promise<void> {
    await this.repo.softRemove(rank);
  }

  async existsRank(
    instructorUuid: string,
    disciplineUuid: string,
    rank: string,
  ): Promise<boolean> {
    // findOneBy excluye soft-deleted: un rango corregido (borrado) no bloquea
    // volver a otorgar el mismo cinturón.
    const found = await this.repo.findOneBy({
      instructorUuid,
      disciplineUuid,
      rank,
    });
    return !!found;
  }

  async instructorExists(instructorUuid: string): Promise<boolean> {
    const row = await this.dataSource
      .createQueryBuilder()
      .from('instructors', 'i')
      .where('i.uuid = :uuid AND i.deleted_at IS NULL', {
        uuid: instructorUuid,
      })
      .select('1', 'exists')
      .limit(1)
      .getRawOne<{ exists: string }>();
    return !!row;
  }

  async findDiscipline(
    disciplineUuid: string,
  ): Promise<DisciplineSnapshot | null> {
    const row = await this.dataSource
      .createQueryBuilder()
      .from('disciplines', 'd')
      .where('d.uuid = :uuid AND d.deleted_at IS NULL', {
        uuid: disciplineUuid,
      })
      .select('d.name', 'name')
      .addSelect('d.status', 'status')
      .addSelect('d.ranks', 'ranks')
      .limit(1)
      .getRawOne<{ name: string; status: string; ranks: string[] }>();
    if (!row) return null;
    return {
      name: row.name,
      status: row.status,
      ranks: row.ranks ?? [],
    };
  }
}
