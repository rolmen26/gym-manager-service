import { Booking } from '../entities/booking.entity';

export const BOOKING_REPOSITORY = 'BOOKING_REPOSITORY';

export interface SessionSnapshot {
  status: string;
  startsAt: Date;
  capacitySnapshot: number;
}

export interface BookingRepositoryInterface {
  findByUuid(uuid: string): Promise<Booking | null>;
  findPaginated(
    page: number,
    limit: number,
    memberUuid?: string,
    sessionUuid?: string,
  ): Promise<[Booking[], number]>;
  save(booking: Booking): Promise<Booking>;
  saveMany(bookings: Booking[]): Promise<Booking[]>;
  findActiveByMemberAndSession(
    memberUuid: string,
    sessionUuid: string,
  ): Promise<Booking | null>;
  findActiveBySession(sessionUuid: string): Promise<Booking[]>;
  countActiveBySession(sessionUuid: string): Promise<number>;
  memberExists(memberUuid: string): Promise<boolean>;
  hasActiveMembership(memberUuid: string): Promise<boolean>;
  findSession(sessionUuid: string): Promise<SessionSnapshot | null>;
}
