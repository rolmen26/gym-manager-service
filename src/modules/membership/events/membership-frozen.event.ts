export class MembershipFrozenEvent {
  static readonly eventName = 'membership.frozen';

  constructor(
    public readonly membershipUuid: string,
    public readonly memberUuid: string,
  ) {}
}
