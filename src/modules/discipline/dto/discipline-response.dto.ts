import { ApiProperty } from '@nestjs/swagger';
import { Discipline } from '../entities/discipline.entity';
import { DisciplineStatus } from '../enums/discipline-status.enum';

export class DisciplineResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty({ enum: DisciplineStatus })
  status: DisciplineStatus;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;

  static fromEntity(discipline: Discipline): DisciplineResponseDto {
    const dto = new DisciplineResponseDto();
    dto.id = discipline.uuid;
    dto.name = discipline.name;
    dto.status = discipline.status;
    dto.createdAt = discipline.createdAt;
    dto.updatedAt = discipline.updatedAt;
    return dto;
  }
}
