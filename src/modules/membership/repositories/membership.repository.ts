import { Injectable } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Membership } from '../entities/membership.entity';
import { MembershipRepositoryInterface } from './membership-repository.interface';

@Injectable()
export class MembershipRepository implements MembershipRepositoryInterface {
  constructor(
    @InjectRepository(Membership)
    private readonly repo: Repository<Membership>,
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) {}

  findByUuid(uuid: string): Promise<Membership | null> {
    return this.repo.findOneBy({ uuid });
  }

  findPaginated(
    page: number,
    limit: number,
    memberUuid?: string,
  ): Promise<[Membership[], number]> {
    const where = memberUuid ? { memberUuid } : {};
    return this.repo.findAndCount({
      where,
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
  }

  save(membership: Membership): Promise<Membership> {
    return this.repo.save(membership);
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
}
