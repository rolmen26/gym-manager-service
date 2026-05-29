export class MembershipUnfrozenEvent {
  static readonly eventName = 'membership.unfrozen';

  constructor(
    public readonly membershipUuid: string,
    public readonly memberUuid: string,
  ) {}
}
