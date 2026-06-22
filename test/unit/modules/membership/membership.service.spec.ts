import { NotFoundDomainException, BadRequestDomainException } from '../../../../src/shared/exceptions/domain.exception';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { MembershipPlan } from '../../../../src/modules/membership/entities/membership-plan.entity';
import { Membership } from '../../../../src/modules/membership/entities/membership.entity';
import { MembershipPlanStatus } from '../../../../src/modules/membership/enums/membership-plan-status.enum';
import { MembershipStatus } from '../../../../src/modules/membership/enums/membership-status.enum';
import { MembershipCancelledEvent } from '../../../../src/modules/membership/events/membership-cancelled.event';
import { MembershipCreatedEvent } from '../../../../src/modules/membership/events/membership-created.event';
import { MembershipFrozenEvent } from '../../../../src/modules/membership/events/membership-frozen.event';
import { MembershipUnfrozenEvent } from '../../../../src/modules/membership/events/membership-unfrozen.event';
import { MembershipPlanRepositoryInterface } from '../../../../src/modules/membership/repositories/membership-plan-repository.interface';
import { MembershipRepositoryInterface } from '../../../../src/modules/membership/repositories/membership-repository.interface';
import { MembershipService } from '../../../../src/modules/membership/services/membership.service';

describe('MembershipService', () => {
  let service: MembershipService;
  let membershipRepository: jest.Mocked<MembershipRepositoryInterface>;
  let planRepository: jest.Mocked<MembershipPlanRepositoryInterface>;
  let eventEmitter: jest.Mocked<Pick<EventEmitter2, 'emit'>>;

  const MEMBER_UUID = '22222222-2222-2222-2222-222222222222';
  const PLAN_UUID = '11111111-1111-1111-1111-111111111111';
  const MEMBERSHIP_UUID = '33333333-3333-3333-3333-333333333333';

  const buildPlan = (
    overrides: Partial<MembershipPlan> = {},
  ): MembershipPlan => {
    const plan = new MembershipPlan();
    plan.id = '1';
    plan.uuid = PLAN_UUID;
    plan.name = 'Mensual';
    plan.description = null;
    plan.price = '49.99';
    plan.durationDays = 30;
    plan.status = MembershipPlanStatus.Active;
    plan.createdAt = new Date('2026-01-01T00:00:00Z');
    plan.updatedAt = new Date('2026-01-01T00:00:00Z');
    Object.assign(plan, overrides);
    return plan;
  };

  const buildMembership = (overrides: Partial<Membership> = {}): Membership => {
    const m = new Membership();
    m.id = '1';
    m.uuid = MEMBERSHIP_UUID;
    m.memberUuid = MEMBER_UUID;
    m.planUuid = PLAN_UUID;
    m.planNameSnapshot = 'Mensual';
    m.priceSnapshot = '49.99';
    m.durationDaysSnapshot = 30;
    m.startDate = '2026-05-29';
    m.endDate = '2026-06-28';
    m.status = MembershipStatus.Active;
    m.createdAt = new Date('2026-05-29T00:00:00Z');
    m.updatedAt = new Date('2026-05-29T00:00:00Z');
    Object.assign(m, overrides);
    return m;
  };

  beforeEach(() => {
    membershipRepository = {
      findByUuid: jest.fn(),
      findPaginated: jest.fn(),
      save: jest.fn(),
      memberExists: jest.fn(),
    };
    planRepository = {
      findByUuid: jest.fn(),
      findByName: jest.fn(),
      findPaginated: jest.fn(),
      save: jest.fn(),
      softRemove: jest.fn(),
    };
    eventEmitter = { emit: jest.fn() };

    service = new MembershipService(
      membershipRepository,
      planRepository,
      eventEmitter as unknown as EventEmitter2,
    );
  });

  describe('create', () => {
    it('snapshots the plan values, emits membership.created and returns the DTO', async () => {
      membershipRepository.memberExists.mockResolvedValue(true);
      planRepository.findByUuid.mockResolvedValue(buildPlan());
      membershipRepository.save.mockImplementation(async (m) =>
        buildMembership({
          memberUuid: m.memberUuid,
          planUuid: m.planUuid,
          planNameSnapshot: m.planNameSnapshot,
          priceSnapshot: m.priceSnapshot,
          durationDaysSnapshot: m.durationDaysSnapshot,
          startDate: m.startDate,
          endDate: m.endDate,
          status: m.status,
        }),
      );

      const dto = await service.create({
        memberUuid: MEMBER_UUID,
        planUuid: PLAN_UUID,
        startDate: '2026-05-29',
      });

      expect(dto.id).toBe(MEMBERSHIP_UUID);
      expect(dto.planNameSnapshot).toBe('Mensual');
      expect(dto.priceSnapshot).toBe('49.99');
      expect(dto.durationDaysSnapshot).toBe(30);
      expect(dto.startDate).toBe('2026-05-29');
      expect(dto.endDate).toBe('2026-06-28');
      expect(dto.status).toBe(MembershipStatus.Active);

      expect(eventEmitter.emit).toHaveBeenCalledTimes(1);
      const [eventName, payload] = eventEmitter.emit.mock.calls[0];
      expect(eventName).toBe(MembershipCreatedEvent.eventName);
      expect(payload).toBeInstanceOf(MembershipCreatedEvent);
      expect((payload as MembershipCreatedEvent).memberUuid).toBe(MEMBER_UUID);
    });

    it('preserves the price snapshot when the plan price later changes', async () => {
      membershipRepository.memberExists.mockResolvedValue(true);
      planRepository.findByUuid.mockResolvedValue(
        buildPlan({ price: '49.99', name: 'Mensual' }),
      );
      membershipRepository.save.mockImplementation(async (m) =>
        buildMembership({
          priceSnapshot: m.priceSnapshot,
          planNameSnapshot: m.planNameSnapshot,
        }),
      );

      const dto = await service.create({
        memberUuid: MEMBER_UUID,
        planUuid: PLAN_UUID,
        startDate: '2026-05-29',
      });

      expect(dto.priceSnapshot).toBe('49.99');
      const savedArg = membershipRepository.save.mock.calls[0][0];
      expect(savedArg.priceSnapshot).toBe('49.99');
      expect(savedArg.planNameSnapshot).toBe('Mensual');
    });

    it('throws NotFoundDomainException when the member does not exist', async () => {
      membershipRepository.memberExists.mockResolvedValue(false);

      await expect(
        service.create({ memberUuid: MEMBER_UUID, planUuid: PLAN_UUID }),
      ).rejects.toBeInstanceOf(NotFoundDomainException);
      expect(membershipRepository.save).not.toHaveBeenCalled();
    });

    it('throws NotFoundDomainException when the plan does not exist', async () => {
      membershipRepository.memberExists.mockResolvedValue(true);
      planRepository.findByUuid.mockResolvedValue(null);

      await expect(
        service.create({ memberUuid: MEMBER_UUID, planUuid: PLAN_UUID }),
      ).rejects.toBeInstanceOf(NotFoundDomainException);
    });

    it('rejects when the plan is inactive', async () => {
      membershipRepository.memberExists.mockResolvedValue(true);
      planRepository.findByUuid.mockResolvedValue(
        buildPlan({ status: MembershipPlanStatus.Inactive }),
      );

      await expect(
        service.create({ memberUuid: MEMBER_UUID, planUuid: PLAN_UUID }),
      ).rejects.toBeInstanceOf(BadRequestDomainException);
    });

    it('defaults startDate to today when not provided', async () => {
      membershipRepository.memberExists.mockResolvedValue(true);
      planRepository.findByUuid.mockResolvedValue(buildPlan());
      membershipRepository.save.mockImplementation(async (m) => m);

      await service.create({ memberUuid: MEMBER_UUID, planUuid: PLAN_UUID });

      const savedArg = membershipRepository.save.mock.calls[0][0];
      const today = new Date().toISOString().slice(0, 10);
      expect(savedArg.startDate).toBe(today);
    });
  });

  describe('cancel', () => {
    it('sets status to Cancelled and emits cancelled event', async () => {
      const existing = buildMembership({ status: MembershipStatus.Active });
      membershipRepository.findByUuid.mockResolvedValue(existing);
      membershipRepository.save.mockImplementation(async (m) => m);

      const dto = await service.cancel(existing.uuid);

      expect(dto.status).toBe(MembershipStatus.Cancelled);
      expect(eventEmitter.emit).toHaveBeenCalledWith(
        MembershipCancelledEvent.eventName,
        expect.any(MembershipCancelledEvent),
      );
    });

    it('rejects when the membership is already cancelled', async () => {
      const existing = buildMembership({ status: MembershipStatus.Cancelled });
      membershipRepository.findByUuid.mockResolvedValue(existing);

      await expect(service.cancel(existing.uuid)).rejects.toBeInstanceOf(
        BadRequestDomainException,
      );
    });

    it('rejects when the membership is expired', async () => {
      const existing = buildMembership({ status: MembershipStatus.Expired });
      membershipRepository.findByUuid.mockResolvedValue(existing);

      await expect(service.cancel(existing.uuid)).rejects.toBeInstanceOf(
        BadRequestDomainException,
      );
    });
  });

  describe('freeze / unfreeze', () => {
    it('freezes only from Active', async () => {
      const existing = buildMembership({ status: MembershipStatus.Active });
      membershipRepository.findByUuid.mockResolvedValue(existing);
      membershipRepository.save.mockImplementation(async (m) => m);

      const dto = await service.freeze(existing.uuid);

      expect(dto.status).toBe(MembershipStatus.Frozen);
      expect(eventEmitter.emit).toHaveBeenCalledWith(
        MembershipFrozenEvent.eventName,
        expect.any(MembershipFrozenEvent),
      );
    });

    it('rejects freeze when not Active', async () => {
      const existing = buildMembership({ status: MembershipStatus.Frozen });
      membershipRepository.findByUuid.mockResolvedValue(existing);

      await expect(service.freeze(existing.uuid)).rejects.toBeInstanceOf(
        BadRequestDomainException,
      );
    });

    it('unfreezes only from Frozen', async () => {
      const existing = buildMembership({ status: MembershipStatus.Frozen });
      membershipRepository.findByUuid.mockResolvedValue(existing);
      membershipRepository.save.mockImplementation(async (m) => m);

      const dto = await service.unfreeze(existing.uuid);

      expect(dto.status).toBe(MembershipStatus.Active);
      expect(eventEmitter.emit).toHaveBeenCalledWith(
        MembershipUnfrozenEvent.eventName,
        expect.any(MembershipUnfrozenEvent),
      );
    });

    it('rejects unfreeze when not Frozen', async () => {
      const existing = buildMembership({ status: MembershipStatus.Active });
      membershipRepository.findByUuid.mockResolvedValue(existing);

      await expect(service.unfreeze(existing.uuid)).rejects.toBeInstanceOf(
        BadRequestDomainException,
      );
    });
  });

  describe('findAll', () => {
    it('forwards memberUuid filter to the repository', async () => {
      membershipRepository.findPaginated.mockResolvedValue([
        [buildMembership()],
        1,
      ]);

      const response = await service.findAll({
        page: 1,
        limit: 10,
        memberUuid: MEMBER_UUID,
      });

      expect(response.data).toHaveLength(1);
      expect(membershipRepository.findPaginated).toHaveBeenCalledWith(
        1,
        10,
        MEMBER_UUID,
      );
    });
  });

  describe('findByUuid', () => {
    it('throws NotFoundDomainException when missing', async () => {
      membershipRepository.findByUuid.mockResolvedValue(null);
      await expect(service.findByUuid('missing')).rejects.toBeInstanceOf(
        NotFoundDomainException,
      );
    });
  });
});
