import { Column, Entity } from 'typeorm';
import { BaseEntity } from '../../../shared/entities/base.entity';
import { Gender } from '../../../shared/enums/gender.enum';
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

  @Column({ name: 'avatar_url', nullable: true, type: 'varchar' })
  avatarUrl: string | null;

  @Column({ type: 'varchar', length: 10, nullable: true })
  gender: Gender | null;

  @Column({ type: 'varchar', length: 30, nullable: true })
  phone: string | null;

  @Column({ type: 'date', nullable: true })
  birthday: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  address: string | null;
}
