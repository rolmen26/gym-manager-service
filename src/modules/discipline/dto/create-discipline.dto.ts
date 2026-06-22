import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class CreateDisciplineDto {
  @ApiProperty({ maxLength: 150, example: 'Danza' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name: string;
}
