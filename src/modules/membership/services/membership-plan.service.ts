import { Inject, Injectable } from '@nestjs/common';
import {
  NotFoundDomainException,
  BadRequestDomainException,
} from '../../../shared/exceptions/domain.exception';
import { MembershipPlanServiceInterface } from '../contracts/membership-plan-service.interface';
import { CreateMembershipPlanDto } from '../dto/create-membership-plan.dto';
import { MembershipPlanResponseDto } from '../dto/membership-plan-response.dto';
import { UpdateMembershipPlanDto } from '../dto/update-membership-plan.dto';
import { MembershipPlan } from '../entities/membership-plan.entity';
import { MembershipPlanStatus } from '../enums/membership-plan-status.enum';
import {
  MEMBERSHIP_PLAN_REPOSITORY,
  type MembershipPlanRepositoryInterface,
} from '../repositories/membership-plan-repository.interface';
import { PaginatedResponseDto } from '../../../shared/dto/paginated-response.dto';

@Injectable()
export class MembershipPlanService implements MembershipPlanServiceInterface {
  constructor(
    @Inject(MEMBERSHIP_PLAN_REPOSITORY)
    private readonly planRepository: MembershipPlanRepositoryInterface,
  ) {}

  async create(
    dto: CreateMembershipPlanDto,
  ): Promise<MembershipPlanResponseDto> {
    await this.ensureNameIsFree(dto.name);

    const plan = new MembershipPlan();
    plan.name = dto.name;
    plan.description = dto.description ?? null;
    plan.price = dto.price.toFixed(2);
    plan.durationDays = dto.durationDays;
    plan.status = MembershipPlanStatus.Active;

    const saved = await this.planRepository.save(plan);
    return MembershipPlanResponseDto.fromEntity(saved);
  }

  async findByUuid(uuid: string): Promise<MembershipPlanResponseDto> {
    const plan = await this.getOrFail(uuid);
    return MembershipPlanResponseDto.fromEntity(plan);
  }

  async findAll(
    page: number,
    limit: number,
  ): Promise<PaginatedResponseDto<MembershipPlanResponseDto>> {
    const [plans, total] = await this.planRepository.findPaginated(page, limit);
    const data = plans.map((p) => MembershipPlanResponseDto.fromEntity(p));
    return PaginatedResponseDto.from(data, total, page, limit);
  }

  async update(
    uuid: string,
    dto: UpdateMembershipPlanDto,
  ): Promise<MembershipPlanResponseDto> {
    const plan = await this.getOrFail(uuid);

    if (dto.name && dto.name !== plan.name) {
      await this.ensureNameIsFree(dto.name);
      plan.name = dto.name;
    }
    if (dto.description !== undefined) plan.description = dto.description;
    if (dto.price !== undefined) plan.price = dto.price.toFixed(2);
    if (dto.durationDays !== undefined) plan.durationDays = dto.durationDays;

    const saved = await this.planRepository.save(plan);
    return MembershipPlanResponseDto.fromEntity(saved);
  }

  async delete(uuid: string): Promise<void> {
    const plan = await this.getOrFail(uuid);
    await this.planRepository.softRemove(plan);
  }

  activate(uuid: string): Promise<MembershipPlanResponseDto> {
    return this.changeStatus(uuid, MembershipPlanStatus.Active);
  }

  deactivate(uuid: string): Promise<MembershipPlanResponseDto> {
    return this.changeStatus(uuid, MembershipPlanStatus.Inactive);
  }

  private async changeStatus(
    uuid: string,
    status: MembershipPlanStatus,
  ): Promise<MembershipPlanResponseDto> {
    const plan = await this.getOrFail(uuid);
    if (plan.status === status) {
      return MembershipPlanResponseDto.fromEntity(plan);
    }
    plan.status = status;
    const saved = await this.planRepository.save(plan);
    return MembershipPlanResponseDto.fromEntity(saved);
  }

  private async getOrFail(uuid: string): Promise<MembershipPlan> {
    const plan = await this.planRepository.findByUuid(uuid);
    if (!plan) {
      throw new NotFoundDomainException(
        `Membership plan with uuid ${uuid} not found`,
      );
    }
    return plan;
  }

  private async ensureNameIsFree(name: string): Promise<void> {
    const existing = await this.planRepository.findByName(name);
    if (existing) {
      throw new BadRequestDomainException('Plan name is already in use');
    }
  }
}
