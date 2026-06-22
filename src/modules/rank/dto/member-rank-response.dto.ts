import { ApiProperty } from '@nestjs/swagger';
import { MemberRank } from '../entities/member-rank.entity';

export class MemberRankResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ format: 'uuid' })
  memberUuid: string;

  @ApiProperty({ format: 'uuid' })
  disciplineUuid: string;

  @ApiProperty()
  disciplineName: string;

  @ApiProperty()
  rank: string;

  @ApiProperty()
  achievedAt: string;

  @ApiProperty({ nullable: true })
  notes: string | null;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;

  static fromEntity(rank: MemberRank): MemberRankResponseDto {
    const dto = new MemberRankResponseDto();
    dto.id = rank.uuid;
    dto.memberUuid = rank.memberUuid;
    dto.disciplineUuid = rank.disciplineUuid;
    dto.disciplineName = rank.disciplineNameSnapshot;
    dto.rank = rank.rank;
    dto.achievedAt = rank.achievedAt;
    dto.notes = rank.notes ?? null;
    dto.createdAt = rank.createdAt;
    dto.updatedAt = rank.updatedAt;
    return dto;
  }
}
