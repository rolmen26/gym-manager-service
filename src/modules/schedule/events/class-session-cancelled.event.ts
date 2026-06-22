export class ClassSessionCancelledEvent {
  static readonly eventName = 'class-session.cancelled';

  constructor(
    public readonly sessionUuid: string,
    public readonly classUuid: string,
  ) {}
}
