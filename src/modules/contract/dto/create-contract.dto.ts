import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsIP,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  IsUUID,
} from 'class-validator';
import { ContractType } from '../enums/contract-type.enum';

export class CreateContractDto {
  @ApiProperty()
  @IsUUID()
  memberUuid: string;

  @ApiProperty({ enum: ContractType })
  @IsEnum(ContractType)
  type: ContractType;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  contentSnapshot: string;

  @ApiPropertyOptional()
  @IsUrl()
  @IsOptional()
  pdfUrl?: string;

  @ApiPropertyOptional()
  @IsIP()
  @IsOptional()
  ipAddress?: string;
}
