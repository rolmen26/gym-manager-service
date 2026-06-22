import { Column, Entity } from 'typeorm';
import { BaseEntity } from '../../../shared/entities/base.entity';
import { GymClassStatus } from '../enums/gym-class-status.enum';

@Entity('gym_classes')
export class GymClass extends BaseEntity {
  @Column({ length: 150, unique: true })
  name: string;

  @Column({ type: 'uuid', name: 'discipline_uuid' })
  disciplineUuid: string;

  @Column({ length: 150, name: 'discipline_name_snapshot' })
  disciplineNameSnapshot: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ type: 'uuid', name: 'instructor_uuid' })
  instructorUuid: string;

  @Column({ length: 150, name: 'instructor_name_snapshot' })
  instructorNameSnapshot: string;

  @Column({ type: 'integer' })
  capacity: number;

  @Column({ type: 'integer', name: 'duration_minutes' })
  durationMinutes: number;

  @Column({
    type: 'enum',
    enum: GymClassStatus,
    default: GymClassStatus.Active,
  })
  status: GymClassStatus;
}
