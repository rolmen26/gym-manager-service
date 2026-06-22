import { PaginatedResponseDto } from '../../../shared/dto/paginated-response.dto';
import { ContractResponseDto } from '../dto/contract-response.dto';
import { CreateContractDto } from '../dto/create-contract.dto';

export const CONTRACT_SERVICE = 'CONTRACT_SERVICE';

export interface ContractServiceInterface {
  create(dto: CreateContractDto): Promise<ContractResponseDto>;
  findByUuid(uuid: string): Promise<ContractResponseDto>;
  findAll(
    page: number,
    limit: number,
  ): Promise<PaginatedResponseDto<ContractResponseDto>>;
  findByMember(
    memberUuid: string,
    page: number,
    limit: number,
  ): Promise<PaginatedResponseDto<ContractResponseDto>>;
  terminate(uuid: string): Promise<ContractResponseDto>;
}
