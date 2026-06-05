export class ClassSessionCreatedEvent {
  static readonly eventName = 'class-session.created';

  constructor(
    public readonly sessionUuid: string,
    public readonly classUuid: string,
    public readonly startsAt: Date,
  ) {}
}
