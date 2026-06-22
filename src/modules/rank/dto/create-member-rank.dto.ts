import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

export class CreateMemberRankDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  @IsNotEmpty()
  memberUuid: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  @IsNotEmpty()
  disciplineUuid: string;

  @ApiProperty({ maxLength: 50, example: 'blue' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  rank: string;

  @ApiPropertyOptional({
    example: '2026-06-11',
    description: 'Fecha de obtención (ISO YYYY-MM-DD). Por defecto hoy.',
  })
  @IsOptional()
  @IsDateString()
  achievedAt?: string;

  @ApiPropertyOptional({ maxLength: 255 })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  notes?: string;
}
