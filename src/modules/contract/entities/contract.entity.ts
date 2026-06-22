import { Column, Entity } from 'typeorm';
import { BaseEntity } from '../../../shared/entities/base.entity';
import { ContractType } from '../enums/contract-type.enum';
import { ContractStatus } from '../enums/contract-status.enum';

@Entity('contracts')
export class Contract extends BaseEntity {
  @Column({ name: 'member_uuid', type: 'uuid' })
  memberUuid: string;

  @Column({ type: 'enum', enum: ContractType })
  type: ContractType;

  @Column({
    type: 'enum',
    enum: ContractStatus,
    default: ContractStatus.Active,
  })
  status: ContractStatus;

  @Column({ name: 'content_snapshot', type: 'text' })
  contentSnapshot: string;

  @Column({
    name: 'signed_at',
    type: 'timestamp',
    default: () => 'CURRENT_TIMESTAMP',
  })
  signedAt: Date;

  @Column({ name: 'pdf_url', type: 'varchar', length: 255, nullable: true })
  pdfUrl: string | null;

  @Column({ name: 'ip_address', type: 'varchar', length: 45, nullable: true })
  ipAddress: string | null;
}
