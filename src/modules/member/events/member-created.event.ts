export class MemberCreatedEvent {
  static readonly eventName = 'member.created';

  constructor(
    public readonly memberUuid: string,
    public readonly email: string,
    public readonly firstName: string,
    public readonly lastName: string,
  ) {}
}
