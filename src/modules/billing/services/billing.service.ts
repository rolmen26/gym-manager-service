import { Inject, Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { BillingServiceInterface } from '../contracts/billing-service.interface';
import {
  INVOICE_REPOSITORY,
  type InvoiceRepositoryInterface,
} from '../repositories/invoice-repository.interface';
import {
  PAYMENT_REPOSITORY,
  type PaymentRepositoryInterface,
} from '../repositories/payment-repository.interface';
import { CreateInvoiceDto } from '../dto/create-invoice.dto';
import { CreatePaymentDto } from '../dto/create-payment.dto';
import { InvoiceResponseDto } from '../dto/invoice-response.dto';
import { PaymentResponseDto } from '../dto/payment-response.dto';
import { PaginatedResponseDto } from '../../../shared/dto/paginated-response.dto';
import { Invoice } from '../entities/invoice.entity';
import { Payment } from '../entities/payment.entity';
import { InvoiceStatus } from '../enums/invoice-status.enum';
import {
  NotFoundDomainException,
  BadRequestDomainException,
} from '../../../shared/exceptions/domain.exception';

@Injectable()
export class BillingService implements BillingServiceInterface {
  constructor(
    @Inject(INVOICE_REPOSITORY)
    private readonly invoiceRepo: InvoiceRepositoryInterface,
    @Inject(PAYMENT_REPOSITORY)
    private readonly paymentRepo: PaymentRepositoryInterface,
    private readonly dataSource: DataSource,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  private mapInvoiceToDto(invoice: Invoice): InvoiceResponseDto {
    const dto = new InvoiceResponseDto();
    dto.id = invoice.uuid;
    dto.memberUuid = invoice.memberUuid;
    dto.amount = Number(invoice.amount);
    dto.currency = invoice.currency;
    dto.issueDate = invoice.issueDate;
    dto.dueDate = invoice.dueDate;
    dto.status = invoice.status;
    dto.createdAt = invoice.createdAt;
    return dto;
  }

  private mapPaymentToDto(payment: Payment): PaymentResponseDto {
    const dto = new PaymentResponseDto();
    dto.id = payment.uuid;
    dto.invoiceUuid = payment.invoiceUuid;
    dto.amountPaid = Number(payment.amountPaid);
    dto.paymentMethod = payment.paymentMethod;
    dto.paidAt = payment.paidAt;
    return dto;
  }

  async createInvoice(dto: CreateInvoiceDto): Promise<InvoiceResponseDto> {
    const memberExists = await this.dataSource
      .createQueryBuilder()
      .from('members', 'm')
      .where('m.uuid = :uuid AND m.deleted_at IS NULL', {
        uuid: dto.memberUuid,
      })
      .select('1', 'exists')
      .getRawOne<{ exists: number }>();

    if (!memberExists) {
      throw new NotFoundDomainException(
        `Member with uuid ${dto.memberUuid} not found`,
      );
    }

    const invoice = new Invoice();
    invoice.memberUuid = dto.memberUuid;
    invoice.amount = dto.amount;
    invoice.currency = dto.currency || 'USD';
    invoice.issueDate = dto.issueDate;
    invoice.dueDate = dto.dueDate;
    invoice.status = InvoiceStatus.Pending;

    const saved = await this.invoiceRepo.save(invoice);
    this.eventEmitter.emit('invoice.created', { invoiceUuid: saved.uuid });
    return this.mapInvoiceToDto(saved);
  }

  async findInvoiceByUuid(uuid: string): Promise<InvoiceResponseDto> {
    const invoice = await this.invoiceRepo.findByUuid(uuid);
    if (!invoice) {
      throw new NotFoundDomainException(`Invoice with uuid ${uuid} not found`);
    }
    return this.mapInvoiceToDto(invoice);
  }

  async findAllInvoices(
    page: number,
    limit: number,
    memberUuid?: string,
  ): Promise<PaginatedResponseDto<InvoiceResponseDto>> {
    const [invoices, total] = await this.invoiceRepo.findPaginated(
      page,
      limit,
      memberUuid,
    );
    return {
      data: invoices.map((i) => this.mapInvoiceToDto(i)),
      meta: {
        total,
        page,
        limit,
        pageCount: Math.ceil(total / limit),
      },
    };
  }

  async cancelInvoice(uuid: string): Promise<InvoiceResponseDto> {
    const invoice = await this.invoiceRepo.findByUuid(uuid);
    if (!invoice) {
      throw new NotFoundDomainException(`Invoice with uuid ${uuid} not found`);
    }

    if (invoice.status === InvoiceStatus.Paid) {
      throw new BadRequestDomainException('Cannot cancel a paid invoice');
    }

    invoice.status = InvoiceStatus.Cancelled;
    const saved = await this.invoiceRepo.save(invoice);
    this.eventEmitter.emit('invoice.cancelled', { invoiceUuid: saved.uuid });
    return this.mapInvoiceToDto(saved);
  }

  async registerPayment(
    invoiceUuid: string,
    dto: CreatePaymentDto,
  ): Promise<PaymentResponseDto> {
    return this.dataSource.transaction(async (manager) => {
      const invoice = await manager.findOne(Invoice, {
        where: { uuid: invoiceUuid },
        relations: { payments: true },
      });
      if (!invoice) {
        throw new NotFoundDomainException(
          `Invoice with uuid ${invoiceUuid} not found`,
        );
      }

      if (invoice.status === InvoiceStatus.Cancelled) {
        throw new BadRequestDomainException('Cannot pay a cancelled invoice');
      }

      if (invoice.status === InvoiceStatus.Paid) {
        throw new BadRequestDomainException('Invoice is already paid');
      }

      const payment = new Payment();
      payment.invoiceUuid = invoice.uuid;
      payment.invoice = invoice;
      payment.amountPaid = dto.amountPaid;
      payment.paymentMethod = dto.paymentMethod;
      payment.paidAt = new Date();

      const savedPayment = await manager.save(payment);

      const totalPaidSoFar = invoice.payments
        ? invoice.payments.reduce((sum, p) => sum + Number(p.amountPaid), 0)
        : 0;
      const newTotalPaid = totalPaidSoFar + Number(dto.amountPaid);

      if (newTotalPaid >= Number(invoice.amount)) {
        invoice.status = InvoiceStatus.Paid;
        await manager.save(invoice);
        this.eventEmitter.emit('invoice.paid', { invoiceUuid: invoice.uuid });
      }

      this.eventEmitter.emit('payment.registered', {
        paymentUuid: savedPayment.uuid,
      });
      return this.mapPaymentToDto(savedPayment);
    });
  }

  async findPaymentsByInvoice(
    invoiceUuid: string,
  ): Promise<PaymentResponseDto[]> {
    const payments = await this.paymentRepo.findByInvoiceUuid(invoiceUuid);
    return payments.map((p) => this.mapPaymentToDto(p));
  }
}
