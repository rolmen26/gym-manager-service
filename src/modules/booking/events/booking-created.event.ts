export class BookingCreatedEvent {
  static readonly eventName = 'booking.created';

  constructor(
    public readonly bookingUuid: string,
    public readonly memberUuid: string,
    public readonly sessionUuid: string,
  ) {}
}
