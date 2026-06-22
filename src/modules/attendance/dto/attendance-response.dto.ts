import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Attendance } from '../entities/attendance.entity';
import { AttendanceStatus } from '../enums/attendance-status.enum';

export class AttendanceResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ format: 'uuid' })
  memberUuid: string;

  @ApiProperty()
  checkInAt: Date;

  @ApiPropertyOptional()
  checkOutAt: Date | null;

  @ApiPropertyOptional()
  durationMinutes: number | null;

  @ApiProperty({ enum: AttendanceStatus })
  status: AttendanceStatus;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;

  static fromEntity(attendance: Attendance): AttendanceResponseDto {
    const dto = new AttendanceResponseDto();
    dto.id = attendance.uuid;
    dto.memberUuid = attendance.memberUuid;
    dto.checkInAt = attendance.checkInAt;
    dto.checkOutAt = attendance.checkOutAt;
    dto.durationMinutes = attendance.durationMinutes;
    dto.status = attendance.status;
    dto.createdAt = attendance.createdAt;
    dto.updatedAt = attendance.updatedAt;
    return dto;
  }
}
