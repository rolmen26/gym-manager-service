import { ApiProperty } from '@nestjs/swagger';
import { Membership } from '../entities/membership.entity';
import { MembershipStatus } from '../enums/membership-status.enum';

export class MembershipResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ format: 'uuid' })
  memberUuid: string;

  @ApiProperty({ format: 'uuid' })
  planUuid: string;

  @ApiProperty()
  planNameSnapshot: string;

  @ApiProperty({ example: '49.99' })
  priceSnapshot: string;

  @ApiProperty()
  durationDaysSnapshot: number;

  @ApiProperty({ example: '2026-05-29' })
  startDate: string;

  @ApiProperty({ example: '2026-06-28' })
  endDate: string;

  @ApiProperty({ enum: MembershipStatus })
  status: MembershipStatus;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;

  static fromEntity(membership: Membership): MembershipResponseDto {
    const dto = new MembershipResponseDto();
    dto.id = membership.uuid;
    dto.memberUuid = membership.memberUuid;
    dto.planUuid = membership.planUuid;
    dto.planNameSnapshot = membership.planNameSnapshot;
    dto.priceSnapshot = membership.priceSnapshot;
    dto.durationDaysSnapshot = membership.durationDaysSnapshot;
    dto.startDate = membership.startDate;
    dto.endDate = membership.endDate;
    dto.status = membership.status;
    dto.createdAt = membership.createdAt;
    dto.updatedAt = membership.updatedAt;
    return dto;
  }
}
