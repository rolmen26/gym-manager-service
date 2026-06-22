import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { APP_GUARD } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';
import { buildDataSourceOptions } from './config/typeorm.config';
import { AttendanceModule } from './modules/attendance/attendance.module';
import { AuthModule } from './modules/auth/auth.module';
import { BookingModule } from './modules/booking/booking.module';
import { JwtAuthGuard } from './modules/auth/guards/jwt-auth.guard';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { DisciplineModule } from './modules/discipline/discipline.module';
import { InstructorModule } from './modules/instructor/instructor.module';
import { MemberModule } from './modules/member/member.module';
import { MembershipModule } from './modules/membership/membership.module';
import { ScheduleModule } from './modules/schedule/schedule.module';
import { RolesGuard } from './shared/guards/roles.guard';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRoot(buildDataSourceOptions()),
    EventEmitterModule.forRoot(),
    AuthModule,
    MemberModule,
    MembershipModule,
    AttendanceModule,
    DisciplineModule,
    InstructorModule,
    ScheduleModule,
    BookingModule,
    DashboardModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule {}
