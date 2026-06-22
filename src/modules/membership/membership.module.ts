import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MEMBERSHIP_PLAN_SERVICE } from './contracts/membership-plan-service.interface';
import { MEMBERSHIP_SERVICE } from './contracts/membership-service.interface';
import { MembershipPlanController } from './controllers/membership-plan.controller';
import { MembershipController } from './controllers/membership.controller';
import { MembershipPlan } from './entities/membership-plan.entity';
import { Membership } from './entities/membership.entity';
import { MEMBERSHIP_PLAN_REPOSITORY } from './repositories/membership-plan-repository.interface';
import { MembershipPlanRepository } from './repositories/membership-plan.repository';
import { MEMBERSHIP_REPOSITORY } from './repositories/membership-repository.interface';
import { MembershipRepository } from './repositories/membership.repository';
import { MembershipPlanService } from './services/membership-plan.service';
import { MembershipService } from './services/membership.service';
import { MembershipCronProcessor } from './services/membership-cron.processor';
import { MembershipCronScheduler } from './services/membership-cron.scheduler';

@Module({
  imports: [
    TypeOrmModule.forFeature([MembershipPlan, Membership]),
    BullModule.registerQueue({ name: 'membership-cron' }),
  ],
  controllers: [MembershipPlanController, MembershipController],
  providers: [
    MembershipCronProcessor,
    MembershipCronScheduler,
    { provide: MEMBERSHIP_PLAN_SERVICE, useClass: MembershipPlanService },
    { provide: MEMBERSHIP_PLAN_REPOSITORY, useClass: MembershipPlanRepository },
    { provide: MEMBERSHIP_SERVICE, useClass: MembershipService },
    { provide: MEMBERSHIP_REPOSITORY, useClass: MembershipRepository },
  ],
  exports: [MEMBERSHIP_SERVICE, MEMBERSHIP_PLAN_SERVICE],
})
export class MembershipModule {}
