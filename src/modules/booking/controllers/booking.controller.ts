import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  BOOKING_SERVICE,
  type BookingServiceInterface,
} from '../contracts/booking-service.interface';
import { BookingQueryDto } from '../dto/booking-query.dto';
import { BookingResponseDto } from '../dto/booking-response.dto';
import { CreateBookingDto } from '../dto/create-booking.dto';
import { Roles } from '../../../shared/decorators/roles.decorator';
import { PaginatedResponseDto } from '../../../shared/dto/paginated-response.dto';
import { UserRole } from '../../../shared/enums/user-role.enum';

@ApiTags('bookings')
@ApiBearerAuth()
@Roles(UserRole.Admin, UserRole.Staff)
@Controller('bookings')
export class BookingController {
  constructor(
    @Inject(BOOKING_SERVICE)
    private readonly bookingService: BookingServiceInterface,
  ) {}

  @Get()
  @ApiOperation({
    summary:
      'Lista reservas paginadas (filtrable por memberUuid y sessionUuid)',
  })
  findAll(
    @Query() query: BookingQueryDto,
  ): Promise<PaginatedResponseDto<BookingResponseDto>> {
    return this.bookingService.findAll(query);
  }

  @Post()
  @ApiOperation({ summary: 'Reserva un cupo de una sesión para un miembro' })
  create(@Body() dto: CreateBookingDto): Promise<BookingResponseDto> {
    return this.bookingService.create(dto);
  }

  @Get(':uuid')
  @ApiOperation({ summary: 'Obtiene una reserva por su uuid' })
  findOne(
    @Param('uuid', ParseUUIDPipe) uuid: string,
  ): Promise<BookingResponseDto> {
    return this.bookingService.findByUuid(uuid);
  }

  @Patch(':uuid/cancel')
  @ApiOperation({ summary: 'Cancela una reserva activa' })
  cancel(
    @Param('uuid', ParseUUIDPipe) uuid: string,
  ): Promise<BookingResponseDto> {
    return this.bookingService.cancel(uuid);
  }
}
