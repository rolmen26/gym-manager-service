import { NotFoundDomainException, BadRequestDomainException } from '../../../../src/shared/exceptions/domain.exception';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Member } from '../../../../src/modules/member/entities/member.entity';
import { MemberStatus } from '../../../../src/modules/member/enums/member-status.enum';
import { MemberCreatedEvent } from '../../../../src/modules/member/events/member-created.event';
import { MemberRepositoryInterface } from '../../../../src/modules/member/repositories/member-repository.interface';
import { MemberService } from '../../../../src/modules/member/services/member.service';

describe('MemberService', () => {
  let service: MemberService;
  let memberRepository: jest.Mocked<MemberRepositoryInterface>;
  let eventEmitter: jest.Mocked<Pick<EventEmitter2, 'emit'>>;
  let fileUploadService: { getPublicUrl: jest.Mock; remove: jest.Mock };

  const buildMember = (overrides: Partial<Member> = {}): Member => {
    const member = new Member();
    member.id = '1';
    member.uuid = '22222222-2222-2222-2222-222222222222';
    member.firstName = 'Ana';
    member.lastName = 'García';
    member.email = 'ana@example.com';
    member.status = MemberStatus.Active;
    member.createdAt = new Date('2026-01-01T00:00:00Z');
    member.updatedAt = new Date('2026-01-01T00:00:00Z');
    Object.assign(member, overrides);
    return member;
  };

  beforeEach(() => {
    memberRepository = {
      findByUuid: jest.fn(),
      findByEmail: jest.fn(),
      findPaginated: jest.fn(),
      save: jest.fn(),
      softRemove: jest.fn(),
    };
    eventEmitter = { emit: jest.fn() };
    fileUploadService = { getPublicUrl: jest.fn(), remove: jest.fn() };

    service = new MemberService(
      memberRepository,
      eventEmitter as unknown as EventEmitter2,
      fileUploadService,
    );
  });

  describe('create', () => {
    it('persists the member, emits member.created, and returns the DTO', async () => {
      memberRepository.findByEmail.mockResolvedValue(null);
      memberRepository.save.mockImplementation(async (m) => {
        const saved = buildMember({
          firstName: m.firstName,
          lastName: m.lastName,
          email: m.email,
          status: m.status,
        });
        return saved;
      });

      const dto = await service.create({
        firstName: 'Ana',
        lastName: 'García',
        email: 'ana@example.com',
      });

      expect(dto.id).toBe('22222222-2222-2222-2222-222222222222');
      expect(dto.firstName).toBe('Ana');
      expect(dto.status).toBe(MemberStatus.Active);

      expect(memberRepository.save).toHaveBeenCalledTimes(1);
      const savedArg = memberRepository.save.mock.calls[0][0];
      expect(savedArg.status).toBe(MemberStatus.Active);

      expect(eventEmitter.emit).toHaveBeenCalledTimes(1);
      const [eventName, payload] = eventEmitter.emit.mock.calls[0];
      expect(eventName).toBe(MemberCreatedEvent.eventName);
      expect(payload).toBeInstanceOf(MemberCreatedEvent);
      expect((payload as MemberCreatedEvent).memberUuid).toBe(dto.id);
    });

    it('rejects creation when email is already in use', async () => {
      memberRepository.findByEmail.mockResolvedValue(buildMember());

      await expect(
        service.create({
          firstName: 'X',
          lastName: 'Y',
          email: 'ana@example.com',
        }),
      ).rejects.toBeInstanceOf(BadRequestDomainException);
      expect(memberRepository.save).not.toHaveBeenCalled();
      expect(eventEmitter.emit).not.toHaveBeenCalled();
    });
  });

  describe('findByUuid', () => {
    it('returns the DTO when found', async () => {
      memberRepository.findByUuid.mockResolvedValue(buildMember());
      const dto = await service.findByUuid(
        '22222222-2222-2222-2222-222222222222',
      );
      expect(dto.id).toBe('22222222-2222-2222-2222-222222222222');
    });

    it('throws NotFoundDomainException when missing', async () => {
      memberRepository.findByUuid.mockResolvedValue(null);
      await expect(service.findByUuid('missing')).rejects.toBeInstanceOf(
        NotFoundDomainException,
      );
    });
  });

  describe('findAll', () => {
    it('returns a paginated response with correct meta', async () => {
      const members = [
        buildMember(),
        buildMember({ uuid: 'b', email: 'b@x.com' }),
      ];
      memberRepository.findPaginated.mockResolvedValue([members, 25]);

      const response = await service.findAll(2, 10);

      expect(response.data).toHaveLength(2);
      expect(response.meta).toEqual({
        total: 25,
        page: 2,
        limit: 10,
        pageCount: 3,
      });
      expect(memberRepository.findPaginated).toHaveBeenCalledWith(2, 10);
    });

    it('returns pageCount=0 when there are no records', async () => {
      memberRepository.findPaginated.mockResolvedValue([[], 0]);
      const response = await service.findAll(1, 10);
      expect(response.data).toEqual([]);
      expect(response.meta.pageCount).toBe(0);
    });
  });

  describe('update', () => {
    it('updates fields and saves the member', async () => {
      const existing = buildMember();
      memberRepository.findByUuid.mockResolvedValue(existing);
      memberRepository.save.mockImplementation(async (m) => m);

      const dto = await service.update(existing.uuid, {
        firstName: 'Ana María',
      });

      expect(dto.firstName).toBe('Ana María');
      expect(memberRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({ firstName: 'Ana María' }),
      );
    });

    it('rejects when changing email to one already in use', async () => {
      const existing = buildMember();
      memberRepository.findByUuid.mockResolvedValue(existing);
      memberRepository.findByEmail.mockResolvedValue(
        buildMember({ uuid: 'other', email: 'taken@example.com' }),
      );

      await expect(
        service.update(existing.uuid, { email: 'taken@example.com' }),
      ).rejects.toBeInstanceOf(BadRequestDomainException);
      expect(memberRepository.save).not.toHaveBeenCalled();
    });

    it('throws NotFoundDomainException when the member does not exist', async () => {
      memberRepository.findByUuid.mockResolvedValue(null);
      await expect(
        service.update('missing', { firstName: 'X' }),
      ).rejects.toBeInstanceOf(NotFoundDomainException);
    });
  });

  describe('delete', () => {
    it('soft-removes the member', async () => {
      const existing = buildMember();
      memberRepository.findByUuid.mockResolvedValue(existing);

      await service.delete(existing.uuid);

      expect(memberRepository.softRemove).toHaveBeenCalledWith(existing);
    });

    it('throws NotFoundDomainException when missing', async () => {
      memberRepository.findByUuid.mockResolvedValue(null);
      await expect(service.delete('missing')).rejects.toBeInstanceOf(
        NotFoundDomainException,
      );
    });
  });

  describe('activate / deactivate', () => {
    it('sets the status to Inactive on deactivate', async () => {
      const existing = buildMember({ status: MemberStatus.Active });
      memberRepository.findByUuid.mockResolvedValue(existing);
      memberRepository.save.mockImplementation(async (m) => m);

      const dto = await service.deactivate(existing.uuid);

      expect(dto.status).toBe(MemberStatus.Inactive);
      expect(memberRepository.save).toHaveBeenCalled();
    });

    it('sets the status to Active on activate', async () => {
      const existing = buildMember({ status: MemberStatus.Inactive });
      memberRepository.findByUuid.mockResolvedValue(existing);
      memberRepository.save.mockImplementation(async (m) => m);

      const dto = await service.activate(existing.uuid);

      expect(dto.status).toBe(MemberStatus.Active);
    });

    it('is idempotent when the status would not change', async () => {
      const existing = buildMember({ status: MemberStatus.Active });
      memberRepository.findByUuid.mockResolvedValue(existing);

      const dto = await service.activate(existing.uuid);

      expect(dto.status).toBe(MemberStatus.Active);
      expect(memberRepository.save).not.toHaveBeenCalled();
    });
  });
});
