import { NotFoundDomainException, BadRequestDomainException } from '../../../../src/shared/exceptions/domain.exception';
import { Instructor } from '../../../../src/modules/instructor/entities/instructor.entity';
import { InstructorStatus } from '../../../../src/modules/instructor/enums/instructor-status.enum';
import { InstructorRepositoryInterface } from '../../../../src/modules/instructor/repositories/instructor-repository.interface';
import { InstructorService } from '../../../../src/modules/instructor/services/instructor.service';

describe('InstructorService', () => {
  let service: InstructorService;
  let repository: jest.Mocked<InstructorRepositoryInterface>;
  let fileUploadService: { getPublicUrl: jest.Mock; remove: jest.Mock };

  const INSTRUCTOR_UUID = '44444444-4444-4444-4444-444444444444';
  const DANZA = '11111111-1111-1111-1111-111111111111';
  const KUNGFU = '22222222-2222-2222-2222-222222222222';

  const buildInstructor = (overrides: Partial<Instructor> = {}): Instructor => {
    const instructor = new Instructor();
    instructor.id = '1';
    instructor.uuid = INSTRUCTOR_UUID;
    instructor.name = 'Laura Pérez';
    instructor.specialtyUuids = [DANZA];
    instructor.status = InstructorStatus.Active;
    instructor.createdAt = new Date('2026-01-01T00:00:00Z');
    instructor.updatedAt = new Date('2026-01-01T00:00:00Z');
    Object.assign(instructor, overrides);
    return instructor;
  };

  beforeEach(() => {
    repository = {
      findByUuid: jest.fn(),
      findPaginated: jest.fn(),
      save: jest.fn(),
      softRemove: jest.fn(),
      countActiveDisciplines: jest.fn(),
    };
    fileUploadService = { getPublicUrl: jest.fn(), remove: jest.fn() };
    service = new InstructorService(repository, fileUploadService);
  });

  describe('create', () => {
    it('creates an active instructor with its specialties', async () => {
      repository.countActiveDisciplines.mockResolvedValue(2);
      repository.save.mockImplementation(async (i) =>
        buildInstructor({ name: i.name, specialtyUuids: i.specialtyUuids }),
      );

      const dto = await service.create({
        name: 'Laura Pérez',
        specialtyUuids: [DANZA, KUNGFU],
      });

      expect(dto.name).toBe('Laura Pérez');
      expect(dto.specialtyUuids).toEqual([DANZA, KUNGFU]);
      expect(dto.status).toBe(InstructorStatus.Active);
    });

    it('defaults specialties to an empty array and skips validation', async () => {
      repository.save.mockImplementation(async (i) => i);

      await service.create({ name: 'Sin Especialidad' });

      expect(repository.save.mock.calls[0][0].specialtyUuids).toEqual([]);
      expect(repository.countActiveDisciplines).not.toHaveBeenCalled();
    });

    it('dedupes specialties before validating', async () => {
      repository.countActiveDisciplines.mockResolvedValue(1);
      repository.save.mockImplementation(async (i) => i);

      await service.create({ name: 'Laura', specialtyUuids: [DANZA, DANZA] });

      expect(repository.countActiveDisciplines).toHaveBeenCalledWith([DANZA]);
      expect(repository.save.mock.calls[0][0].specialtyUuids).toEqual([DANZA]);
    });

    it('rejects when a discipline is invalid or inactive', async () => {
      repository.countActiveDisciplines.mockResolvedValue(1);

      await expect(
        service.create({ name: 'Laura', specialtyUuids: [DANZA, KUNGFU] }),
      ).rejects.toBeInstanceOf(BadRequestDomainException);
      expect(repository.save).not.toHaveBeenCalled();
    });
  });

  describe('findByUuid', () => {
    it('throws NotFoundDomainException when missing', async () => {
      repository.findByUuid.mockResolvedValue(null);
      await expect(service.findByUuid('missing')).rejects.toBeInstanceOf(
        NotFoundDomainException,
      );
    });
  });

  describe('update', () => {
    it('validates and replaces specialties when provided', async () => {
      repository.findByUuid.mockResolvedValue(buildInstructor());
      repository.countActiveDisciplines.mockResolvedValue(1);
      repository.save.mockImplementation(async (i) => i);

      const dto = await service.update(INSTRUCTOR_UUID, {
        specialtyUuids: [KUNGFU],
      });

      expect(dto.specialtyUuids).toEqual([KUNGFU]);
    });
  });

  describe('delete', () => {
    it('soft removes the instructor', async () => {
      const existing = buildInstructor();
      repository.findByUuid.mockResolvedValue(existing);

      await service.delete(INSTRUCTOR_UUID);

      expect(repository.softRemove).toHaveBeenCalledWith(existing);
    });
  });

  describe('activate / deactivate', () => {
    it('does not save when the status is unchanged', async () => {
      repository.findByUuid.mockResolvedValue(
        buildInstructor({ status: InstructorStatus.Active }),
      );

      await service.activate(INSTRUCTOR_UUID);

      expect(repository.save).not.toHaveBeenCalled();
    });

    it('deactivates an active instructor', async () => {
      repository.findByUuid.mockResolvedValue(
        buildInstructor({ status: InstructorStatus.Active }),
      );
      repository.save.mockImplementation(async (i) => i);

      const dto = await service.deactivate(INSTRUCTOR_UUID);

      expect(dto.status).toBe(InstructorStatus.Inactive);
    });
  });
});
