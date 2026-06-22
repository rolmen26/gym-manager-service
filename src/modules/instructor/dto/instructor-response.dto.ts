import { ApiProperty } from '@nestjs/swagger';
import { Gender } from '../../../shared/enums/gender.enum';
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

  @ApiProperty({ nullable: true })
  avatarUrl: string | null;

  @ApiProperty({ enum: Gender, nullable: true })
  gender: Gender | null;

  @ApiProperty({ nullable: true })
  phone: string | null;

  @ApiProperty({ nullable: true })
  birthday: string | null;

  @ApiProperty({ nullable: true })
  address: string | null;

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
    dto.avatarUrl = instructor.avatarUrl ?? null;
    dto.gender = instructor.gender ?? null;
    dto.phone = instructor.phone ?? null;
    dto.birthday = instructor.birthday ?? null;
    dto.address = instructor.address ?? null;
    dto.createdAt = instructor.createdAt;
    dto.updatedAt = instructor.updatedAt;
    return dto;
  }
}
