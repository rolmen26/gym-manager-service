import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { GymClass } from '../entities/gym-class.entity';
import { GymClassStatus } from '../enums/gym-class-status.enum';

export class GymClassResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty({ format: 'uuid' })
  disciplineUuid: string;

  @ApiProperty()
  disciplineNameSnapshot: string;

  @ApiPropertyOptional()
  description: string | null;

  @ApiProperty({ format: 'uuid' })
  instructorUuid: string;

  @ApiProperty()
  instructorNameSnapshot: string;

  @ApiProperty()
  capacity: number;

  @ApiProperty()
  durationMinutes: number;

  @ApiProperty({ enum: GymClassStatus })
  status: GymClassStatus;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;

  static fromEntity(gymClass: GymClass): GymClassResponseDto {
    const dto = new GymClassResponseDto();
    dto.id = gymClass.uuid;
    dto.name = gymClass.name;
    dto.disciplineUuid = gymClass.disciplineUuid;
    dto.disciplineNameSnapshot = gymClass.disciplineNameSnapshot;
    dto.description = gymClass.description;
    dto.instructorUuid = gymClass.instructorUuid;
    dto.instructorNameSnapshot = gymClass.instructorNameSnapshot;
    dto.capacity = gymClass.capacity;
    dto.durationMinutes = gymClass.durationMinutes;
    dto.status = gymClass.status;
    dto.createdAt = gymClass.createdAt;
    dto.updatedAt = gymClass.updatedAt;
    return dto;
  }
}
