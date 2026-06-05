import { BookingQueryDto } from '../dto/booking-query.dto';
import { BookingResponseDto } from '../dto/booking-response.dto';
import { CreateBookingDto } from '../dto/create-booking.dto';
import { PaginatedResponseDto } from '../../../shared/dto/paginated-response.dto';

export const BOOKING_SERVICE = 'BOOKING_SERVICE';

export interface BookingServiceInterface {
  create(dto: CreateBookingDto): Promise<BookingResponseDto>;
  findByUuid(uuid: string): Promise<BookingResponseDto>;
  findAll(
    query: BookingQueryDto,
  ): Promise<PaginatedResponseDto<BookingResponseDto>>;
  cancel(uuid: string): Promise<BookingResponseDto>;
  cancelForSession(sessionUuid: string): Promise<void>;
}
