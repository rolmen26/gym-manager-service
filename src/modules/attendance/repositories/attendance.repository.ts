import { Injectable } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Attendance } from '../entities/attendance.entity';
import { AttendanceStatus } from '../enums/attendance-status.enum';
import { AttendanceRepositoryInterface } from './attendance-repository.interface';

@Injectable()
export class AttendanceRepository implements AttendanceRepositoryInterface {
  constructor(
    @InjectRepository(Attendance)
    private readonly repo: Repository<Attendance>,
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) {}

  findByUuid(uuid: string): Promise<Attendance | null> {
    return this.repo.findOneBy({ uuid });
  }

  findOpenByMember(memberUuid: string): Promise<Attendance | null> {
    return this.repo.findOneBy({
      memberUuid,
      status: AttendanceStatus.CheckedIn,
    });
  }

  findPaginated(
    page: number,
    limit: number,
    memberUuid?: string,
  ): Promise<[Attendance[], number]> {
    const where = memberUuid ? { memberUuid } : {};
    return this.repo.findAndCount({
      where,
      order: { checkInAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
  }

  save(attendance: Attendance): Promise<Attendance> {
    return this.repo.save(attendance);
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

  async hasActiveMembership(memberUuid: string): Promise<boolean> {
    const row = await this.dataSource
      .createQueryBuilder()
      .from('memberships', 'ms')
      .where(
        `ms.member_uuid = :uuid
         AND ms.status = 'active'
         AND ms.start_date <= CURRENT_DATE
         AND ms.end_date >= CURRENT_DATE
         AND ms.deleted_at IS NULL`,
        { uuid: memberUuid },
      )
      .select('1', 'exists')
      .limit(1)
      .getRawOne<{ exists: string }>();
    return !!row;
  }
}
