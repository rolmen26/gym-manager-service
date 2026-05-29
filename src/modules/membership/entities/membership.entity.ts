import { Column, Entity, Index } from 'typeorm';
import { BaseEntity } from '../../../shared/entities/base.entity';
import { MembershipStatus } from '../enums/membership-status.enum';

@Entity('memberships')
@Index(['memberUuid'])
export class Membership extends BaseEntity {
  @Column({ type: 'uuid', name: 'member_uuid' })
  memberUuid: string;

  @Column({ type: 'uuid', name: 'plan_uuid' })
  planUuid: string;

  @Column({ length: 150, name: 'plan_name_snapshot' })
  planNameSnapshot: string;

  @Column({
    type: 'decimal',
    precision: 12,
    scale: 2,
    name: 'price_snapshot',
  })
  priceSnapshot: string;

  @Column({ type: 'integer', name: 'duration_days_snapshot' })
  durationDaysSnapshot: number;

  @Column({ type: 'date', name: 'start_date' })
  startDate: string;

  @Column({ type: 'date', name: 'end_date' })
  endDate: string;

  @Column({
    type: 'enum',
    enum: MembershipStatus,
    default: MembershipStatus.Active,
  })
  status: MembershipStatus;
}
