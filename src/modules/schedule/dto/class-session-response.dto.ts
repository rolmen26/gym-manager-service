import { ApiProperty } from '@nestjs/swagger';
import { ClassSession } from '../entities/class-session.entity';
import { ClassSessionStatus } from '../enums/class-session-status.enum';

export class ClassSessionResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ format: 'uuid' })
  classUuid: string;

  @ApiProperty()
  classNameSnapshot: string;

  @ApiProperty()
  instructorNameSnapshot: string;

  @ApiProperty()
  capacitySnapshot: number;

  @ApiProperty()
  startsAt: Date;

  @ApiProperty()
  endsAt: Date;

  @ApiProperty({ enum: ClassSessionStatus })
  status: ClassSessionStatus;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;

  static fromEntity(session: ClassSession): ClassSessionResponseDto {
    const dto = new ClassSessionResponseDto();
    dto.id = session.uuid;
    dto.classUuid = session.classUuid;
    dto.classNameSnapshot = session.classNameSnapshot;
    dto.instructorNameSnapshot = session.instructorNameSnapshot;
    dto.capacitySnapshot = session.capacitySnapshot;
    dto.startsAt = session.startsAt;
    dto.endsAt = session.endsAt;
    dto.status = session.status;
    dto.createdAt = session.createdAt;
    dto.updatedAt = session.updatedAt;
    return dto;
  }
}
