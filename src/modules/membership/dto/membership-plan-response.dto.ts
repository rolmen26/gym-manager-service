import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { MembershipPlan } from '../entities/membership-plan.entity';
import { MembershipPlanStatus } from '../enums/membership-plan-status.enum';

export class MembershipPlanResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiPropertyOptional()
  description: string | null;

  @ApiProperty({ example: '49.99' })
  price: string;

  @ApiProperty()
  durationDays: number;

  @ApiProperty({ enum: MembershipPlanStatus })
  status: MembershipPlanStatus;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;

  static fromEntity(plan: MembershipPlan): MembershipPlanResponseDto {
    const dto = new MembershipPlanResponseDto();
    dto.id = plan.uuid;
    dto.name = plan.name;
    dto.description = plan.description;
    dto.price = plan.price;
    dto.durationDays = plan.durationDays;
    dto.status = plan.status;
    dto.createdAt = plan.createdAt;
    dto.updatedAt = plan.updatedAt;
    return dto;
  }
}
