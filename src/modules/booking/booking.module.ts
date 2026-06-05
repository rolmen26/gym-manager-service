import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BOOKING_SERVICE } from './contracts/booking-service.interface';
import { BookingController } from './controllers/booking.controller';
import { Booking } from './entities/booking.entity';
import { ClassSessionCancelledListener } from './listeners/class-session-cancelled.listener';
import { BOOKING_REPOSITORY } from './repositories/booking-repository.interface';
import { BookingRepository } from './repositories/booking.repository';
import { BookingService } from './services/booking.service';

@Module({
  imports: [TypeOrmModule.forFeature([Booking])],
  controllers: [BookingController],
  providers: [
    { provide: BOOKING_SERVICE, useClass: BookingService },
    { provide: BOOKING_REPOSITORY, useClass: BookingRepository },
    ClassSessionCancelledListener,
  ],
  exports: [BOOKING_SERVICE],
})
export class BookingModule {}
