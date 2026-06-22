import { Inject, Injectable } from '@nestjs/common';
import {
  NotFoundDomainException,
  BadRequestDomainException,
} from '../../../shared/exceptions/domain.exception';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { AttendanceServiceInterface } from '../contracts/attendance-service.interface';
import { AttendanceQueryDto } from '../dto/attendance-query.dto';
import { AttendanceResponseDto } from '../dto/attendance-response.dto';
import { CheckInDto } from '../dto/check-in.dto';
import { Attendance } from '../entities/attendance.entity';
import { AttendanceStatus } from '../enums/attendance-status.enum';
import { AttendanceCheckedInEvent } from '../events/attendance-checked-in.event';
import { AttendanceCheckedOutEvent } from '../events/attendance-checked-out.event';
import {
  ATTENDANCE_REPOSITORY,
  type AttendanceRepositoryInterface,
} from '../repositories/attendance-repository.interface';
import { PaginatedResponseDto } from '../../../shared/dto/paginated-response.dto';

@Injectable()
export class AttendanceService implements AttendanceServiceInterface {
  constructor(
    @Inject(ATTENDANCE_REPOSITORY)
    private readonly attendanceRepository: AttendanceRepositoryInterface,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async checkIn(dto: CheckInDto): Promise<AttendanceResponseDto> {
    const memberFound = await this.attendanceRepository.memberExists(
      dto.memberUuid,
    );
    if (!memberFound) {
      throw new NotFoundDomainException(
        `Member with uuid ${dto.memberUuid} not found`,
      );
    }

    const hasActive = await this.attendanceRepository.hasActiveMembership(
      dto.memberUuid,
    );
    if (!hasActive) {
      throw new BadRequestDomainException(
        'Member does not have an active membership',
      );
    }

    const openCheckIn = await this.attendanceRepository.findOpenByMember(
      dto.memberUuid,
    );
    if (openCheckIn) {
      throw new BadRequestDomainException(
        'Member already has an open check-in',
      );
    }

    const attendance = new Attendance();
    attendance.memberUuid = dto.memberUuid;
    attendance.checkInAt = new Date();
    attendance.checkOutAt = null;
    attendance.durationMinutes = null;
    attendance.status = AttendanceStatus.CheckedIn;

    const saved = await this.attendanceRepository.save(attendance);

    this.eventEmitter.emit(
      AttendanceCheckedInEvent.eventName,
      new AttendanceCheckedInEvent(
        saved.uuid,
        saved.memberUuid,
        saved.checkInAt,
      ),
    );

    return AttendanceResponseDto.fromEntity(saved);
  }

  async checkOut(uuid: string): Promise<AttendanceResponseDto> {
    const attendance = await this.getOrFail(uuid);
    if (attendance.status !== AttendanceStatus.CheckedIn) {
      throw new BadRequestDomainException(
        'Only open check-ins can be checked out',
      );
    }

    const checkOutAt = new Date();
    attendance.checkOutAt = checkOutAt;
    attendance.durationMinutes = Math.max(
      0,
      Math.floor(
        (checkOutAt.getTime() - attendance.checkInAt.getTime()) / 60000,
      ),
    );
    attendance.status = AttendanceStatus.CheckedOut;

    const saved = await this.attendanceRepository.save(attendance);

    this.eventEmitter.emit(
      AttendanceCheckedOutEvent.eventName,
      new AttendanceCheckedOutEvent(
        saved.uuid,
        saved.memberUuid,
        saved.checkOutAt!,
        saved.durationMinutes!,
      ),
    );

    return AttendanceResponseDto.fromEntity(saved);
  }

  async findByUuid(uuid: string): Promise<AttendanceResponseDto> {
    const attendance = await this.getOrFail(uuid);
    return AttendanceResponseDto.fromEntity(attendance);
  }

  async findAll(
    query: AttendanceQueryDto,
  ): Promise<PaginatedResponseDto<AttendanceResponseDto>> {
    const [attendances, total] = await this.attendanceRepository.findPaginated(
      query.page,
      query.limit,
      query.memberUuid,
    );
    const data = attendances.map((a) => AttendanceResponseDto.fromEntity(a));
    return PaginatedResponseDto.from(data, total, query.page, query.limit);
  }

  private async getOrFail(uuid: string): Promise<Attendance> {
    const attendance = await this.attendanceRepository.findByUuid(uuid);
    if (!attendance) {
      throw new NotFoundDomainException(
        `Attendance with uuid ${uuid} not found`,
      );
    }
    return attendance;
  }
}
