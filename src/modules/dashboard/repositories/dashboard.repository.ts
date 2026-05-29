import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import {
  DashboardRepositoryInterface,
  MemberStatsRow,
} from './dashboard-repository.interface';

@Injectable()
export class DashboardRepository implements DashboardRepositoryInterface {
  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) {}

  async getMemberStats(): Promise<MemberStatsRow> {
    const row = await this.dataSource
      .createQueryBuilder()
      .from('members', 'm')
      .where('m.deleted_at IS NULL')
      .select(`COUNT(*)`, 'totalMembers')
      .addSelect(`COUNT(*) FILTER (WHERE m.status = 'active')`, 'activeMembers')
      .addSelect(
        `COUNT(*) FILTER (WHERE m.status = 'inactive')`,
        'inactiveMembers',
      )
      .addSelect(
        `COUNT(*) FILTER (WHERE m.status = 'suspended')`,
        'suspendedMembers',
      )
      .addSelect(
        `COUNT(*) FILTER (WHERE m.created_at >= date_trunc('month', now()))`,
        'newThisMonth',
      )
      .getRawOne<{
        totalMembers: string;
        activeMembers: string;
        inactiveMembers: string;
        suspendedMembers: string;
        newThisMonth: string;
      }>();

    return {
      totalMembers: Number(row?.totalMembers ?? 0),
      activeMembers: Number(row?.activeMembers ?? 0),
      inactiveMembers: Number(row?.inactiveMembers ?? 0),
      suspendedMembers: Number(row?.suspendedMembers ?? 0),
      newThisMonth: Number(row?.newThisMonth ?? 0),
    };
  }
}
