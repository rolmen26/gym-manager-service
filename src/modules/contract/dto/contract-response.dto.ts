import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ContractType } from '../enums/contract-type.enum';
import { ContractStatus } from '../enums/contract-status.enum';

export class ContractResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  memberUuid: string;

  @ApiProperty({ enum: ContractType })
  type: ContractType;

  @ApiProperty({ enum: ContractStatus })
  status: ContractStatus;

  @ApiProperty()
  contentSnapshot: string;

  @ApiProperty()
  signedAt: Date;

  @ApiPropertyOptional()
  pdfUrl?: string;

  @ApiPropertyOptional()
  ipAddress?: string;

  @ApiProperty()
  createdAt: Date;
}
