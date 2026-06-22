import { Column, Entity } from 'typeorm';
import { BaseEntity } from '../../../shared/entities/base.entity';
import { DisciplineStatus } from '../enums/discipline-status.enum';

@Entity('disciplines')
export class Discipline extends BaseEntity {
  @Column({ length: 150, unique: true })
  name: string;

  @Column({
    type: 'enum',
    enum: DisciplineStatus,
    default: DisciplineStatus.Active,
  })
  status: DisciplineStatus;

  @Column({ type: 'text', array: true, default: () => "'{}'" })
  ranks: string[];
}
