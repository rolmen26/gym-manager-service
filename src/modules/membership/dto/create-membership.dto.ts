import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsNotEmpty,
  IsOptional,
  IsUUID,
} from 'class-validator';

export class CreateMembershipDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  @IsNotEmpty()
  memberUuid: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  @IsNotEmpty()
  planUuid: string;

  @ApiPropertyOptional({
    description: 'ISO date (YYYY-MM-DD). Defaults to today when omitted.',
  })
  @IsOptional()
  @IsDateString()
  startDate?: string;
}
