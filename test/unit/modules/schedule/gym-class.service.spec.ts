import { NotFoundDomainException, BadRequestDomainException } from '../../../../src/shared/exceptions/domain.exception';
import { GymClass } from '../../../../src/modules/schedule/entities/gym-class.entity';
import { GymClassStatus } from '../../../../src/modules/schedule/enums/gym-class-status.enum';
import {
  DisciplineSnapshot,
  GymClassRepositoryInterface,
  InstructorSnapshot,
} from '../../../../src/modules/schedule/repositories/gym-class-repository.interface';
import { GymClassService } from '../../../../src/modules/schedule/services/gym-class.service';

describe('GymClassService', () => {
  let service: GymClassService;
  let repository: jest.Mocked<GymClassRepositoryInterface>;

  const CLASS_UUID = '55555555-5555-5555-5555-555555555555';
  const INSTRUCTOR_UUID = '44444444-4444-4444-4444-444444444444';
  const DANZA = '11111111-1111-1111-1111-111111111111';
  const KUNGFU = '22222222-2222-2222-2222-222222222222';

  const buildClass = (overrides: Partial<GymClass> = {}): GymClass => {
    const gymClass = new GymClass();
    gymClass.id = '1';
    gymClass.uuid = CLASS_UUID;
    gymClass.name = 'Danza Árabe';
    gymClass.disciplineUuid = DANZA;
    gymClass.disciplineNameSnapshot = 'Danza';
    gymClass.description = null;
    gymClass.instructorUuid = INSTRUCTOR_UUID;
    gymClass.instructorNameSnapshot = 'Laura Pérez';
    gymClass.capacity = 20;
    gymClass.durationMinutes = 60;
    gymClass.status = GymClassStatus.Active;
    gymClass.createdAt = new Date('2026-01-01T00:00:00Z');
    gymClass.updatedAt = new Date('2026-01-01T00:00:00Z');
    Object.assign(gymClass, overrides);
    return gymClass;
  };

  const activeDiscipline: DisciplineSnapshot = {
    name: 'Danza',
    status: 'active',
  };
  const danzaInstructor: InstructorSnapshot = {
    name: 'Laura Pérez',
    status: 'active',
    specialtyUuids: [DANZA, KUNGFU],
  };

  const baseDto = {
    name: 'Danza Árabe',
    disciplineUuid: DANZA,
    instructorUuid: INSTRUCTOR_UUID,
    capacity: 20,
    durationMinutes: 60,
  };

  beforeEach(() => {
    repository = {
      findByUuid: jest.fn(),
      findByName: jest.fn(),
      findPaginated: jest.fn(),
      save: jest.fn(),
      softRemove: jest.fn(),
      findInstructor: jest.fn(),
      findDiscipline: jest.fn(),
    };
    service = new GymClassService(repository);
  });

  describe('create', () => {
    it('snapshots discipline and instructor names and returns the DTO', async () => {
      repository.findByName.mockResolvedValue(null);
      repository.findDiscipline.mockResolvedValue(activeDiscipline);
      repository.findInstructor.mockResolvedValue(danzaInstructor);
      repository.save.mockImplementation(async (c) =>
        buildClass({
          disciplineNameSnapshot: c.disciplineNameSnapshot,
          instructorNameSnapshot: c.instructorNameSnapshot,
        }),
      );

      const dto = await service.create(baseDto);

      expect(dto.disciplineNameSnapshot).toBe('Danza');
      expect(dto.instructorNameSnapshot).toBe('Laura Pérez');
    });

    it('rejects a duplicated name', async () => {
      repository.findByName.mockResolvedValue(buildClass());

      await expect(service.create(baseDto)).rejects.toBeInstanceOf(
        BadRequestDomainException,
      );
      expect(repository.findDiscipline).not.toHaveBeenCalled();
    });

    it('throws NotFoundDomainException when the discipline does not exist', async () => {
      repository.findByName.mockResolvedValue(null);
      repository.findDiscipline.mockResolvedValue(null);

      await expect(service.create(baseDto)).rejects.toBeInstanceOf(
        NotFoundDomainException,
      );
    });

    it('rejects when the discipline is not active', async () => {
      repository.findByName.mockResolvedValue(null);
      repository.findDiscipline.mockResolvedValue({
        name: 'Danza',
        status: 'inactive',
      });

      await expect(service.create(baseDto)).rejects.toBeInstanceOf(
        BadRequestDomainException,
      );
    });

    it('throws NotFoundDomainException when the instructor does not exist', async () => {
      repository.findByName.mockResolvedValue(null);
      repository.findDiscipline.mockResolvedValue(activeDiscipline);
      repository.findInstructor.mockResolvedValue(null);

      await expect(service.create(baseDto)).rejects.toBeInstanceOf(
        NotFoundDomainException,
      );
    });

    it('rejects when the instructor does not teach the discipline', async () => {
      repository.findByName.mockResolvedValue(null);
      repository.findDiscipline.mockResolvedValue(activeDiscipline);
      repository.findInstructor.mockResolvedValue({
        name: 'Carlos Ruiz',
        status: 'active',
        specialtyUuids: [KUNGFU],
      });

      await expect(service.create(baseDto)).rejects.toBeInstanceOf(
        BadRequestDomainException,
      );
    });
  });

  describe('update', () => {
    it('re-validates the pair and re-snapshots when the instructor changes', async () => {
      const NEW_INSTRUCTOR = '99999999-9999-9999-9999-999999999999';
      repository.findByUuid.mockResolvedValue(buildClass());
      repository.findDiscipline.mockResolvedValue(activeDiscipline);
      repository.findInstructor.mockResolvedValue({
        name: 'Carlos Ruiz',
        status: 'active',
        specialtyUuids: [DANZA],
      });
      repository.save.mockImplementation(async (c) => c);

      const dto = await service.update(CLASS_UUID, {
        instructorUuid: NEW_INSTRUCTOR,
      });

      expect(repository.findInstructor).toHaveBeenCalledWith(NEW_INSTRUCTOR);
      expect(dto.instructorUuid).toBe(NEW_INSTRUCTOR);
      expect(dto.instructorNameSnapshot).toBe('Carlos Ruiz');
    });

    it('does not re-validate when neither discipline nor instructor changes', async () => {
      repository.findByUuid.mockResolvedValue(buildClass());
      repository.save.mockImplementation(async (c) => c);

      await service.update(CLASS_UUID, { capacity: 30 });

      expect(repository.findInstructor).not.toHaveBeenCalled();
      expect(repository.findDiscipline).not.toHaveBeenCalled();
    });
  });

  describe('deactivate', () => {
    it('sets the status to inactive', async () => {
      repository.findByUuid.mockResolvedValue(
        buildClass({ status: GymClassStatus.Active }),
      );
      repository.save.mockImplementation(async (c) => c);

      const dto = await service.deactivate(CLASS_UUID);

      expect(dto.status).toBe(GymClassStatus.Inactive);
    });
  });
});
