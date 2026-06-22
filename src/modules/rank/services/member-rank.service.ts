import { Inject, Injectable } from '@nestjs/common';
import {
  NotFoundDomainException,
  BadRequestDomainException,
} from '../../../shared/exceptions/domain.exception';
import { MemberRankServiceInterface } from '../contracts/member-rank-service.interface';
import { CreateMemberRankDto } from '../dto/create-member-rank.dto';
import { MemberRankQueryDto } from '../dto/member-rank-query.dto';
import { MemberRankResponseDto } from '../dto/member-rank-response.dto';
import { MemberRank } from '../entities/member-rank.entity';
import {
  MEMBER_RANK_REPOSITORY,
  type MemberRankRepositoryInterface,
} from '../repositories/member-rank-repository.interface';
import {
  assertRankBelongsToDiscipline,
  todayIsoDate,
} from './rank-validation.util';
import { PaginatedResponseDto } from '../../../shared/dto/paginated-response.dto';

@Injectable()
export class MemberRankService implements MemberRankServiceInterface {
  constructor(
    @Inject(MEMBER_RANK_REPOSITORY)
    private readonly memberRankRepository: MemberRankRepositoryInterface,
  ) {}

  async create(dto: CreateMemberRankDto): Promise<MemberRankResponseDto> {
    const memberFound = await this.memberRankRepository.memberExists(
      dto.memberUuid,
    );
    if (!memberFound) {
      throw new NotFoundDomainException(
        `Member with uuid ${dto.memberUuid} not found`,
      );
    }

    const discipline = await this.memberRankRepository.findDiscipline(
      dto.disciplineUuid,
    );
    assertRankBelongsToDiscipline(discipline, dto.disciplineUuid, dto.rank);

    const alreadyGranted = await this.memberRankRepository.existsRank(
      dto.memberUuid,
      dto.disciplineUuid,
      dto.rank,
    );
    if (alreadyGranted) {
      throw new BadRequestDomainException(
        `Member already holds rank '${dto.rank}' in discipline '${discipline!.name}'`,
      );
    }

    const rank = new MemberRank();
    rank.memberUuid = dto.memberUuid;
    rank.disciplineUuid = dto.disciplineUuid;
    rank.disciplineNameSnapshot = discipline!.name;
    rank.rank = dto.rank;
    rank.achievedAt = dto.achievedAt ?? todayIsoDate();
    rank.notes = dto.notes ?? null;

    const saved = await this.memberRankRepository.save(rank);
    return MemberRankResponseDto.fromEntity(saved);
  }

  async findByUuid(uuid: string): Promise<MemberRankResponseDto> {
    const rank = await this.getOrFail(uuid);
    return MemberRankResponseDto.fromEntity(rank);
  }

  async findAll(
    query: MemberRankQueryDto,
  ): Promise<PaginatedResponseDto<MemberRankResponseDto>> {
    const [ranks, total] = await this.memberRankRepository.findPaginated(
      query.page,
      query.limit,
      query.memberUuid,
      query.disciplineUuid,
    );
    const data = ranks.map((r) => MemberRankResponseDto.fromEntity(r));
    return PaginatedResponseDto.from(data, total, query.page, query.limit);
  }

  async delete(uuid: string): Promise<void> {
    const rank = await this.getOrFail(uuid);
    await this.memberRankRepository.softRemove(rank);
  }

  private async getOrFail(uuid: string): Promise<MemberRank> {
    const rank = await this.memberRankRepository.findByUuid(uuid);
    if (!rank) {
      throw new NotFoundDomainException(
        `Member rank with uuid ${uuid} not found`,
      );
    }
    return rank;
  }
}
