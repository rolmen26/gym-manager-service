import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export class CreateDisciplineDto {
  @ApiProperty({ maxLength: 150, example: 'Brazilian Jiu-Jitsu' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name: string;

  @ApiPropertyOptional({
    type: [String],
    description: 'Catálogo ordenado de rangos/cinturones de la disciplina',
    example: ['white', 'blue', 'purple', 'brown', 'black'],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @MaxLength(50, { each: true })
  ranks?: string[];
}
