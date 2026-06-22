import { EventEmitter2 } from '@nestjs/event-emitter';
import { DataSource, EntityManager } from 'typeorm';
import { BillingService } from '../../../../src/modules/billing/services/billing.service';
import { InvoiceRepositoryInterface } from '../../../../src/modules/billing/repositories/invoice-repository.interface';
import { PaymentRepositoryInterface } from '../../../../src/modules/billing/repositories/payment-repository.interface';
import { Invoice } from '../../../../src/modules/billing/entities/invoice.entity';
import { Payment } from '../../../../src/modules/billing/entities/payment.entity';
import { InvoiceStatus } from '../../../../src/modules/billing/enums/invoice-status.enum';
import { PaymentMethod } from '../../../../src/modules/billing/enums/payment-method.enum';
import {
  BadRequestDomainException,
  NotFoundDomainException,
} from '../../../../src/shared/exceptions/domain.exception';

describe('BillingService', () => {
  let service: BillingService;
  let invoiceRepo: jest.Mocked<InvoiceRepositoryInterface>;
  let paymentRepo: jest.Mocked<PaymentRepositoryInterface>;
  let eventEmitter: jest.Mocked<Pick<EventEmitter2, 'emit'>>;
  let memberExistsQb: { getRawOne: jest.Mock };
  let dataSource: jest.Mocked<
    Pick<DataSource, 'createQueryBuilder' | 'transaction'>
  >;
  let manager: { findOne: jest.Mock; save: jest.Mock };

  const MEMBER_UUID = '11111111-1111-1111-1111-111111111111';
  const INVOICE_UUID = '22222222-2222-2222-2222-222222222222';
  const PAYMENT_UUID = '33333333-3333-3333-3333-333333333333';

  const buildInvoice = (overrides: Partial<Invoice> = {}): Invoice => {
    const invoice = new Invoice();
    invoice.id = '1';
    invoice.uuid = INVOICE_UUID;
    invoice.memberUuid = MEMBER_UUID;
    invoice.amount = 100;
    invoice.currency = 'USD';
    invoice.issueDate = '2026-06-01';
    invoice.dueDate = '2026-06-30';
    invoice.status = InvoiceStatus.Pending;
    invoice.payments = [];
    invoice.createdAt = new Date('2026-06-01T00:00:00Z');
    invoice.updatedAt = new Date('2026-06-01T00:00:00Z');
    Object.assign(invoice, overrides);
    return invoice;
  };

  const buildPayment = (overrides: Partial<Payment> = {}): Payment => {
    const payment = new Payment();
    payment.id = '1';
    payment.uuid = PAYMENT_UUID;
    payment.invoiceUuid = INVOICE_UUID;
    payment.amountPaid = 50;
    payment.paymentMethod = PaymentMethod.Cash;
    payment.paidAt = new Date('2026-06-05T00:00:00Z');
    Object.assign(payment, overrides);
    return payment;
  };

  beforeEach(() => {
    invoiceRepo = {
      findByUuid: jest.fn(),
      findPaginated: jest.fn(),
      save: jest.fn(),
    };
    paymentRepo = {
      findByUuid: jest.fn(),
      findByInvoiceUuid: jest.fn(),
      save: jest.fn(),
    };
    eventEmitter = { emit: jest.fn() };

    memberExistsQb = { getRawOne: jest.fn() };
    const qbChain = {
      from: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      select: jest.fn().mockReturnThis(),
      getRawOne: memberExistsQb.getRawOne,
    };

    manager = { findOne: jest.fn(), save: jest.fn() };
    dataSource = {
      createQueryBuilder: jest.fn(() => qbChain),
      transaction: jest.fn(async (cb: (m: EntityManager) => Promise<unknown>) =>
        cb(manager as unknown as EntityManager),
      ),
    } as unknown as jest.Mocked<
      Pick<DataSource, 'createQueryBuilder' | 'transaction'>
    >;

    service = new BillingService(
      invoiceRepo,
      paymentRepo,
      dataSource as unknown as DataSource,
      eventEmitter as unknown as EventEmitter2,
    );
  });

  describe('createInvoice', () => {
    const dto = {
      memberUuid: MEMBER_UUID,
      amount: 100,
      issueDate: '2026-06-01',
      dueDate: '2026-06-30',
    };

    it('creates a pending invoice when the member exists and emits invoice.created', async () => {
      memberExistsQb.getRawOne.mockResolvedValue({ exists: 1 });
      invoiceRepo.save.mockImplementation(async (i) =>
        buildInvoice({
          memberUuid: i.memberUuid,
          amount: i.amount,
          currency: i.currency,
          status: i.status,
        }),
      );

      const result = await service.createInvoice(dto);

      expect(result.memberUuid).toBe(MEMBER_UUID);
      expect(result.status).toBe(InvoiceStatus.Pending);
      const saved = invoiceRepo.save.mock.calls[0][0];
      expect(saved.currency).toBe('USD');
      expect(saved.status).toBe(InvoiceStatus.Pending);
      expect(eventEmitter.emit).toHaveBeenCalledWith('invoice.created', {
        invoiceUuid: INVOICE_UUID,
      });
    });

    it('throws NotFoundDomainException when the member does not exist', async () => {
      memberExistsQb.getRawOne.mockResolvedValue(undefined);

      await expect(service.createInvoice(dto)).rejects.toBeInstanceOf(
        NotFoundDomainException,
      );
      expect(invoiceRepo.save).not.toHaveBeenCalled();
    });
  });

  describe('findInvoiceByUuid', () => {
    it('returns the DTO when found', async () => {
      invoiceRepo.findByUuid.mockResolvedValue(buildInvoice());

      const result = await service.findInvoiceByUuid(INVOICE_UUID);

      expect(result.id).toBe(INVOICE_UUID);
      expect(result.amount).toBe(100);
    });

    it('throws NotFoundDomainException when missing', async () => {
      invoiceRepo.findByUuid.mockResolvedValue(null);

      await expect(service.findInvoiceByUuid('missing')).rejects.toBeInstanceOf(
        NotFoundDomainException,
      );
    });
  });

  describe('findAllInvoices', () => {
    it('returns a paginated response and forwards the memberUuid filter', async () => {
      invoiceRepo.findPaginated.mockResolvedValue([[buildInvoice()], 1]);

      const response = await service.findAllInvoices(1, 10, MEMBER_UUID);

      expect(response.data).toHaveLength(1);
      expect(response.meta).toEqual({
        total: 1,
        page: 1,
        limit: 10,
        pageCount: 1,
      });
      expect(invoiceRepo.findPaginated).toHaveBeenCalledWith(
        1,
        10,
        MEMBER_UUID,
      );
    });
  });

  describe('cancelInvoice', () => {
    it('cancels a pending invoice and emits invoice.cancelled', async () => {
      invoiceRepo.findByUuid.mockResolvedValue(buildInvoice());
      invoiceRepo.save.mockImplementation(async (i) => i);

      const result = await service.cancelInvoice(INVOICE_UUID);

      expect(result.status).toBe(InvoiceStatus.Cancelled);
      expect(eventEmitter.emit).toHaveBeenCalledWith('invoice.cancelled', {
        invoiceUuid: INVOICE_UUID,
      });
    });

    it('throws NotFoundDomainException when missing', async () => {
      invoiceRepo.findByUuid.mockResolvedValue(null);

      await expect(service.cancelInvoice('missing')).rejects.toBeInstanceOf(
        NotFoundDomainException,
      );
    });

    it('throws BadRequestDomainException when the invoice is already paid', async () => {
      invoiceRepo.findByUuid.mockResolvedValue(
        buildInvoice({ status: InvoiceStatus.Paid }),
      );

      await expect(service.cancelInvoice(INVOICE_UUID)).rejects.toBeInstanceOf(
        BadRequestDomainException,
      );
      expect(invoiceRepo.save).not.toHaveBeenCalled();
    });
  });

  describe('registerPayment', () => {
    const dto = { amountPaid: 50, paymentMethod: PaymentMethod.Cash };

    it('registers a partial payment, leaving the invoice pending', async () => {
      manager.findOne.mockResolvedValue(buildInvoice({ payments: [] }));
      manager.save.mockImplementation(async (entity) => {
        if (entity instanceof Payment) return buildPayment({ amountPaid: 50 });
        return entity;
      });

      const result = await service.registerPayment(INVOICE_UUID, dto);

      expect(result.amountPaid).toBe(50);
      expect(eventEmitter.emit).toHaveBeenCalledWith('payment.registered', {
        paymentUuid: PAYMENT_UUID,
      });
      expect(eventEmitter.emit).not.toHaveBeenCalledWith(
        'invoice.paid',
        expect.anything(),
      );
    });

    it('marks the invoice as paid and emits invoice.paid when fully covered', async () => {
      const invoice = buildInvoice({
        amount: 100,
        payments: [buildPayment({ amountPaid: 50 })],
      });
      manager.findOne.mockResolvedValue(invoice);
      manager.save.mockImplementation(async (entity) => {
        if (entity instanceof Payment) return buildPayment({ amountPaid: 50 });
        return entity;
      });

      await service.registerPayment(INVOICE_UUID, dto);

      expect(invoice.status).toBe(InvoiceStatus.Paid);
      expect(eventEmitter.emit).toHaveBeenCalledWith('invoice.paid', {
        invoiceUuid: INVOICE_UUID,
      });
    });

    it('throws NotFoundDomainException when the invoice does not exist', async () => {
      manager.findOne.mockResolvedValue(null);

      await expect(
        service.registerPayment('missing', dto),
      ).rejects.toBeInstanceOf(NotFoundDomainException);
    });

    it('throws BadRequestDomainException when paying a cancelled invoice', async () => {
      manager.findOne.mockResolvedValue(
        buildInvoice({ status: InvoiceStatus.Cancelled }),
      );

      await expect(
        service.registerPayment(INVOICE_UUID, dto),
      ).rejects.toBeInstanceOf(BadRequestDomainException);
      expect(manager.save).not.toHaveBeenCalled();
    });

    it('throws BadRequestDomainException when the invoice is already paid', async () => {
      manager.findOne.mockResolvedValue(
        buildInvoice({ status: InvoiceStatus.Paid }),
      );

      await expect(
        service.registerPayment(INVOICE_UUID, dto),
      ).rejects.toBeInstanceOf(BadRequestDomainException);
      expect(manager.save).not.toHaveBeenCalled();
    });
  });

  describe('findPaymentsByInvoice', () => {
    it('returns the mapped payments of an invoice', async () => {
      paymentRepo.findByInvoiceUuid.mockResolvedValue([buildPayment()]);

      const result = await service.findPaymentsByInvoice(INVOICE_UUID);

      expect(result).toHaveLength(1);
      expect(result[0].id).toBe(PAYMENT_UUID);
      expect(result[0].invoiceUuid).toBe(INVOICE_UUID);
    });
  });
});
