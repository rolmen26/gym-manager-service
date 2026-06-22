import { Contract } from '../entities/contract.entity';

export const CONTRACT_REPOSITORY = 'CONTRACT_REPOSITORY';

export interface ContractRepositoryInterface {
  findByUuid(uuid: string): Promise<Contract | null>;
  findPaginated(page: number, limit: number): Promise<[Contract[], number]>;
  findByMember(
    memberUuid: string,
    page: number,
    limit: number,
  ): Promise<[Contract[], number]>;
  save(contract: Contract): Promise<Contract>;
}
