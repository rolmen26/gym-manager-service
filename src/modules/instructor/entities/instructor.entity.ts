import { Column, Entity } from 'typeorm';
import { BaseEntity } from '../../../shared/entities/base.entity';
import { InstructorStatus } from '../enums/instructor-status.enum';

@Entity('instructors')
export class Instructor extends BaseEntity {
  @Column({ length: 150 })
  name: string;

  @Column({
    type: 'uuid',
    array: true,
    name: 'specialty_uuids',
    default: () => "'{}'",
  })
  specialtyUuids: string[];

  @Column({
    type: 'enum',
    enum: InstructorStatus,
    default: InstructorStatus.Active,
  })
  status: InstructorStatus;
}
