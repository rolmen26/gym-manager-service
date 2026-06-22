import { Column, Entity, OneToMany } from 'typeorm';
import { BaseEntity } from '../../../shared/entities/base.entity';
import { InvoiceStatus } from '../enums/invoice-status.enum';
import { Payment } from './payment.entity';

@Entity('invoices')
export class Invoice extends BaseEntity {
  @Column({ name: 'member_uuid', type: 'uuid' })
  memberUuid: string;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  amount: number;

  @Column({ length: 3, default: 'USD' })
  currency: string;

  @Column({ name: 'issue_date', type: 'date' })
  issueDate: string;

  @Column({ name: 'due_date', type: 'date' })
  dueDate: string;

  @Column({ type: 'enum', enum: InvoiceStatus, default: InvoiceStatus.Pending })
  status: InvoiceStatus;

  @OneToMany(() => Payment, (payment) => payment.invoice)
  payments: Payment[];
}
