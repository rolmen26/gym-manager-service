import { Column, Entity, Index } from 'typeorm';
import { BaseEntity } from '../../../shared/entities/base.entity';
import { AttendanceStatus } from '../enums/attendance-status.enum';

@Entity('attendances')
@Index(['memberUuid'])
export class Attendance extends BaseEntity {
  @Column({ type: 'uuid', name: 'member_uuid' })
  memberUuid: string;

  @Column({ type: 'timestamp', name: 'check_in_at' })
  checkInAt: Date;

  @Column({ type: 'timestamp', name: 'check_out_at', nullable: true })
  checkOutAt: Date | null;

  @Column({ type: 'integer', name: 'duration_minutes', nullable: true })
  durationMinutes: number | null;

  @Column({
    type: 'enum',
    enum: AttendanceStatus,
    default: AttendanceStatus.CheckedIn,
  })
  status: AttendanceStatus;
}
