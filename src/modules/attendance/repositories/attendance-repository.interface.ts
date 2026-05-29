import { Attendance } from '../entities/attendance.entity';

export const ATTENDANCE_REPOSITORY = 'ATTENDANCE_REPOSITORY';

export interface AttendanceRepositoryInterface {
  findByUuid(uuid: string): Promise<Attendance | null>;
  findOpenByMember(memberUuid: string): Promise<Attendance | null>;
  findPaginated(
    page: number,
    limit: number,
    memberUuid?: string,
  ): Promise<[Attendance[], number]>;
  save(attendance: Attendance): Promise<Attendance>;
  memberExists(memberUuid: string): Promise<boolean>;
  hasActiveMembership(memberUuid: string): Promise<boolean>;
}
