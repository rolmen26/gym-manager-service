import { EventEmitter2 } from '@nestjs/event-emitter';
import { DataSource } from 'typeorm';
import { ContractService } from '../../../../src/modules/contract/services/contract.service';
import { ContractRepositoryInterface } from '../../../../src/modules/contract/repositories/contract-repository.interface';
import { Contract } from '../../../../src/modules/contract/entities/contract.entity';
import { ContractStatus } from '../../../../src/modules/contract/enums/contract-status.enum';
import { ContractType } from '../../../../src/modules/contract/enums/contract-type.enum';
import { NotFoundDomainException } from '../../../../src/shared/exceptions/domain.exception';

describe('ContractService', () => {
  let service: ContractService;
  let repository: jest.Mocked<ContractRepositoryInterface>;
  let eventEmitter: jest.Mocked<Pick<EventEmitter2, 'emit'>>;
  let memberExistsQb: { getRawOne: jest.Mock };
  let dataSource: jest.Mocked<Pick<DataSource, 'createQueryBuilder'>>;

  const MEMBER_UUID = '11111111-1111-1111-1111-111111111111';
  const CONTRACT_UUID = '22222222-2222-2222-2222-222222222222';

  const buildContract = (overrides: Partial<Contract> = {}): Contract => {
    const contract = new Contract();
    contract.id = '1';
    contract.uuid = CONTRACT_UUID;
    contract.memberUuid = MEMBER_UUID;
    contract.type = ContractType.MembershipAgreement;
    contract.status = ContractStatus.Active;
    contract.contentSnapshot = 'Full agreement text';
    contract.signedAt = new Date('2026-06-01T00:00:00Z');
    contract.pdfUrl = null;
    contract.ipAddress = null;
    contract.createdAt = new Date('2026-06-01T00:00:00Z');
    contract.updatedAt = new Date('2026-06-01T00:00:00Z');
    Object.assign(contract, overrides);
    return contract;
  };

  beforeEach(() => {
    repository = {
      findByUuid: jest.fn(),
      findPaginated: jest.fn(),
      findByMember: jest.fn(),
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
    dataSource = {
      createQueryBuilder: jest.fn(() => qbChain),
    } as unknown as jest.Mocked<Pick<DataSource, 'createQueryBuilder'>>;

    service = new ContractService(
      repository,
      dataSource as unknown as DataSource,
      eventEmitter as unknown as EventEmitter2,
    );
  });

  describe('create', () => {
    const dto = {
      memberUuid: MEMBER_UUID,
      type: ContractType.MembershipAgreement,
      contentSnapshot: 'Full agreement text',
    };

    it('creates an active contract snapshotting the content and emits contract.signed', async () => {
      memberExistsQb.getRawOne.mockResolvedValue({ exists: 1 });
      repository.save.mockImplementation(async (c) =>
        buildContract({
          memberUuid: c.memberUuid,
          type: c.type,
          contentSnapshot: c.contentSnapshot,
          pdfUrl: c.pdfUrl,
          ipAddress: c.ipAddress,
        }),
      );

      const result = await service.create(dto);

      expect(result.memberUuid).toBe(MEMBER_UUID);
      expect(result.status).toBe(ContractStatus.Active);
      expect(result.contentSnapshot).toBe('Full agreement text');
      const saved = repository.save.mock.calls[0][0];
      expect(saved.pdfUrl).toBeNull();
      expect(saved.ipAddress).toBeNull();
      expect(eventEmitter.emit).toHaveBeenCalledWith('contract.signed', {
        contractUuid: CONTRACT_UUID,
        memberUuid: MEMBER_UUID,
      });
    });

    it('throws NotFoundDomainException when the member does not exist', async () => {
      memberExistsQb.getRawOne.mockResolvedValue(undefined);

      await expect(service.create(dto)).rejects.toBeInstanceOf(
        NotFoundDomainException,
      );
      expect(repository.save).not.toHaveBeenCalled();
    });
  });

  describe('findByUuid', () => {
    it('returns the DTO when found', async () => {
      repository.findByUuid.mockResolvedValue(buildContract());

      const result = await service.findByUuid(CONTRACT_UUID);

      expect(result.id).toBe(CONTRACT_UUID);
    });

    it('throws NotFoundDomainException when missing', async () => {
      repository.findByUuid.mockResolvedValue(null);

      await expect(service.findByUuid('missing')).rejects.toBeInstanceOf(
        NotFoundDomainException,
      );
    });
  });

  describe('findAll', () => {
    it('returns a paginated response', async () => {
      repository.findPaginated.mockResolvedValue([[buildContract()], 1]);

      const response = await service.findAll(1, 10);

      expect(response.data).toHaveLength(1);
      expect(response.meta).toEqual({
        total: 1,
        page: 1,
        limit: 10,
        pageCount: 1,
      });
      expect(repository.findPaginated).toHaveBeenCalledWith(1, 10);
    });
  });

  describe('findByMember', () => {
    it('returns a paginated response and forwards the memberUuid', async () => {
      repository.findByMember.mockResolvedValue([[buildContract()], 1]);

      const response = await service.findByMember(MEMBER_UUID, 1, 10);

      expect(response.data).toHaveLength(1);
      expect(repository.findByMember).toHaveBeenCalledWith(MEMBER_UUID, 1, 10);
    });
  });

  describe('terminate', () => {
    it('terminates an active contract and emits contract.terminated', async () => {
      repository.findByUuid.mockResolvedValue(buildContract());
      repository.save.mockImplementation(async (c) => c);

      const result = await service.terminate(CONTRACT_UUID);

      expect(result.status).toBe(ContractStatus.Terminated);
      expect(eventEmitter.emit).toHaveBeenCalledWith('contract.terminated', {
        contractUuid: CONTRACT_UUID,
        memberUuid: MEMBER_UUID,
      });
    });

    it('throws NotFoundDomainException when missing', async () => {
      repository.findByUuid.mockResolvedValue(null);

      await expect(service.terminate('missing')).rejects.toBeInstanceOf(
        NotFoundDomainException,
      );
      expect(repository.save).not.toHaveBeenCalled();
    });
  });
});
