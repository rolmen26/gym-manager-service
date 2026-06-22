import { Injectable } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Booking } from '../entities/booking.entity';
import { BookingStatus } from '../enums/booking-status.enum';
import {
  BookingRepositoryInterface,
  SessionSnapshot,
} from './booking-repository.interface';

@Injectable()
export class BookingRepository implements BookingRepositoryInterface {
  constructor(
    @InjectRepository(Booking)
    private readonly repo: Repository<Booking>,
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) {}

  findByUuid(uuid: string): Promise<Booking | null> {
    return this.repo.findOneBy({ uuid });
  }

  findPaginated(
    page: number,
    limit: number,
    memberUuid?: string,
    sessionUuid?: string,
  ): Promise<[Booking[], number]> {
    const where: Record<string, string> = {};
    if (memberUuid) where.memberUuid = memberUuid;
    if (sessionUuid) where.sessionUuid = sessionUuid;
    return this.repo.findAndCount({
      where,
      order: { bookedAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
  }

  save(booking: Booking): Promise<Booking> {
    return this.repo.save(booking);
  }

  saveMany(bookings: Booking[]): Promise<Booking[]> {
    return this.repo.save(bookings);
  }

  findActiveByMemberAndSession(
    memberUuid: string,
    sessionUuid: string,
  ): Promise<Booking | null> {
    return this.repo.findOneBy({
      memberUuid,
      sessionUuid,
      status: BookingStatus.Booked,
    });
  }

  findActiveBySession(sessionUuid: string): Promise<Booking[]> {
    return this.repo.findBy({
      sessionUuid,
      status: BookingStatus.Booked,
    });
  }

  async countActiveBySession(sessionUuid: string): Promise<number> {
    return this.repo.countBy({
      sessionUuid,
      status: BookingStatus.Booked,
    });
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

  async findSession(sessionUuid: string): Promise<SessionSnapshot | null> {
    const row = await this.dataSource
      .createQueryBuilder()
      .from('class_sessions', 'cs')
      .where('cs.uuid = :uuid AND cs.deleted_at IS NULL', { uuid: sessionUuid })
      .select('cs.status', 'status')
      .addSelect('cs.starts_at', 'startsAt')
      .addSelect('cs.capacity_snapshot', 'capacitySnapshot')
      .limit(1)
      .getRawOne<{
        status: string;
        startsAt: Date;
        capacitySnapshot: number;
      }>();
    if (!row) return null;
    return {
      status: row.status,
      startsAt: new Date(row.startsAt),
      capacitySnapshot: Number(row.capacitySnapshot),
    };
  }
}
