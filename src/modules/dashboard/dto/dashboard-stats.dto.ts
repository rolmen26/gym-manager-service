import { ApiProperty } from '@nestjs/swagger';

export class DashboardStatsDto {
  @ApiProperty({ description: 'Total de miembros no eliminados' })
  totalMembers: number;

  @ApiProperty({ description: 'Miembros creados en el mes actual' })
  newThisMonth: number;

  @ApiProperty({ description: 'Miembros en estado active' })
  activeMembers: number;

  @ApiProperty({ description: 'Miembros en estado inactive' })
  inactiveMembers: number;

  @ApiProperty({ description: 'Miembros en estado suspended' })
  suspendedMembers: number;
}
