import { Inject, Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import {
  BOOKING_SERVICE,
  type BookingServiceInterface,
} from '../contracts/booking-service.interface';

// Payload de 'class-session.cancelled' emitido por el módulo Schedule.
// Se tipa de forma estructural para no importar clases concretas de otro módulo.
interface ClassSessionCancelledPayload {
  sessionUuid: string;
  classUuid: string;
}

@Injectable()
export class ClassSessionCancelledListener {
  constructor(
    @Inject(BOOKING_SERVICE)
    private readonly bookingService: BookingServiceInterface,
  ) {}

  @OnEvent('class-session.cancelled')
  async handle(event: ClassSessionCancelledPayload): Promise<void> {
    await this.bookingService.cancelForSession(event.sessionUuid);
  }
}
