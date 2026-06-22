import { Inject, Injectable } from '@nestjs/common';
import { NotFoundDomainException } from '../../../shared/exceptions/domain.exception';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { PaginatedResponseDto } from '../../../shared/dto/paginated-response.dto';
import { ContractServiceInterface } from '../contracts/contract-service.interface';
import {
  CONTRACT_REPOSITORY,
  type ContractRepositoryInterface,
} from '../repositories/contract-repository.interface';
import { CreateContractDto } from '../dto/create-contract.dto';
import { ContractResponseDto } from '../dto/contract-response.dto';
import { Contract } from '../entities/contract.entity';
import { ContractStatus } from '../enums/contract-status.enum';

@Injectable()
export class ContractService implements ContractServiceInterface {
  constructor(
    @Inject(CONTRACT_REPOSITORY)
    private readonly contractRepository: ContractRepositoryInterface,

    @InjectDataSource()
    private readonly dataSource: DataSource,

    private readonly eventEmitter: EventEmitter2,
  ) {}

  async create(dto: CreateContractDto): Promise<ContractResponseDto> {
    // Validate member exists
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

    const contract = new Contract();
    contract.memberUuid = dto.memberUuid;
    contract.type = dto.type;
    contract.contentSnapshot = dto.contentSnapshot;
    contract.pdfUrl = dto.pdfUrl ?? null;
    contract.ipAddress = dto.ipAddress ?? null;

    const saved = await this.contractRepository.save(contract);

    this.eventEmitter.emit('contract.signed', {
      contractUuid: saved.uuid,
      memberUuid: saved.memberUuid,
    });

    return this.mapToResponse(saved);
  }

  async findByUuid(uuid: string): Promise<ContractResponseDto> {
    const contract = await this.contractRepository.findByUuid(uuid);
    if (!contract) {
      throw new NotFoundDomainException(`Contract with uuid ${uuid} not found`);
    }
    return this.mapToResponse(contract);
  }

  async findAll(
    page: number,
    limit: number,
  ): Promise<PaginatedResponseDto<ContractResponseDto>> {
    const [contracts, total] = await this.contractRepository.findPaginated(
      page,
      limit,
    );
    return {
      data: contracts.map((c) => this.mapToResponse(c)),
      meta: {
        total,
        page,
        limit,
        pageCount: Math.ceil(total / limit),
      },
    };
  }

  async findByMember(
    memberUuid: string,
    page: number,
    limit: number,
  ): Promise<PaginatedResponseDto<ContractResponseDto>> {
    const [contracts, total] = await this.contractRepository.findByMember(
      memberUuid,
      page,
      limit,
    );
    return {
      data: contracts.map((c) => this.mapToResponse(c)),
      meta: {
        total,
        page,
        limit,
        pageCount: Math.ceil(total / limit),
      },
    };
  }

  async terminate(uuid: string): Promise<ContractResponseDto> {
    const contract = await this.contractRepository.findByUuid(uuid);
    if (!contract) {
      throw new NotFoundDomainException(`Contract with uuid ${uuid} not found`);
    }

    contract.status = ContractStatus.Terminated;
    const saved = await this.contractRepository.save(contract);

    this.eventEmitter.emit('contract.terminated', {
      contractUuid: saved.uuid,
      memberUuid: saved.memberUuid,
    });

    return this.mapToResponse(saved);
  }

  private mapToResponse(contract: Contract): ContractResponseDto {
    const dto = new ContractResponseDto();
    dto.id = contract.uuid;
    dto.memberUuid = contract.memberUuid;
    dto.type = contract.type;
    dto.status = contract.status;
    dto.contentSnapshot = contract.contentSnapshot;
    dto.signedAt = contract.signedAt;
    dto.pdfUrl = contract.pdfUrl ?? undefined;
    dto.ipAddress = contract.ipAddress ?? undefined;
    dto.createdAt = contract.createdAt;
    return dto;
  }
}
