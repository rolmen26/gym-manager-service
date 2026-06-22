export class MembershipCreatedEvent {
  static readonly eventName = 'membership.created';

  constructor(
    public readonly membershipUuid: string,
    public readonly memberUuid: string,
    public readonly planUuid: string,
    public readonly priceSnapshot: string,
    public readonly startDate: string,
    public readonly endDate: string,
  ) {}
}
