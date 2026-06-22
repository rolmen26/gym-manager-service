import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Invoice } from './entities/invoice.entity';
import { Payment } from './entities/payment.entity';
import { BillingController } from './controllers/billing.controller';
import { BillingService } from './services/billing.service';
import { InvoiceRepository } from './repositories/invoice.repository';
import { PaymentRepository } from './repositories/payment.repository';
import { BILLING_SERVICE } from './contracts/billing-service.interface';
import { INVOICE_REPOSITORY } from './repositories/invoice-repository.interface';
import { PAYMENT_REPOSITORY } from './repositories/payment-repository.interface';

@Module({
  imports: [TypeOrmModule.forFeature([Invoice, Payment])],
  controllers: [BillingController],
  providers: [
    { provide: BILLING_SERVICE, useClass: BillingService },
    { provide: INVOICE_REPOSITORY, useClass: InvoiceRepository },
    { provide: PAYMENT_REPOSITORY, useClass: PaymentRepository },
  ],
  exports: [BILLING_SERVICE],
})
export class BillingModule {}
