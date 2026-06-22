import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayNotEmpty,
  IsArray,
  IsDateString,
  IsInt,
  IsUUID,
  Matches,
  Max,
  Min,
} from 'class-validator';

export class CreateRecurringSessionsDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  classUuid: string;

  @ApiProperty({ example: '18:00', description: 'HH:mm (24h, UTC)' })
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, {
    message: 'time must be a valid HH:mm value',
  })
  time: string;

  @ApiProperty({
    example: [1, 3, 5],
    description: 'Days of week: 0=Sunday .. 6=Saturday',
  })
  @IsArray()
  @ArrayNotEmpty()
  @Type(() => Number)
  @IsInt({ each: true })
  @Min(0, { each: true })
  @Max(6, { each: true })
  daysOfWeek: number[];

  @ApiProperty({ example: '2026-06-01' })
  @IsDateString()
  startDate: string;

  @ApiProperty({ example: '2026-06-30' })
  @IsDateString()
  endDate: string;
}
