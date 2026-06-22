import { Inject, Injectable } from '@nestjs/common';
import {
  NotFoundDomainException,
  BadRequestDomainException,
} from '../../../shared/exceptions/domain.exception';
import { InstructorRankServiceInterface } from '../contracts/instructor-rank-service.interface';
import { CreateInstructorRankDto } from '../dto/create-instructor-rank.dto';
import { InstructorRankQueryDto } from '../dto/instructor-rank-query.dto';
import { InstructorRankResponseDto } from '../dto/instructor-rank-response.dto';
import { InstructorRank } from '../entities/instructor-rank.entity';
import {
  INSTRUCTOR_RANK_REPOSITORY,
  type InstructorRankRepositoryInterface,
} from '../repositories/instructor-rank-repository.interface';
import {
  assertRankBelongsToDiscipline,
  todayIsoDate,
} from './rank-validation.util';
import { PaginatedResponseDto } from '../../../shared/dto/paginated-response.dto';

@Injectable()
export class InstructorRankService implements InstructorRankServiceInterface {
  constructor(
    @Inject(INSTRUCTOR_RANK_REPOSITORY)
    private readonly instructorRankRepository: InstructorRankRepositoryInterface,
  ) {}

  async create(
    dto: CreateInstructorRankDto,
  ): Promise<InstructorRankResponseDto> {
    const instructorFound =
      await this.instructorRankRepository.instructorExists(dto.instructorUuid);
    if (!instructorFound) {
      throw new NotFoundDomainException(
        `Instructor with uuid ${dto.instructorUuid} not found`,
      );
    }

    const discipline = await this.instructorRankRepository.findDiscipline(
      dto.disciplineUuid,
    );
    assertRankBelongsToDiscipline(discipline, dto.disciplineUuid, dto.rank);

    const alreadyGranted = await this.instructorRankRepository.existsRank(
      dto.instructorUuid,
      dto.disciplineUuid,
      dto.rank,
    );
    if (alreadyGranted) {
      throw new BadRequestDomainException(
        `Instructor already holds rank '${dto.rank}' in discipline '${discipline!.name}'`,
      );
    }

    const rank = new InstructorRank();
    rank.instructorUuid = dto.instructorUuid;
    rank.disciplineUuid = dto.disciplineUuid;
    rank.disciplineNameSnapshot = discipline!.name;
    rank.rank = dto.rank;
    rank.achievedAt = dto.achievedAt ?? todayIsoDate();
    rank.notes = dto.notes ?? null;

    const saved = await this.instructorRankRepository.save(rank);
    return InstructorRankResponseDto.fromEntity(saved);
  }

  async findByUuid(uuid: string): Promise<InstructorRankResponseDto> {
    const rank = await this.getOrFail(uuid);
    return InstructorRankResponseDto.fromEntity(rank);
  }

  async findAll(
    query: InstructorRankQueryDto,
  ): Promise<PaginatedResponseDto<InstructorRankResponseDto>> {
    const [ranks, total] = await this.instructorRankRepository.findPaginated(
      query.page,
      query.limit,
      query.instructorUuid,
      query.disciplineUuid,
    );
    const data = ranks.map((r) => InstructorRankResponseDto.fromEntity(r));
    return PaginatedResponseDto.from(data, total, query.page, query.limit);
  }

  async delete(uuid: string): Promise<void> {
    const rank = await this.getOrFail(uuid);
    await this.instructorRankRepository.softRemove(rank);
  }

  private async getOrFail(uuid: string): Promise<InstructorRank> {
    const rank = await this.instructorRankRepository.findByUuid(uuid);
    if (!rank) {
      throw new NotFoundDomainException(
        `Instructor rank with uuid ${uuid} not found`,
      );
    }
    return rank;
  }
}
