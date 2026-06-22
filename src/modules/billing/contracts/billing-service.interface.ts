import { CreateInvoiceDto } from '../dto/create-invoice.dto';
import { CreatePaymentDto } from '../dto/create-payment.dto';
import { InvoiceResponseDto } from '../dto/invoice-response.dto';
import { PaymentResponseDto } from '../dto/payment-response.dto';
import { PaginatedResponseDto } from '../../../shared/dto/paginated-response.dto';

export const BILLING_SERVICE = 'BILLING_SERVICE';

export interface BillingServiceInterface {
  createInvoice(dto: CreateInvoiceDto): Promise<InvoiceResponseDto>;
  findInvoiceByUuid(uuid: string): Promise<InvoiceResponseDto>;
  findAllInvoices(
    page: number,
    limit: number,
    memberUuid?: string,
  ): Promise<PaginatedResponseDto<InvoiceResponseDto>>;
  cancelInvoice(uuid: string): Promise<InvoiceResponseDto>;
  registerPayment(
    invoiceUuid: string,
    dto: CreatePaymentDto,
  ): Promise<PaymentResponseDto>;
  findPaymentsByInvoice(invoiceUuid: string): Promise<PaymentResponseDto[]>;
}
