import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Invoice } from '../entities/invoice.entity';
import { InvoiceRepositoryInterface } from './invoice-repository.interface';

@Injectable()
export class InvoiceRepository implements InvoiceRepositoryInterface {
  constructor(
    @InjectRepository(Invoice)
    private readonly repo: Repository<Invoice>,
  ) {}

  findByUuid(uuid: string): Promise<Invoice | null> {
    return this.repo.findOne({
      where: { uuid },
      relations: { payments: true },
    });
  }

  findPaginated(
    page: number,
    limit: number,
    memberUuid?: string,
  ): Promise<[Invoice[], number]> {
    const query = this.repo.createQueryBuilder('invoice');
    if (memberUuid) {
      query.where('invoice.memberUuid = :memberUuid', { memberUuid });
    }
    return query
      .orderBy('invoice.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();
  }

  save(invoice: Invoice): Promise<Invoice> {
    return this.repo.save(invoice);
  }
}
