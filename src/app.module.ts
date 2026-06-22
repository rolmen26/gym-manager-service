import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { ConfigModule } from '@nestjs/config';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { APP_GUARD } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';
import { buildDataSourceOptions } from './config/typeorm.config';
import { AttendanceModule } from './modules/attendance/attendance.module';
import { AuthModule } from './modules/auth/auth.module';
import { BookingModule } from './modules/booking/booking.module';
import { FileUploadModule } from './modules/file-upload/file-upload.module';
import { JwtAuthGuard } from './modules/auth/guards/jwt-auth.guard';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { DisciplineModule } from './modules/discipline/discipline.module';
import { InstructorModule } from './modules/instructor/instructor.module';
import { MemberModule } from './modules/member/member.module';
import { MembershipModule } from './modules/membership/membership.module';
import { RankModule } from './modules/rank/rank.module';
import { BillingModule } from './modules/billing/billing.module';
import { ContractModule } from './modules/contract/contract.module';
import { ScheduleModule } from './modules/schedule/schedule.module';
import { RolesGuard } from './shared/guards/roles.guard';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { CacheModule } from '@nestjs/cache-manager';
import { buildBullOptions } from './config/bull.config';

@Module({
  imports: [
    BullModule.forRootAsync({
      useFactory: buildBullOptions,
    }),
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRoot(buildDataSourceOptions()),
    EventEmitterModule.forRoot(),
    CacheModule.register({ isGlobal: true, ttl: 60000 }),
    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 10,
      },
    ]),
    AuthModule,
    FileUploadModule,
    MemberModule,
    MembershipModule,
    AttendanceModule,
    DisciplineModule,
    InstructorModule,
    ScheduleModule,
    BookingModule,
    RankModule,
    BillingModule,
    ContractModule,
    DashboardModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: APP_GUARD, useClass: ThrottlerGuard },
  ],
})
export class AppModule {}
