import { ApiProperty } from '@nestjs/swagger';
import { Booking } from '../entities/booking.entity';
import { BookingStatus } from '../enums/booking-status.enum';

export class BookingResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ format: 'uuid' })
  memberUuid: string;

  @ApiProperty({ format: 'uuid' })
  sessionUuid: string;

  @ApiProperty()
  bookedAt: Date;

  @ApiProperty({ enum: BookingStatus })
  status: BookingStatus;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;

  static fromEntity(booking: Booking): BookingResponseDto {
    const dto = new BookingResponseDto();
    dto.id = booking.uuid;
    dto.memberUuid = booking.memberUuid;
    dto.sessionUuid = booking.sessionUuid;
    dto.bookedAt = booking.bookedAt;
    dto.status = booking.status;
    dto.createdAt = booking.createdAt;
    dto.updatedAt = booking.updatedAt;
    return dto;
  }
}
