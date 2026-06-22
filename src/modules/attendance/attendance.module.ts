import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ATTENDANCE_SERVICE } from './contracts/attendance-service.interface';
import { AttendanceController } from './controllers/attendance.controller';
import { Attendance } from './entities/attendance.entity';
import { ATTENDANCE_REPOSITORY } from './repositories/attendance-repository.interface';
import { AttendanceRepository } from './repositories/attendance.repository';
import { AttendanceService } from './services/attendance.service';

@Module({
  imports: [TypeOrmModule.forFeature([Attendance])],
  controllers: [AttendanceController],
  providers: [
    { provide: ATTENDANCE_SERVICE, useClass: AttendanceService },
    { provide: ATTENDANCE_REPOSITORY, useClass: AttendanceRepository },
  ],
  exports: [ATTENDANCE_SERVICE],
})
export class AttendanceModule {}
