import { Column, Entity, Index } from 'typeorm';
import { BaseEntity } from '../../../shared/entities/base.entity';
import { BookingStatus } from '../enums/booking-status.enum';

@Entity('bookings')
@Index(['memberUuid'])
@Index(['sessionUuid'])
export class Booking extends BaseEntity {
  @Column({ type: 'uuid', name: 'member_uuid' })
  memberUuid: string;

  @Column({ type: 'uuid', name: 'session_uuid' })
  sessionUuid: string;

  @Column({ type: 'timestamp', name: 'booked_at' })
  bookedAt: Date;

  @Column({
    type: 'enum',
    enum: BookingStatus,
    default: BookingStatus.Booked,
  })
  status: BookingStatus;
}
