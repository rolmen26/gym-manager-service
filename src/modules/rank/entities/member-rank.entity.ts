import { Column, Entity, Index } from 'typeorm';
import { BaseEntity } from '../../../shared/entities/base.entity';

@Entity('member_ranks')
@Index(['memberUuid'])
@Index(['disciplineUuid'])
export class MemberRank extends BaseEntity {
  @Column({ type: 'uuid', name: 'member_uuid' })
  memberUuid: string;

  @Column({ type: 'uuid', name: 'discipline_uuid' })
  disciplineUuid: string;

  @Column({
    type: 'varchar',
    length: 150,
    name: 'discipline_name_snapshot',
  })
  disciplineNameSnapshot: string;

  @Column({ type: 'varchar', length: 50 })
  rank: string;

  @Column({ type: 'date', name: 'achieved_at' })
  achievedAt: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  notes: string | null;
}
