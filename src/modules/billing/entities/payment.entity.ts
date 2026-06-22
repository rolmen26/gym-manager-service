import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../../shared/entities/base.entity';
import { PaymentMethod } from '../enums/payment-method.enum';
import { Invoice } from './invoice.entity';

@Entity('payments')
export class Payment extends BaseEntity {
  @Column({ name: 'invoice_uuid', type: 'uuid' })
  invoiceUuid: string;

  @ManyToOne(() => Invoice, (invoice) => invoice.payments)
  @JoinColumn({ name: 'invoice_id' })
  invoice: Invoice;

  @Column({ name: 'amount_paid', type: 'decimal', precision: 10, scale: 2 })
  amountPaid: number;

  @Column({ name: 'payment_method', type: 'enum', enum: PaymentMethod })
  paymentMethod: PaymentMethod;

  @Column({
    name: 'paid_at',
    type: 'timestamp',
    default: () => 'CURRENT_TIMESTAMP',
  })
  paidAt: Date;
}
