import { ApiProperty } from '@nestjs/swagger';
import { Member } from '../entities/member.entity';
import { MemberStatus } from '../enums/member-status.enum';

export class MemberResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  firstName: string;

  @ApiProperty()
  lastName: string;

  @ApiProperty()
  email: string;

  @ApiProperty({ enum: MemberStatus })
  status: MemberStatus;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;

  static fromEntity(member: Member): MemberResponseDto {
    const dto = new MemberResponseDto();
    dto.id = member.uuid;
    dto.firstName = member.firstName;
    dto.lastName = member.lastName;
    dto.email = member.email;
    dto.status = member.status;
    dto.createdAt = member.createdAt;
    dto.updatedAt = member.updatedAt;
    return dto;
  }
}
