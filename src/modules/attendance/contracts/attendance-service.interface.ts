import { AttendanceQueryDto } from '../dto/attendance-query.dto';
import { AttendanceResponseDto } from '../dto/attendance-response.dto';
import { CheckInDto } from '../dto/check-in.dto';
import { PaginatedResponseDto } from '../../../shared/dto/paginated-response.dto';

export const ATTENDANCE_SERVICE = 'ATTENDANCE_SERVICE';

export interface AttendanceServiceInterface {
  checkIn(dto: CheckInDto): Promise<AttendanceResponseDto>;
  checkOut(uuid: string): Promise<AttendanceResponseDto>;
  findByUuid(uuid: string): Promise<AttendanceResponseDto>;
  findAll(
    query: AttendanceQueryDto,
  ): Promise<PaginatedResponseDto<AttendanceResponseDto>>;
}
