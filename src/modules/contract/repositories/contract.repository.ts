import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Contract } from '../entities/contract.entity';
import { ContractRepositoryInterface } from './contract-repository.interface';

@Injectable()
export class ContractRepository implements ContractRepositoryInterface {
  constructor(
    @InjectRepository(Contract)
    private readonly repo: Repository<Contract>,
  ) {}

  findByUuid(uuid: string): Promise<Contract | null> {
    return this.repo.findOneBy({ uuid });
  }

  findPaginated(page: number, limit: number): Promise<[Contract[], number]> {
    return this.repo.findAndCount({
      skip: (page - 1) * limit,
      take: limit,
      order: { createdAt: 'DESC' },
    });
  }

  findByMember(
    memberUuid: string,
    page: number,
    limit: number,
  ): Promise<[Contract[], number]> {
    return this.repo.findAndCount({
      where: { memberUuid },
      skip: (page - 1) * limit,
      take: limit,
      order: { createdAt: 'DESC' },
    });
  }

  save(contract: Contract): Promise<Contract> {
    return this.repo.save(contract);
  }
}
