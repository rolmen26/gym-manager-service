import { Column, Entity, Index } from 'typeorm';
import { BaseEntity } from '../../../shared/entities/base.entity';
import { EmergencyContact } from '../../../shared/dto/emergency-contact.dto';
import { Gender } from '../../../shared/enums/gender.enum';
import { MemberStatus } from '../enums/member-status.enum';

@Entity('members')
export class Member extends BaseEntity {
  @Column({ length: 100 })
  firstName: string;

  @Column({ length: 100 })
  lastName: string;

  @Index()
  @Column({ unique: true })
  email: string;

  @Column({ type: 'enum', enum: MemberStatus, default: MemberStatus.Active })
  status: MemberStatus;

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

  @Column({
    type: 'jsonb',
    name: 'emergency_contacts',
    default: () => "'[]'",
  })
  emergencyContacts: EmergencyContact[];
}
