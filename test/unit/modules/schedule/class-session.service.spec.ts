import { NotFoundDomainException, BadRequestDomainException } from '../../../../src/shared/exceptions/domain.exception';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { DataSource, EntityManager } from 'typeorm';
import { ClassSession } from '../../../../src/modules/schedule/entities/class-session.entity';
import { GymClass } from '../../../../src/modules/schedule/entities/gym-class.entity';
import { ClassSessionStatus } from '../../../../src/modules/schedule/enums/class-session-status.enum';
import { GymClassStatus } from '../../../../src/modules/schedule/enums/gym-class-status.enum';
import { ClassSessionCancelledEvent } from '../../../../src/modules/schedule/events/class-session-cancelled.event';
import { ClassSessionCreatedEvent } from '../../../../src/modules/schedule/events/class-session-created.event';
import { ClassSessionRepositoryInterface } from '../../../../src/modules/schedule/repositories/class-session-repository.interface';
import { GymClassRepositoryInterface } from '../../../../src/modules/schedule/repositories/gym-class-repository.interface';
import { ClassSessionService } from '../../../../src/modules/schedule/services/class-session.service';

describe('ClassSessionService', () => {
  let service: ClassSessionService;
  let sessionRepository: jest.Mocked<ClassSessionRepositoryInterface>;
  let gymClassRepository: jest.Mocked<GymClassRepositoryInterface>;
  let eventEmitter: jest.Mocked<Pick<EventEmitter2, 'emit'>>;
  let manager: jest.Mocked<Pick<EntityManager, 'save'>>;
  let dataSource: jest.Mocked<Pick<DataSource, 'transaction'>>;

  const CLASS_UUID = '55555555-5555-5555-5555-555555555555';
  const SESSION_UUID = '66666666-6666-6666-6666-666666666666';
  const FUTURE_START = '2099-06-10T18:00:00.000Z';

  const buildClass = (overrides: Partial<GymClass> = {}): GymClass => {
    const gymClass = new GymClass();
    gymClass.id = '1';
    gymClass.uuid = CLASS_UUID;
    gymClass.name = 'Danza Árabe';
    gymClass.instructorNameSnapshot = 'Laura Pérez';
    gymClass.capacity = 20;
    gymClass.durationMinutes = 60;
    gymClass.status = GymClassStatus.Active;
    Object.assign(gymClass, overrides);
    return gymClass;
  };

  const withUuid = (
    session: ClassSession,
    uuid = SESSION_UUID,
  ): ClassSession => {
    session.uuid = uuid;
    return session;
  };

  beforeEach(() => {
    sessionRepository = {
      findByUuid: jest.fn(),
      findPaginated: jest.fn(),
      save: jest.fn(),
      saveMany: jest.fn(),
    };
    gymClassRepository = {
      findByUuid: jest.fn(),
      findByName: jest.fn(),
      findPaginated: jest.fn(),
      save: jest.fn(),
      softRemove: jest.fn(),
      findInstructor: jest.fn(),
      findDiscipline: jest.fn(),
    };
    eventEmitter = { emit: jest.fn() };
    manager = { save: jest.fn() };
    dataSource = {
      transaction: jest
        .fn()
        .mockImplementation(<T>(cb: (em: EntityManager) => Promise<T>) =>
          cb(manager as unknown as EntityManager),
        ),
    } as jest.Mocked<Pick<DataSource, 'transaction'>>;

    service = new ClassSessionService(
      sessionRepository,
      gymClassRepository,
      eventEmitter as unknown as EventEmitter2,
      dataSource as unknown as DataSource,
    );
  });

  describe('create', () => {
    it('snapshots the class, computes endsAt and emits created', async () => {
      gymClassRepository.findByUuid.mockResolvedValue(buildClass());
      sessionRepository.save.mockImplementation(async (s) => withUuid(s));

      const dto = await service.create({
        classUuid: CLASS_UUID,
        startsAt: FUTURE_START,
      });

      expect(dto.classNameSnapshot).toBe('Danza Árabe');
      expect(dto.instructorNameSnapshot).toBe('Laura Pérez');
      expect(dto.capacitySnapshot).toBe(20);
      expect(new Date(dto.endsAt).toISOString()).toBe(
        '2099-06-10T19:00:00.000Z',
      );

      const [eventName, payload] = eventEmitter.emit.mock.calls[0];
      expect(eventName).toBe(ClassSessionCreatedEvent.eventName);
      expect(payload).toBeInstanceOf(ClassSessionCreatedEvent);
    });

    it('rejects a start date in the past', async () => {
      gymClassRepository.findByUuid.mockResolvedValue(buildClass());

      await expect(
        service.create({
          classUuid: CLASS_UUID,
          startsAt: '2000-01-01T10:00:00.000Z',
        }),
      ).rejects.toBeInstanceOf(BadRequestDomainException);
      expect(sessionRepository.save).not.toHaveBeenCalled();
    });

    it('throws NotFoundDomainException when the class does not exist', async () => {
      gymClassRepository.findByUuid.mockResolvedValue(null);

      await expect(
        service.create({ classUuid: CLASS_UUID, startsAt: FUTURE_START }),
      ).rejects.toBeInstanceOf(NotFoundDomainException);
    });

    it('rejects when the class is inactive', async () => {
      gymClassRepository.findByUuid.mockResolvedValue(
        buildClass({ status: GymClassStatus.Inactive }),
      );

      await expect(
        service.create({ classUuid: CLASS_UUID, startsAt: FUTURE_START }),
      ).rejects.toBeInstanceOf(BadRequestDomainException);
    });
  });

  describe('createRecurring', () => {
    it('expands every matching day in the range and emits one event per session', async () => {
      gymClassRepository.findByUuid.mockResolvedValue(buildClass());
      manager.save.mockImplementation(async (_, sessions: ClassSession[]) =>
        sessions.map((s, idx) => withUuid(s, `uuid-${idx}`)),
      );

      const result = await service.createRecurring({
        classUuid: CLASS_UUID,
        time: '18:00',
        daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
        startDate: '2099-06-01',
        endDate: '2099-06-03',
      });

      expect(result).toHaveLength(3);
      expect(manager.save).toHaveBeenCalledWith(
        ClassSession,
        expect.any(Array),
      );
      expect(eventEmitter.emit).toHaveBeenCalledTimes(3);
    });

    it('rejects when no future session matches the recurrence', async () => {
      gymClassRepository.findByUuid.mockResolvedValue(buildClass());

      await expect(
        service.createRecurring({
          classUuid: CLASS_UUID,
          time: '18:00',
          daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
          startDate: '2000-06-01',
          endDate: '2000-06-03',
        }),
      ).rejects.toBeInstanceOf(BadRequestDomainException);
      expect(dataSource.transaction).not.toHaveBeenCalled();
    });
  });

  describe('cancel', () => {
    const buildSession = (
      overrides: Partial<ClassSession> = {},
    ): ClassSession => {
      const session = new ClassSession();
      session.id = '1';
      session.uuid = SESSION_UUID;
      session.classUuid = CLASS_UUID;
      session.classNameSnapshot = 'Danza Árabe';
      session.instructorNameSnapshot = 'Laura Pérez';
      session.capacitySnapshot = 20;
      session.startsAt = new Date(FUTURE_START);
      session.endsAt = new Date('2099-06-10T19:00:00.000Z');
      session.status = ClassSessionStatus.Scheduled;
      Object.assign(session, overrides);
      return session;
    };

    it('cancels a scheduled session and emits cancelled', async () => {
      sessionRepository.findByUuid.mockResolvedValue(buildSession());
      sessionRepository.save.mockImplementation(async (s) => s);

      const dto = await service.cancel(SESSION_UUID);

      expect(dto.status).toBe(ClassSessionStatus.Cancelled);
      expect(eventEmitter.emit).toHaveBeenCalledWith(
        ClassSessionCancelledEvent.eventName,
        expect.any(ClassSessionCancelledEvent),
      );
    });

    it('rejects cancelling an already cancelled session', async () => {
      sessionRepository.findByUuid.mockResolvedValue(
        buildSession({ status: ClassSessionStatus.Cancelled }),
      );

      await expect(service.cancel(SESSION_UUID)).rejects.toBeInstanceOf(
        BadRequestDomainException,
      );
    });
  });
});
