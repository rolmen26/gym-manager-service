import { ApiProperty } from '@nestjs/swagger';
import { InstructorRank } from '../entities/instructor-rank.entity';

export class InstructorRankResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ format: 'uuid' })
  instructorUuid: string;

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

  static fromEntity(rank: InstructorRank): InstructorRankResponseDto {
    const dto = new InstructorRankResponseDto();
    dto.id = rank.uuid;
    dto.instructorUuid = rank.instructorUuid;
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
