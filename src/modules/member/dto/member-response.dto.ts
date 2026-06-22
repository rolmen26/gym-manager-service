import { ApiProperty } from '@nestjs/swagger';
import { EmergencyContact } from '../../../shared/dto/emergency-contact.dto';
import { Gender } from '../../../shared/enums/gender.enum';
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

  @ApiProperty({ type: 'array', items: { type: 'object' } })
  emergencyContacts: EmergencyContact[];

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
    dto.avatarUrl = member.avatarUrl ?? null;
    dto.gender = member.gender ?? null;
    dto.phone = member.phone ?? null;
    dto.birthday = member.birthday ?? null;
    dto.address = member.address ?? null;
    dto.emergencyContacts = member.emergencyContacts ?? [];
    dto.createdAt = member.createdAt;
    dto.updatedAt = member.updatedAt;
    return dto;
  }
}
