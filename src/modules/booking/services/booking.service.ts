import { Inject, Injectable } from '@nestjs/common';
import {
  NotFoundDomainException,
  BadRequestDomainException,
} from '../../../shared/exceptions/domain.exception';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { BookingServiceInterface } from '../contracts/booking-service.interface';
import { BookingQueryDto } from '../dto/booking-query.dto';
import { BookingResponseDto } from '../dto/booking-response.dto';
import { CreateBookingDto } from '../dto/create-booking.dto';
import { Booking } from '../entities/booking.entity';
import { BookingStatus } from '../enums/booking-status.enum';
import { BookingCancelledEvent } from '../events/booking-cancelled.event';
import { BookingCreatedEvent } from '../events/booking-created.event';
import {
  BOOKING_REPOSITORY,
  type BookingRepositoryInterface,
} from '../repositories/booking-repository.interface';
import { PaginatedResponseDto } from '../../../shared/dto/paginated-response.dto';

const SCHEDULED_SESSION_STATUS = 'scheduled';

@Injectable()
export class BookingService implements BookingServiceInterface {
  constructor(
    @Inject(BOOKING_REPOSITORY)
    private readonly bookingRepository: BookingRepositoryInterface,
    private readonly eventEmitter: EventEmitter2,
    @InjectDataSource() private readonly dataSource: DataSource,
  ) {}

  async create(dto: CreateBookingDto): Promise<BookingResponseDto> {
    const memberFound = await this.bookingRepository.memberExists(
      dto.memberUuid,
    );
    if (!memberFound) {
      throw new NotFoundDomainException(
        `Member with uuid ${dto.memberUuid} not found`,
      );
    }

    const hasActive = await this.bookingRepository.hasActiveMembership(
      dto.memberUuid,
    );
    if (!hasActive) {
      throw new BadRequestDomainException(
        'Member does not have an active membership',
      );
    }

    const session = await this.bookingRepository.findSession(dto.sessionUuid);
    if (!session) {
      throw new NotFoundDomainException(
        `Class session with uuid ${dto.sessionUuid} not found`,
      );
    }
    if (session.status !== SCHEDULED_SESSION_STATUS) {
      throw new BadRequestDomainException(
        'Class session is not available for booking',
      );
    }
    if (session.startsAt.getTime() <= Date.now()) {
      throw new BadRequestDomainException(
        'Cannot book a session that already started',
      );
    }

    const saved = await this.dataSource.transaction(async (manager) => {
      await manager.query(
        `SELECT 1 FROM class_sessions WHERE uuid = $1 FOR UPDATE`,
        [dto.sessionUuid],
      );

      const duplicate = await manager.findOneBy(Booking, {
        memberUuid: dto.memberUuid,
        sessionUuid: dto.sessionUuid,
        status: BookingStatus.Booked,
      });
      if (duplicate) {
        throw new BadRequestDomainException(
          'Member already has an active booking for this session',
        );
      }

      const activeCount = await manager.count(Booking, {
        where: { sessionUuid: dto.sessionUuid, status: BookingStatus.Booked },
      });
      if (activeCount >= session.capacitySnapshot) {
        throw new BadRequestDomainException(
          'Class session is at full capacity',
        );
      }

      const booking = new Booking();
      booking.memberUuid = dto.memberUuid;
      booking.sessionUuid = dto.sessionUuid;
      booking.bookedAt = new Date();
      booking.status = BookingStatus.Booked;

      return manager.save(Booking, booking);
    });

    this.eventEmitter.emit(
      BookingCreatedEvent.eventName,
      new BookingCreatedEvent(saved.uuid, saved.memberUuid, saved.sessionUuid),
    );

    return BookingResponseDto.fromEntity(saved);
  }

  async findByUuid(uuid: string): Promise<BookingResponseDto> {
    const booking = await this.getOrFail(uuid);
    return BookingResponseDto.fromEntity(booking);
  }

  async findAll(
    query: BookingQueryDto,
  ): Promise<PaginatedResponseDto<BookingResponseDto>> {
    const [bookings, total] = await this.bookingRepository.findPaginated(
      query.page,
      query.limit,
      query.memberUuid,
      query.sessionUuid,
    );
    const data = bookings.map((b) => BookingResponseDto.fromEntity(b));
    return PaginatedResponseDto.from(data, total, query.page, query.limit);
  }

  async cancel(uuid: string): Promise<BookingResponseDto> {
    const booking = await this.getOrFail(uuid);
    if (booking.status !== BookingStatus.Booked) {
      throw new BadRequestDomainException(
        'Only active bookings can be cancelled',
      );
    }

    booking.status = BookingStatus.Cancelled;
    const saved = await this.bookingRepository.save(booking);

    this.eventEmitter.emit(
      BookingCancelledEvent.eventName,
      new BookingCancelledEvent(
        saved.uuid,
        saved.memberUuid,
        saved.sessionUuid,
      ),
    );

    return BookingResponseDto.fromEntity(saved);
  }

  async cancelForSession(sessionUuid: string): Promise<void> {
    const cancelled = await this.dataSource.transaction(async (manager) => {
      const bookings = await manager.findBy(Booking, {
        sessionUuid,
        status: BookingStatus.Booked,
      });
      if (bookings.length === 0) return [];

      bookings.forEach((b) => {
        b.status = BookingStatus.Cancelled;
      });
      return manager.save(Booking, bookings);
    });

    for (const booking of cancelled) {
      this.eventEmitter.emit(
        BookingCancelledEvent.eventName,
        new BookingCancelledEvent(
          booking.uuid,
          booking.memberUuid,
          booking.sessionUuid,
        ),
      );
    }
  }

  private async getOrFail(uuid: string): Promise<Booking> {
    const booking = await this.bookingRepository.findByUuid(uuid);
    if (!booking) {
      throw new NotFoundDomainException(`Booking with uuid ${uuid} not found`);
    }
    return booking;
  }
}
