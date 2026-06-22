import { NotFoundDomainException, BadRequestDomainException } from '../../../../src/shared/exceptions/domain.exception';
import { Discipline } from '../../../../src/modules/discipline/entities/discipline.entity';
import { DisciplineStatus } from '../../../../src/modules/discipline/enums/discipline-status.enum';
import { DisciplineRepositoryInterface } from '../../../../src/modules/discipline/repositories/discipline-repository.interface';
import { DisciplineService } from '../../../../src/modules/discipline/services/discipline.service';

describe('DisciplineService', () => {
  let service: DisciplineService;
  let repository: jest.Mocked<DisciplineRepositoryInterface>;

  const DISCIPLINE_UUID = '11111111-1111-1111-1111-111111111111';

  const buildDiscipline = (overrides: Partial<Discipline> = {}): Discipline => {
    const discipline = new Discipline();
    discipline.id = '1';
    discipline.uuid = DISCIPLINE_UUID;
    discipline.name = 'Danza';
    discipline.status = DisciplineStatus.Active;
    discipline.createdAt = new Date('2026-01-01T00:00:00Z');
    discipline.updatedAt = new Date('2026-01-01T00:00:00Z');
    Object.assign(discipline, overrides);
    return discipline;
  };

  beforeEach(() => {
    repository = {
      findByUuid: jest.fn(),
      findByName: jest.fn(),
      findPaginated: jest.fn(),
      save: jest.fn(),
      softRemove: jest.fn(),
    };
    service = new DisciplineService(repository);
  });

  describe('create', () => {
    it('creates an active discipline', async () => {
      repository.findByName.mockResolvedValue(null);
      repository.save.mockImplementation(async (d) =>
        buildDiscipline({ name: d.name }),
      );

      const dto = await service.create({ name: 'Danza' });

      expect(dto.name).toBe('Danza');
      expect(dto.status).toBe(DisciplineStatus.Active);
    });

    it('rejects a duplicated name', async () => {
      repository.findByName.mockResolvedValue(buildDiscipline());

      await expect(service.create({ name: 'Danza' })).rejects.toBeInstanceOf(
        BadRequestDomainException,
      );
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

  describe('deactivate', () => {
    it('sets the status to inactive', async () => {
      repository.findByUuid.mockResolvedValue(
        buildDiscipline({ status: DisciplineStatus.Active }),
      );
      repository.save.mockImplementation(async (d) => d);

      const dto = await service.deactivate(DISCIPLINE_UUID);

      expect(dto.status).toBe(DisciplineStatus.Inactive);
    });

    it('is idempotent when already inactive', async () => {
      repository.findByUuid.mockResolvedValue(
        buildDiscipline({ status: DisciplineStatus.Inactive }),
      );

      await service.deactivate(DISCIPLINE_UUID);

      expect(repository.save).not.toHaveBeenCalled();
    });
  });
});
