import { Column, Entity } from 'typeorm';
import { BaseEntity } from '../../../shared/entities/base.entity';
import { MemberStatus } from '../enums/member-status.enum';

@Entity('members')
export class Member extends BaseEntity {
  @Column({ length: 100 })
  firstName: string;

  @Column({ length: 100 })
  lastName: string;

  @Column({ unique: true })
  email: string;

  @Column({ type: 'enum', enum: MemberStatus, default: MemberStatus.Active })
  status: MemberStatus;
}
