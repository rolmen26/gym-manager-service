import { ApiProperty } from '@nestjs/swagger';
import { IsDateString, IsUUID } from 'class-validator';

export class CreateClassSessionDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  classUuid: string;

  @ApiProperty({ example: '2026-06-10T18:00:00.000Z' })
  @IsDateString()
  startsAt: string;
}
