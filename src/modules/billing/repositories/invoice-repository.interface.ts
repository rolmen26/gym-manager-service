import { Invoice } from '../entities/invoice.entity';

export const INVOICE_REPOSITORY = 'INVOICE_REPOSITORY';

export interface InvoiceRepositoryInterface {
  findByUuid(uuid: string): Promise<Invoice | null>;
  findPaginated(
    page: number,
    limit: number,
    memberUuid?: string,
  ): Promise<[Invoice[], number]>;
  save(invoice: Invoice): Promise<Invoice>;
}
