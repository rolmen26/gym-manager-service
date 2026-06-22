import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export interface EmergencyContact {
  name: string;
  phone: string;
  relationship?: string;
}

export class EmergencyContactDto implements EmergencyContact {
  @ApiProperty({ maxLength: 150 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name: string;

  @ApiProperty({ maxLength: 30 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(30)
  phone: string;

  @ApiPropertyOptional({ maxLength: 50, example: 'Spouse' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  relationship?: string;
}
