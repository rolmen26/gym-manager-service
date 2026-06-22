import { NotFoundDomainException, BadRequestDomainException } from '../../../../src/shared/exceptions/domain.exception';
import { MembershipPlan } from '../../../../src/modules/membership/entities/membership-plan.entity';
import { MembershipPlanStatus } from '../../../../src/modules/membership/enums/membership-plan-status.enum';
import { MembershipPlanRepositoryInterface } from '../../../../src/modules/membership/repositories/membership-plan-repository.interface';
import { MembershipPlanService } from '../../../../src/modules/membership/services/membership-plan.service';

describe('MembershipPlanService', () => {
  let service: MembershipPlanService;
  let planRepository: jest.Mocked<MembershipPlanRepositoryInterface>;

  const buildPlan = (
    overrides: Partial<MembershipPlan> = {},
  ): MembershipPlan => {
    const plan = new MembershipPlan();
    plan.id = '1';
    plan.uuid = '11111111-1111-1111-1111-111111111111';
    plan.name = 'Mensual';
    plan.description = 'Acceso ilimitado por 30 días';
    plan.price = '49.99';
    plan.durationDays = 30;
    plan.status = MembershipPlanStatus.Active;
    plan.createdAt = new Date('2026-01-01T00:00:00Z');
    plan.updatedAt = new Date('2026-01-01T00:00:00Z');
    Object.assign(plan, overrides);
    return plan;
  };

  beforeEach(() => {
    planRepository = {
      findByUuid: jest.fn(),
      findByName: jest.fn(),
      findPaginated: jest.fn(),
      save: jest.fn(),
      softRemove: jest.fn(),
    };

    service = new MembershipPlanService(planRepository);
  });

  describe('create', () => {
    it('persists the plan with formatted price and returns the DTO', async () => {
      planRepository.findByName.mockResolvedValue(null);
      planRepository.save.mockImplementation(async (p) =>
        buildPlan({
          name: p.name,
          description: p.description,
          price: p.price,
          durationDays: p.durationDays,
          status: p.status,
        }),
      );

      const dto = await service.create({
        name: 'Mensual',
        description: 'Acceso ilimitado por 30 días',
        price: 49.99,
        durationDays: 30,
      });

      expect(dto.id).toBe('11111111-1111-1111-1111-111111111111');
      expect(dto.price).toBe('49.99');
      expect(dto.status).toBe(MembershipPlanStatus.Active);
      const savedArg = planRepository.save.mock.calls[0][0];
      expect(savedArg.price).toBe('49.99');
    });

    it('rejects creation when the name is already in use', async () => {
      planRepository.findByName.mockResolvedValue(buildPlan());

      await expect(
        service.create({
          name: 'Mensual',
          price: 49.99,
          durationDays: 30,
        }),
      ).rejects.toBeInstanceOf(BadRequestDomainException);
      expect(planRepository.save).not.toHaveBeenCalled();
    });
  });

  describe('findByUuid', () => {
    it('returns the DTO when found', async () => {
      planRepository.findByUuid.mockResolvedValue(buildPlan());
      const dto = await service.findByUuid(
        '11111111-1111-1111-1111-111111111111',
      );
      expect(dto.id).toBe('11111111-1111-1111-1111-111111111111');
    });

    it('throws NotFoundDomainException when missing', async () => {
      planRepository.findByUuid.mockResolvedValue(null);
      await expect(service.findByUuid('missing')).rejects.toBeInstanceOf(
        NotFoundDomainException,
      );
    });
  });

  describe('findAll', () => {
    it('returns paginated response with correct meta', async () => {
      const plans = [buildPlan(), buildPlan({ uuid: 'b', name: 'Anual' })];
      planRepository.findPaginated.mockResolvedValue([plans, 15]);

      const response = await service.findAll(2, 5);

      expect(response.data).toHaveLength(2);
      expect(response.meta).toEqual({
        total: 15,
        page: 2,
        limit: 5,
        pageCount: 3,
      });
    });
  });

  describe('update', () => {
    it('updates price re-formatted to 2 decimals', async () => {
      const existing = buildPlan();
      planRepository.findByUuid.mockResolvedValue(existing);
      planRepository.save.mockImplementation(async (p) => p);

      const dto = await service.update(existing.uuid, { price: 59 });

      expect(dto.price).toBe('59.00');
    });

    it('rejects when changing name to one already in use', async () => {
      const existing = buildPlan();
      planRepository.findByUuid.mockResolvedValue(existing);
      planRepository.findByName.mockResolvedValue(
        buildPlan({ uuid: 'other', name: 'Trimestral' }),
      );

      await expect(
        service.update(existing.uuid, { name: 'Trimestral' }),
      ).rejects.toBeInstanceOf(BadRequestDomainException);
    });
  });

  describe('delete', () => {
    it('soft-removes the plan', async () => {
      const existing = buildPlan();
      planRepository.findByUuid.mockResolvedValue(existing);

      await service.delete(existing.uuid);

      expect(planRepository.softRemove).toHaveBeenCalledWith(existing);
    });
  });

  describe('activate / deactivate', () => {
    it('sets the status to Inactive on deactivate', async () => {
      const existing = buildPlan({ status: MembershipPlanStatus.Active });
      planRepository.findByUuid.mockResolvedValue(existing);
      planRepository.save.mockImplementation(async (p) => p);

      const dto = await service.deactivate(existing.uuid);

      expect(dto.status).toBe(MembershipPlanStatus.Inactive);
    });

    it('is idempotent when the status would not change', async () => {
      const existing = buildPlan({ status: MembershipPlanStatus.Active });
      planRepository.findByUuid.mockResolvedValue(existing);

      const dto = await service.activate(existing.uuid);

      expect(dto.status).toBe(MembershipPlanStatus.Active);
      expect(planRepository.save).not.toHaveBeenCalled();
    });
  });
});
