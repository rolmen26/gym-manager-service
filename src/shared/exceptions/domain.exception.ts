export class DomainException extends Error {
  constructor(
    public readonly message: string,
    public readonly code: string,
    public readonly status: number = 400,
  ) {
    super(message);
    this.name = this.constructor.name;
    Error.captureStackTrace(this, this.constructor);
  }
}

export class NotFoundDomainException extends DomainException {
  constructor(message: string, code: string = 'NOT_FOUND') {
    super(message, code, 404);
  }
}

export class BadRequestDomainException extends DomainException {
  constructor(message: string, code: string = 'BAD_REQUEST') {
    super(message, code, 400);
  }
}

export class UnauthorizedDomainException extends DomainException {
  constructor(message: string, code: string = 'UNAUTHORIZED') {
    super(message, code, 401);
  }
}
