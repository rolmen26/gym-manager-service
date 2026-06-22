import { Column, Entity, Index } from 'typeorm';
import { BaseEntity } from '../../../shared/entities/base.entity';
import { ClassSessionStatus } from '../enums/class-session-status.enum';

@Entity('class_sessions')
@Index(['classUuid'])
export class ClassSession extends BaseEntity {
  @Column({ type: 'uuid', name: 'class_uuid' })
  classUuid: string;

  @Column({ length: 150, name: 'class_name_snapshot' })
  classNameSnapshot: string;

  @Column({ length: 150, name: 'instructor_name_snapshot' })
  instructorNameSnapshot: string;

  @Column({ type: 'integer', name: 'capacity_snapshot' })
  capacitySnapshot: number;

  @Column({ type: 'timestamp', name: 'starts_at' })
  startsAt: Date;

  @Column({ type: 'timestamp', name: 'ends_at' })
  endsAt: Date;

  @Column({
    type: 'enum',
    enum: ClassSessionStatus,
    default: ClassSessionStatus.Scheduled,
  })
  status: ClassSessionStatus;
}
