import { Column, Entity } from 'typeorm';
import { BaseEntity } from '../../../shared/entities/base.entity';
import { MembershipPlanStatus } from '../enums/membership-plan-status.enum';

@Entity('membership_plans')
export class MembershipPlan extends BaseEntity {
  @Column({ length: 150, unique: true })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  price: string;

  @Column({ type: 'integer', name: 'duration_days' })
  durationDays: number;

  @Column({
    type: 'enum',
    enum: MembershipPlanStatus,
    default: MembershipPlanStatus.Active,
  })
  status: MembershipPlanStatus;
}
