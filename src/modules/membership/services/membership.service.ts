import { Inject, Injectable } from '@nestjs/common';
import {
  NotFoundDomainException,
  BadRequestDomainException,
} from '../../../shared/exceptions/domain.exception';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { MembershipServiceInterface } from '../contracts/membership-service.interface';
import { CreateMembershipDto } from '../dto/create-membership.dto';
import { MembershipQueryDto } from '../dto/membership-query.dto';
import { MembershipResponseDto } from '../dto/membership-response.dto';
import { Membership } from '../entities/membership.entity';
import { MembershipPlanStatus } from '../enums/membership-plan-status.enum';
import { MembershipStatus } from '../enums/membership-status.enum';
import { MembershipCancelledEvent } from '../events/membership-cancelled.event';
import { MembershipCreatedEvent } from '../events/membership-created.event';
import { MembershipFrozenEvent } from '../events/membership-frozen.event';
import { MembershipUnfrozenEvent } from '../events/membership-unfrozen.event';
import {
  MEMBERSHIP_PLAN_REPOSITORY,
  type MembershipPlanRepositoryInterface,
} from '../repositories/membership-plan-repository.interface';
import {
  MEMBERSHIP_REPOSITORY,
  type MembershipRepositoryInterface,
} from '../repositories/membership-repository.interface';
import { PaginatedResponseDto } from '../../../shared/dto/paginated-response.dto';

@Injectable()
export class MembershipService implements MembershipServiceInterface {
  constructor(
    @Inject(MEMBERSHIP_REPOSITORY)
    private readonly membershipRepository: MembershipRepositoryInterface,
    @Inject(MEMBERSHIP_PLAN_REPOSITORY)
    private readonly planRepository: MembershipPlanRepositoryInterface,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async create(dto: CreateMembershipDto): Promise<MembershipResponseDto> {
    const memberFound = await this.membershipRepository.memberExists(
      dto.memberUuid,
    );
    if (!memberFound) {
      throw new NotFoundDomainException(
        `Member with uuid ${dto.memberUuid} not found`,
      );
    }

    const plan = await this.planRepository.findByUuid(dto.planUuid);
    if (!plan) {
      throw new NotFoundDomainException(
        `Membership plan with uuid ${dto.planUuid} not found`,
      );
    }
    if (plan.status !== MembershipPlanStatus.Active) {
      throw new BadRequestDomainException('Membership plan is not active');
    }

    const startDate = dto.startDate ?? this.today();
    const endDate = this.addDays(startDate, plan.durationDays);

    const membership = new Membership();
    membership.memberUuid = dto.memberUuid;
    membership.planUuid = plan.uuid;
    membership.planNameSnapshot = plan.name;
    membership.priceSnapshot = plan.price;
    membership.durationDaysSnapshot = plan.durationDays;
    membership.startDate = startDate;
    membership.endDate = endDate;
    membership.status = MembershipStatus.Active;

    const saved = await this.membershipRepository.save(membership);

    this.eventEmitter.emit(
      MembershipCreatedEvent.eventName,
      new MembershipCreatedEvent(
        saved.uuid,
        saved.memberUuid,
        saved.planUuid,
        saved.priceSnapshot,
        saved.startDate,
        saved.endDate,
      ),
    );

    return MembershipResponseDto.fromEntity(saved);
  }

  async findByUuid(uuid: string): Promise<MembershipResponseDto> {
    const membership = await this.getOrFail(uuid);
    return MembershipResponseDto.fromEntity(membership);
  }

  async findAll(
    query: MembershipQueryDto,
  ): Promise<PaginatedResponseDto<MembershipResponseDto>> {
    const [memberships, total] = await this.membershipRepository.findPaginated(
      query.page,
      query.limit,
      query.memberUuid,
    );
    const data = memberships.map((m) => MembershipResponseDto.fromEntity(m));
    return PaginatedResponseDto.from(data, total, query.page, query.limit);
  }

  async cancel(uuid: string): Promise<MembershipResponseDto> {
    const membership = await this.getOrFail(uuid);
    if (
      membership.status === MembershipStatus.Cancelled ||
      membership.status === MembershipStatus.Expired
    ) {
      throw new BadRequestDomainException(
        `Membership in status ${membership.status} cannot be cancelled`,
      );
    }

    membership.status = MembershipStatus.Cancelled;
    const saved = await this.membershipRepository.save(membership);

    this.eventEmitter.emit(
      MembershipCancelledEvent.eventName,
      new MembershipCancelledEvent(saved.uuid, saved.memberUuid),
    );

    return MembershipResponseDto.fromEntity(saved);
  }

  async freeze(uuid: string): Promise<MembershipResponseDto> {
    const membership = await this.getOrFail(uuid);
    if (membership.status !== MembershipStatus.Active) {
      throw new BadRequestDomainException(
        'Only active memberships can be frozen',
      );
    }

    membership.status = MembershipStatus.Frozen;
    const saved = await this.membershipRepository.save(membership);

    this.eventEmitter.emit(
      MembershipFrozenEvent.eventName,
      new MembershipFrozenEvent(saved.uuid, saved.memberUuid),
    );

    return MembershipResponseDto.fromEntity(saved);
  }

  async unfreeze(uuid: string): Promise<MembershipResponseDto> {
    const membership = await this.getOrFail(uuid);
    if (membership.status !== MembershipStatus.Frozen) {
      throw new BadRequestDomainException(
        'Only frozen memberships can be unfrozen',
      );
    }

    membership.status = MembershipStatus.Active;
    const saved = await this.membershipRepository.save(membership);

    this.eventEmitter.emit(
      MembershipUnfrozenEvent.eventName,
      new MembershipUnfrozenEvent(saved.uuid, saved.memberUuid),
    );

    return MembershipResponseDto.fromEntity(saved);
  }

  private async getOrFail(uuid: string): Promise<Membership> {
    const membership = await this.membershipRepository.findByUuid(uuid);
    if (!membership) {
      throw new NotFoundDomainException(
        `Membership with uuid ${uuid} not found`,
      );
    }
    return membership;
  }

  private today(): string {
    return new Date().toISOString().slice(0, 10);
  }

  private addDays(isoDate: string, days: number): string {
    const date = new Date(`${isoDate}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString().slice(0, 10);
  }
}
