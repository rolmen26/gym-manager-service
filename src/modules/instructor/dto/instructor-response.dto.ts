import { ApiProperty } from '@nestjs/swagger';
import { Instructor } from '../entities/instructor.entity';
import { InstructorStatus } from '../enums/instructor-status.enum';

export class InstructorResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty({ type: [String], format: 'uuid' })
  specialtyUuids: string[];

  @ApiProperty({ enum: InstructorStatus })
  status: InstructorStatus;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;

  static fromEntity(instructor: Instructor): InstructorResponseDto {
    const dto = new InstructorResponseDto();
    dto.id = instructor.uuid;
    dto.name = instructor.name;
    dto.specialtyUuids = instructor.specialtyUuids;
    dto.status = instructor.status;
    dto.createdAt = instructor.createdAt;
    dto.updatedAt = instructor.updatedAt;
    return dto;
  }
}
