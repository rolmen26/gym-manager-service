import { NotFoundDomainException, BadRequestDomainException } from '../../../../src/shared/exceptions/domain.exception';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Attendance } from '../../../../src/modules/attendance/entities/attendance.entity';
import { AttendanceStatus } from '../../../../src/modules/attendance/enums/attendance-status.enum';
import { AttendanceCheckedInEvent } from '../../../../src/modules/attendance/events/attendance-checked-in.event';
import { AttendanceCheckedOutEvent } from '../../../../src/modules/attendance/events/attendance-checked-out.event';
import { AttendanceRepositoryInterface } from '../../../../src/modules/attendance/repositories/attendance-repository.interface';
import { AttendanceService } from '../../../../src/modules/attendance/services/attendance.service';

describe('AttendanceService', () => {
  let service: AttendanceService;
  let attendanceRepository: jest.Mocked<AttendanceRepositoryInterface>;
  let eventEmitter: jest.Mocked<Pick<EventEmitter2, 'emit'>>;

  const MEMBER_UUID = '22222222-2222-2222-2222-222222222222';
  const ATTENDANCE_UUID = '44444444-4444-4444-4444-444444444444';

  const buildAttendance = (overrides: Partial<Attendance> = {}): Attendance => {
    const a = new Attendance();
    a.id = '1';
    a.uuid = ATTENDANCE_UUID;
    a.memberUuid = MEMBER_UUID;
    a.checkInAt = new Date('2026-05-29T10:00:00Z');
    a.checkOutAt = null;
    a.durationMinutes = null;
    a.status = AttendanceStatus.CheckedIn;
    a.createdAt = new Date('2026-05-29T10:00:00Z');
    a.updatedAt = new Date('2026-05-29T10:00:00Z');
    Object.assign(a, overrides);
    return a;
  };

  beforeEach(() => {
    attendanceRepository = {
      findByUuid: jest.fn(),
      findOpenByMember: jest.fn(),
      findPaginated: jest.fn(),
      save: jest.fn(),
      memberExists: jest.fn(),
      hasActiveMembership: jest.fn(),
    };
    eventEmitter = { emit: jest.fn() };

    service = new AttendanceService(
      attendanceRepository,
      eventEmitter as unknown as EventEmitter2,
    );
  });

  describe('checkIn', () => {
    it('creates an attendance, emits checked-in and returns the DTO', async () => {
      attendanceRepository.memberExists.mockResolvedValue(true);
      attendanceRepository.hasActiveMembership.mockResolvedValue(true);
      attendanceRepository.findOpenByMember.mockResolvedValue(null);
      attendanceRepository.save.mockImplementation(async (a) =>
        buildAttendance({
          memberUuid: a.memberUuid,
          checkInAt: a.checkInAt,
          status: a.status,
        }),
      );

      const dto = await service.checkIn({ memberUuid: MEMBER_UUID });

      expect(dto.id).toBe(ATTENDANCE_UUID);
      expect(dto.memberUuid).toBe(MEMBER_UUID);
      expect(dto.status).toBe(AttendanceStatus.CheckedIn);
      expect(dto.checkOutAt).toBeNull();

      const [eventName, payload] = eventEmitter.emit.mock.calls[0];
      expect(eventName).toBe(AttendanceCheckedInEvent.eventName);
      expect(payload).toBeInstanceOf(AttendanceCheckedInEvent);
      expect((payload as AttendanceCheckedInEvent).memberUuid).toBe(
        MEMBER_UUID,
      );
    });

    it('throws NotFoundDomainException when the member does not exist', async () => {
      attendanceRepository.memberExists.mockResolvedValue(false);

      await expect(
        service.checkIn({ memberUuid: MEMBER_UUID }),
      ).rejects.toBeInstanceOf(NotFoundDomainException);
      expect(attendanceRepository.save).not.toHaveBeenCalled();
    });

    it('rejects when the member has no active membership', async () => {
      attendanceRepository.memberExists.mockResolvedValue(true);
      attendanceRepository.hasActiveMembership.mockResolvedValue(false);

      await expect(
        service.checkIn({ memberUuid: MEMBER_UUID }),
      ).rejects.toBeInstanceOf(BadRequestDomainException);
      expect(attendanceRepository.save).not.toHaveBeenCalled();
    });

    it('rejects when the member already has an open check-in', async () => {
      attendanceRepository.memberExists.mockResolvedValue(true);
      attendanceRepository.hasActiveMembership.mockResolvedValue(true);
      attendanceRepository.findOpenByMember.mockResolvedValue(
        buildAttendance(),
      );

      await expect(
        service.checkIn({ memberUuid: MEMBER_UUID }),
      ).rejects.toBeInstanceOf(BadRequestDomainException);
      expect(attendanceRepository.save).not.toHaveBeenCalled();
    });
  });

  describe('checkOut', () => {
    it('sets checkOutAt, computes durationMinutes and emits checked-out', async () => {
      jest.useFakeTimers().setSystemTime(new Date('2026-05-29T11:30:00Z'));
      try {
        const existing = buildAttendance({
          checkInAt: new Date('2026-05-29T10:00:00Z'),
        });
        attendanceRepository.findByUuid.mockResolvedValue(existing);
        attendanceRepository.save.mockImplementation(async (a) => a);

        const dto = await service.checkOut(existing.uuid);

        expect(dto.status).toBe(AttendanceStatus.CheckedOut);
        expect(dto.durationMinutes).toBe(90);
        expect(dto.checkOutAt).toEqual(new Date('2026-05-29T11:30:00Z'));

        expect(eventEmitter.emit).toHaveBeenCalledWith(
          AttendanceCheckedOutEvent.eventName,
          expect.any(AttendanceCheckedOutEvent),
        );
      } finally {
        jest.useRealTimers();
      }
    });

    it('rejects when the attendance is already checked out', async () => {
      const existing = buildAttendance({
        status: AttendanceStatus.CheckedOut,
        checkOutAt: new Date(),
        durationMinutes: 60,
      });
      attendanceRepository.findByUuid.mockResolvedValue(existing);

      await expect(service.checkOut(existing.uuid)).rejects.toBeInstanceOf(
        BadRequestDomainException,
      );
    });

    it('throws NotFoundDomainException when the attendance does not exist', async () => {
      attendanceRepository.findByUuid.mockResolvedValue(null);

      await expect(service.checkOut('missing')).rejects.toBeInstanceOf(
        NotFoundDomainException,
      );
    });
  });

  describe('findAll', () => {
    it('forwards memberUuid filter and returns paginated meta', async () => {
      attendanceRepository.findPaginated.mockResolvedValue([
        [buildAttendance()],
        7,
      ]);

      const response = await service.findAll({
        page: 1,
        limit: 5,
        memberUuid: MEMBER_UUID,
      });

      expect(response.data).toHaveLength(1);
      expect(response.meta).toEqual({
        total: 7,
        page: 1,
        limit: 5,
        pageCount: 2,
      });
      expect(attendanceRepository.findPaginated).toHaveBeenCalledWith(
        1,
        5,
        MEMBER_UUID,
      );
    });
  });

  describe('findByUuid', () => {
    it('throws NotFoundDomainException when missing', async () => {
      attendanceRepository.findByUuid.mockResolvedValue(null);
      await expect(service.findByUuid('missing')).rejects.toBeInstanceOf(
        NotFoundDomainException,
      );
    });
  });
});
