export class AttendanceCheckedOutEvent {
  static readonly eventName = 'attendance.checked-out';

  constructor(
    public readonly attendanceUuid: string,
    public readonly memberUuid: string,
    public readonly checkOutAt: Date,
    public readonly durationMinutes: number,
  ) {}
}
