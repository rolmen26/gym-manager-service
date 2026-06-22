import { NotFoundDomainException, BadRequestDomainException } from '../../../../src/shared/exceptions/domain.exception';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { DataSource, EntityManager } from 'typeorm';
import { Booking } from '../../../../src/modules/booking/entities/booking.entity';
import { BookingStatus } from '../../../../src/modules/booking/enums/booking-status.enum';
import { BookingCancelledEvent } from '../../../../src/modules/booking/events/booking-cancelled.event';
import { BookingCreatedEvent } from '../../../../src/modules/booking/events/booking-created.event';
import {
  BookingRepositoryInterface,
  SessionSnapshot,
} from '../../../../src/modules/booking/repositories/booking-repository.interface';
import { BookingService } from '../../../../src/modules/booking/services/booking.service';

describe('BookingService', () => {
  let service: BookingService;
  let repository: jest.Mocked<BookingRepositoryInterface>;
  let eventEmitter: jest.Mocked<Pick<EventEmitter2, 'emit'>>;
  let manager: jest.Mocked<
    Pick<EntityManager, 'query' | 'findOneBy' | 'count' | 'save' | 'findBy'>
  >;
  let dataSource: jest.Mocked<Pick<DataSource, 'transaction'>>;

  const MEMBER_UUID = '22222222-2222-2222-2222-222222222222';
  const SESSION_UUID = '66666666-6666-6666-6666-666666666666';
  const BOOKING_UUID = '77777777-7777-7777-7777-777777777777';

  const futureSession = (
    overrides: Partial<SessionSnapshot> = {},
  ): SessionSnapshot => ({
    status: 'scheduled',
    startsAt: new Date('2099-06-10T18:00:00.000Z'),
    capacitySnapshot: 20,
    ...overrides,
  });

  const buildBooking = (overrides: Partial<Booking> = {}): Booking => {
    const booking = new Booking();
    booking.id = '1';
    booking.uuid = BOOKING_UUID;
    booking.memberUuid = MEMBER_UUID;
    booking.sessionUuid = SESSION_UUID;
    booking.bookedAt = new Date('2026-06-01T00:00:00Z');
    booking.status = BookingStatus.Booked;
    booking.createdAt = new Date('2026-06-01T00:00:00Z');
    booking.updatedAt = new Date('2026-06-01T00:00:00Z');
    Object.assign(booking, overrides);
    return booking;
  };

  const validDto = { memberUuid: MEMBER_UUID, sessionUuid: SESSION_UUID };

  beforeEach(() => {
    repository = {
      findByUuid: jest.fn(),
      findPaginated: jest.fn(),
      save: jest.fn(),
      saveMany: jest.fn(),
      findActiveByMemberAndSession: jest.fn(),
      findActiveBySession: jest.fn(),
      countActiveBySession: jest.fn(),
      memberExists: jest.fn(),
      hasActiveMembership: jest.fn(),
      findSession: jest.fn(),
    };
    eventEmitter = { emit: jest.fn() };
    manager = {
      query: jest.fn().mockResolvedValue(undefined),
      findOneBy: jest.fn(),
      count: jest.fn(),
      save: jest.fn(),
      findBy: jest.fn(),
    };
    dataSource = {
      transaction: jest
        .fn()
        .mockImplementation(<T>(cb: (em: EntityManager) => Promise<T>) =>
          cb(manager as unknown as EntityManager),
        ),
    } as jest.Mocked<Pick<DataSource, 'transaction'>>;

    service = new BookingService(
      repository,
      eventEmitter as unknown as EventEmitter2,
      dataSource as unknown as DataSource,
    );
  });

  const happyPath = (): void => {
    repository.memberExists.mockResolvedValue(true);
    repository.hasActiveMembership.mockResolvedValue(true);
    repository.findSession.mockResolvedValue(futureSession());
    manager.findOneBy.mockResolvedValue(null);
    manager.count.mockResolvedValue(0);
    manager.save.mockImplementation(async (_entity, b: Booking) => {
      b.uuid = BOOKING_UUID;
      return b;
    });
  };

  describe('create', () => {
    it('books a seat and emits booking.created', async () => {
      happyPath();

      const dto = await service.create(validDto);

      expect(dto.id).toBe(BOOKING_UUID);
      expect(dto.status).toBe(BookingStatus.Booked);
      expect(eventEmitter.emit).toHaveBeenCalledWith(
        BookingCreatedEvent.eventName,
        expect.any(BookingCreatedEvent),
      );
    });

    it('throws NotFoundDomainException when the member does not exist', async () => {
      repository.memberExists.mockResolvedValue(false);

      await expect(service.create(validDto)).rejects.toBeInstanceOf(
        NotFoundDomainException,
      );
      expect(dataSource.transaction).not.toHaveBeenCalled();
    });

    it('rejects when the member has no active membership', async () => {
      repository.memberExists.mockResolvedValue(true);
      repository.hasActiveMembership.mockResolvedValue(false);

      await expect(service.create(validDto)).rejects.toBeInstanceOf(
        BadRequestDomainException,
      );
    });

    it('throws NotFoundDomainException when the session does not exist', async () => {
      repository.memberExists.mockResolvedValue(true);
      repository.hasActiveMembership.mockResolvedValue(true);
      repository.findSession.mockResolvedValue(null);

      await expect(service.create(validDto)).rejects.toBeInstanceOf(
        NotFoundDomainException,
      );
    });

    it('rejects when the session is not scheduled', async () => {
      repository.memberExists.mockResolvedValue(true);
      repository.hasActiveMembership.mockResolvedValue(true);
      repository.findSession.mockResolvedValue(
        futureSession({ status: 'cancelled' }),
      );

      await expect(service.create(validDto)).rejects.toBeInstanceOf(
        BadRequestDomainException,
      );
    });

    it('rejects booking a session that already started', async () => {
      repository.memberExists.mockResolvedValue(true);
      repository.hasActiveMembership.mockResolvedValue(true);
      repository.findSession.mockResolvedValue(
        futureSession({ startsAt: new Date('2000-01-01T10:00:00.000Z') }),
      );

      await expect(service.create(validDto)).rejects.toBeInstanceOf(
        BadRequestDomainException,
      );
    });

    it('rejects a duplicated active booking', async () => {
      repository.memberExists.mockResolvedValue(true);
      repository.hasActiveMembership.mockResolvedValue(true);
      repository.findSession.mockResolvedValue(futureSession());
      manager.findOneBy.mockResolvedValue(buildBooking());

      await expect(service.create(validDto)).rejects.toBeInstanceOf(
        BadRequestDomainException,
      );
    });

    it('rejects when the session is at full capacity', async () => {
      repository.memberExists.mockResolvedValue(true);
      repository.hasActiveMembership.mockResolvedValue(true);
      repository.findSession.mockResolvedValue(
        futureSession({ capacitySnapshot: 2 }),
      );
      manager.findOneBy.mockResolvedValue(null);
      manager.count.mockResolvedValue(2);

      await expect(service.create(validDto)).rejects.toBeInstanceOf(
        BadRequestDomainException,
      );
    });
  });

  describe('cancel', () => {
    it('cancels an active booking and emits cancelled', async () => {
      repository.findByUuid.mockResolvedValue(buildBooking());
      repository.save.mockImplementation(async (b) => b);

      const dto = await service.cancel(BOOKING_UUID);

      expect(dto.status).toBe(BookingStatus.Cancelled);
      expect(eventEmitter.emit).toHaveBeenCalledWith(
        BookingCancelledEvent.eventName,
        expect.any(BookingCancelledEvent),
      );
    });

    it('rejects cancelling an already cancelled booking', async () => {
      repository.findByUuid.mockResolvedValue(
        buildBooking({ status: BookingStatus.Cancelled }),
      );

      await expect(service.cancel(BOOKING_UUID)).rejects.toBeInstanceOf(
        BadRequestDomainException,
      );
    });
  });

  describe('cancelForSession', () => {
    it('cancels every active booking of the session and emits one event each', async () => {
      const bookings = [
        buildBooking({ uuid: 'b1' }),
        buildBooking({ uuid: 'b2' }),
      ];
      manager.findBy.mockResolvedValue(bookings);
      manager.save.mockImplementation(async (_, b) => b);

      await service.cancelForSession(SESSION_UUID);

      expect(bookings.every((b) => b.status === BookingStatus.Cancelled)).toBe(
        true,
      );
      expect(eventEmitter.emit).toHaveBeenCalledTimes(2);
    });

    it('does nothing when there are no active bookings', async () => {
      manager.findBy.mockResolvedValue([]);

      await service.cancelForSession(SESSION_UUID);

      expect(manager.save).not.toHaveBeenCalled();
      expect(eventEmitter.emit).not.toHaveBeenCalled();
    });
  });
});
