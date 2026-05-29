export class AttendanceCheckedInEvent {
  static readonly eventName = 'attendance.checked-in';

  constructor(
    public readonly attendanceUuid: string,
    public readonly memberUuid: string,
    public readonly checkInAt: Date,
  ) {}
}
