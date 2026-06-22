import { Injectable } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { MemberRank } from '../entities/member-rank.entity';
import { DisciplineSnapshot } from './discipline-snapshot.interface';
import { MemberRankRepositoryInterface } from './member-rank-repository.interface';

@Injectable()
export class MemberRankRepository implements MemberRankRepositoryInterface {
  constructor(
    @InjectRepository(MemberRank)
    private readonly repo: Repository<MemberRank>,
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) {}

  findByUuid(uuid: string): Promise<MemberRank | null> {
    return this.repo.findOneBy({ uuid });
  }

  findPaginated(
    page: number,
    limit: number,
    memberUuid?: string,
    disciplineUuid?: string,
  ): Promise<[MemberRank[], number]> {
    const where: Record<string, string> = {};
    if (memberUuid) where.memberUuid = memberUuid;
    if (disciplineUuid) where.disciplineUuid = disciplineUuid;
    return this.repo.findAndCount({
      where,
      order: { achievedAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
  }

  save(rank: MemberRank): Promise<MemberRank> {
    return this.repo.save(rank);
  }

  async softRemove(rank: MemberRank): Promise<void> {
    await this.repo.softRemove(rank);
  }

  async existsRank(
    memberUuid: string,
    disciplineUuid: string,
    rank: string,
  ): Promise<boolean> {
    // findOneBy excluye soft-deleted: un rango corregido (borrado) no bloquea
    // volver a otorgar el mismo cinturón.
    const found = await this.repo.findOneBy({
      memberUuid,
      disciplineUuid,
      rank,
    });
    return !!found;
  }

  async memberExists(memberUuid: string): Promise<boolean> {
    const row = await this.dataSource
      .createQueryBuilder()
      .from('members', 'm')
      .where('m.uuid = :uuid AND m.deleted_at IS NULL', { uuid: memberUuid })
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
