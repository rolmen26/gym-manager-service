export class BookingCancelledEvent {
  static readonly eventName = 'booking.cancelled';

  constructor(
    public readonly bookingUuid: string,
    public readonly memberUuid: string,
    public readonly sessionUuid: string,
  ) {}
}
