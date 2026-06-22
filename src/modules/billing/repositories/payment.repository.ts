import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Payment } from '../entities/payment.entity';
import { PaymentRepositoryInterface } from './payment-repository.interface';

@Injectable()
export class PaymentRepository implements PaymentRepositoryInterface {
  constructor(
    @InjectRepository(Payment)
    private readonly repo: Repository<Payment>,
  ) {}

  findByUuid(uuid: string): Promise<Payment | null> {
    return this.repo.findOneBy({ uuid });
  }

  findByInvoiceUuid(invoiceUuid: string): Promise<Payment[]> {
    return this.repo.find({ where: { invoiceUuid }, order: { paidAt: 'ASC' } });
  }

  save(payment: Payment): Promise<Payment> {
    return this.repo.save(payment);
  }
}
