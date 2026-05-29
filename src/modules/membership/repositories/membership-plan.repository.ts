import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MembershipPlan } from '../entities/membership-plan.entity';
import { MembershipPlanRepositoryInterface } from './membership-plan-repository.interface';

@Injectable()
export class MembershipPlanRepository
  implements MembershipPlanRepositoryInterface
{
  constructor(
    @InjectRepository(MembershipPlan)
    private readonly repo: Repository<MembershipPlan>,
  ) {}

  findByUuid(uuid: string): Promise<MembershipPlan | null> {
    return this.repo.findOneBy({ uuid });
  }

  findByName(name: string): Promise<MembershipPlan | null> {
    return this.repo.findOneBy({ name });
  }

  findPaginated(
    page: number,
    limit: number,
  ): Promise<[MembershipPlan[], number]> {
    return this.repo.findAndCount({
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
  }

  save(plan: MembershipPlan): Promise<MembershipPlan> {
    return this.repo.save(plan);
  }

  async softRemove(plan: MembershipPlan): Promise<void> {
    await this.repo.softRemove(plan);
  }
}
