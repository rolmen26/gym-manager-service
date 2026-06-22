export class MembershipCancelledEvent {
  static readonly eventName = 'membership.cancelled';

  constructor(
    public readonly membershipUuid: string,
    public readonly memberUuid: string,
  ) {}
}
