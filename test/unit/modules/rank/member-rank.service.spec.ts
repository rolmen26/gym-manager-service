import { NotFoundDomainException, BadRequestDomainException } from '../../../../src/shared/exceptions/domain.exception';
import { MemberRank } from '../../../../src/modules/rank/entities/member-rank.entity';
import { MemberRankRepositoryInterface } from '../../../../src/modules/rank/repositories/member-rank-repository.interface';
import { DisciplineSnapshot } from '../../../../src/modules/rank/repositories/discipline-snapshot.interface';
import { MemberRankService } from '../../../../src/modules/rank/services/member-rank.service';

describe('MemberRankService', () => {
  let service: MemberRankService;
  let repository: jest.Mocked<MemberRankRepositoryInterface>;

  const MEMBER_UUID = '11111111-1111-1111-1111-111111111111';
  const DISCIPLINE_UUID = '22222222-2222-2222-2222-222222222222';
  const RANK_UUID = '33333333-3333-3333-3333-333333333333';

  const activeDiscipline: DisciplineSnapshot = {
    name: 'Karate',
    status: 'active',
    ranks: ['white', 'blue', 'black'],
  };

  const buildRank = (overrides: Partial<MemberRank> = {}): MemberRank => {
    const rank = new MemberRank();
    rank.id = '1';
    rank.uuid = RANK_UUID;
    rank.memberUuid = MEMBER_UUID;
    rank.disciplineUuid = DISCIPLINE_UUID;
    rank.disciplineNameSnapshot = 'Karate';
    rank.rank = 'blue';
    rank.achievedAt = '2026-06-11';
    rank.notes = null;
    rank.createdAt = new Date('2026-01-01T00:00:00Z');
    rank.updatedAt = new Date('2026-01-01T00:00:00Z');
    Object.assign(rank, overrides);
    return rank;
  };

  beforeEach(() => {
    repository = {
      findByUuid: jest.fn(),
      findPaginated: jest.fn(),
      save: jest.fn(),
      softRemove: jest.fn(),
      existsRank: jest.fn(),
      memberExists: jest.fn(),
      findDiscipline: jest.fn(),
    };
    service = new MemberRankService(repository);
  });

  describe('create', () => {
    const dto = {
      memberUuid: MEMBER_UUID,
      disciplineUuid: DISCIPLINE_UUID,
      rank: 'blue',
    };

    const arrangeHappyPath = (): void => {
      repository.memberExists.mockResolvedValue(true);
      repository.findDiscipline.mockResolvedValue(activeDiscipline);
      repository.existsRank.mockResolvedValue(false);
      repository.save.mockImplementation(async (r) =>
        buildRank({
          memberUuid: r.memberUuid,
          disciplineUuid: r.disciplineUuid,
          disciplineNameSnapshot: r.disciplineNameSnapshot,
          rank: r.rank,
          achievedAt: r.achievedAt,
          notes: r.notes,
        }),
      );
    };

    it('grants a rank, snapshotting the discipline name and defaulting achievedAt to today', async () => {
      arrangeHappyPath();

      const result = await service.create(dto);

      expect(result.memberUuid).toBe(MEMBER_UUID);
      expect(result.disciplineName).toBe('Karate');
      expect(result.rank).toBe('blue');

      const saved = repository.save.mock.calls[0][0];
      expect(saved.disciplineNameSnapshot).toBe('Karate');
      expect(saved.achievedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(saved.notes).toBeNull();
    });

    it('honors a provided achievedAt and notes', async () => {
      arrangeHappyPath();

      await service.create({
        ...dto,
        achievedAt: '2026-03-15',
        notes: 'Exam passed',
      });

      const saved = repository.save.mock.calls[0][0];
      expect(saved.achievedAt).toBe('2026-03-15');
      expect(saved.notes).toBe('Exam passed');
    });

    it('rejects when the member does not exist', async () => {
      repository.memberExists.mockResolvedValue(false);

      await expect(service.create(dto)).rejects.toBeInstanceOf(
        NotFoundDomainException,
      );
      expect(repository.findDiscipline).not.toHaveBeenCalled();
      expect(repository.save).not.toHaveBeenCalled();
    });

    it('rejects when the discipline does not exist', async () => {
      repository.memberExists.mockResolvedValue(true);
      repository.findDiscipline.mockResolvedValue(null);

      await expect(service.create(dto)).rejects.toBeInstanceOf(
        NotFoundDomainException,
      );
      expect(repository.save).not.toHaveBeenCalled();
    });

    it('rejects when the discipline is inactive', async () => {
      repository.memberExists.mockResolvedValue(true);
      repository.findDiscipline.mockResolvedValue({
        ...activeDiscipline,
        status: 'inactive',
      });

      await expect(service.create(dto)).rejects.toBeInstanceOf(
        BadRequestDomainException,
      );
      expect(repository.save).not.toHaveBeenCalled();
    });

    it('rejects when the discipline has no rank catalog configured', async () => {
      repository.memberExists.mockResolvedValue(true);
      repository.findDiscipline.mockResolvedValue({
        ...activeDiscipline,
        ranks: [],
      });

      await expect(service.create(dto)).rejects.toBeInstanceOf(
        BadRequestDomainException,
      );
      expect(repository.save).not.toHaveBeenCalled();
    });

    it('rejects when the rank is not part of the discipline catalog', async () => {
      repository.memberExists.mockResolvedValue(true);
      repository.findDiscipline.mockResolvedValue(activeDiscipline);

      await expect(
        service.create({ ...dto, rank: 'purple' }),
      ).rejects.toBeInstanceOf(BadRequestDomainException);
      expect(repository.save).not.toHaveBeenCalled();
    });

    it('rejects when the member already holds that rank in the discipline', async () => {
      repository.memberExists.mockResolvedValue(true);
      repository.findDiscipline.mockResolvedValue(activeDiscipline);
      repository.existsRank.mockResolvedValue(true);

      await expect(service.create(dto)).rejects.toBeInstanceOf(
        BadRequestDomainException,
      );
      expect(repository.existsRank).toHaveBeenCalledWith(
        MEMBER_UUID,
        DISCIPLINE_UUID,
        'blue',
      );
      expect(repository.save).not.toHaveBeenCalled();
    });
  });

  describe('findByUuid', () => {
    it('returns the DTO when found', async () => {
      repository.findByUuid.mockResolvedValue(buildRank());

      const result = await service.findByUuid(RANK_UUID);

      expect(result.id).toBe(RANK_UUID);
    });

    it('throws NotFoundDomainException when missing', async () => {
      repository.findByUuid.mockResolvedValue(null);

      await expect(service.findByUuid('missing')).rejects.toBeInstanceOf(
        NotFoundDomainException,
      );
    });
  });

  describe('findAll', () => {
    it('returns a paginated response and forwards the filters', async () => {
      repository.findPaginated.mockResolvedValue([[buildRank()], 1]);

      const response = await service.findAll({
        page: 1,
        limit: 10,
        memberUuid: MEMBER_UUID,
        disciplineUuid: DISCIPLINE_UUID,
      });

      expect(response.data).toHaveLength(1);
      expect(response.meta).toEqual({
        total: 1,
        page: 1,
        limit: 10,
        pageCount: 1,
      });
      expect(repository.findPaginated).toHaveBeenCalledWith(
        1,
        10,
        MEMBER_UUID,
        DISCIPLINE_UUID,
      );
    });
  });

  describe('delete', () => {
    it('soft-removes the rank', async () => {
      const existing = buildRank();
      repository.findByUuid.mockResolvedValue(existing);

      await service.delete(RANK_UUID);

      expect(repository.softRemove).toHaveBeenCalledWith(existing);
    });

    it('throws NotFoundDomainException when missing', async () => {
      repository.findByUuid.mockResolvedValue(null);

      await expect(service.delete('missing')).rejects.toBeInstanceOf(
        NotFoundDomainException,
      );
      expect(repository.softRemove).not.toHaveBeenCalled();
    });
  });
});
