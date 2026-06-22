import { Payment } from '../entities/payment.entity';

export const PAYMENT_REPOSITORY = 'PAYMENT_REPOSITORY';

export interface PaymentRepositoryInterface {
  findByUuid(uuid: string): Promise<Payment | null>;
  findByInvoiceUuid(invoiceUuid: string): Promise<Payment[]>;
  save(payment: Payment): Promise<Payment>;
}
