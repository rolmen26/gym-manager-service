import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

export class CreateInstructorDto {
  @ApiProperty({ maxLength: 150 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name: string;

  @ApiPropertyOptional({
    type: [String],
    format: 'uuid',
    description: 'UUIDs de las disciplinas que dicta el instructor',
  })
  @IsOptional()
  @IsArray()
  @IsUUID('all', { each: true })
  specialtyUuids?: string[];
}
