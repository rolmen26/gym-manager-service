import { Inject, Injectable } from '@nestjs/common';
import {
  NotFoundDomainException,
  BadRequestDomainException,
} from '../../../shared/exceptions/domain.exception';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { ClassSessionServiceInterface } from '../contracts/class-session-service.interface';
import { ClassSessionQueryDto } from '../dto/class-session-query.dto';
import { ClassSessionResponseDto } from '../dto/class-session-response.dto';
import { CreateClassSessionDto } from '../dto/create-class-session.dto';
import { CreateRecurringSessionsDto } from '../dto/create-recurring-sessions.dto';
import { ClassSession } from '../entities/class-session.entity';
import { GymClass } from '../entities/gym-class.entity';
import { ClassSessionStatus } from '../enums/class-session-status.enum';
import { GymClassStatus } from '../enums/gym-class-status.enum';
import { ClassSessionCancelledEvent } from '../events/class-session-cancelled.event';
import { ClassSessionCreatedEvent } from '../events/class-session-created.event';
import {
  CLASS_SESSION_REPOSITORY,
  type ClassSessionRepositoryInterface,
} from '../repositories/class-session-repository.interface';
import {
  GYM_CLASS_REPOSITORY,
  type GymClassRepositoryInterface,
} from '../repositories/gym-class-repository.interface';
import { PaginatedResponseDto } from '../../../shared/dto/paginated-response.dto';

@Injectable()
export class ClassSessionService implements ClassSessionServiceInterface {
  constructor(
    @Inject(CLASS_SESSION_REPOSITORY)
    private readonly sessionRepository: ClassSessionRepositoryInterface,
    @Inject(GYM_CLASS_REPOSITORY)
    private readonly gymClassRepository: GymClassRepositoryInterface,
    private readonly eventEmitter: EventEmitter2,
    @InjectDataSource() private readonly dataSource: DataSource,
  ) {}

  async create(dto: CreateClassSessionDto): Promise<ClassSessionResponseDto> {
    const gymClass = await this.getActiveClassOrFail(dto.classUuid);
    const startsAt = new Date(dto.startsAt);
    this.ensureFuture(startsAt);

    const session = this.buildSession(gymClass, startsAt);
    const saved = await this.sessionRepository.save(session);
    this.emitCreated(saved);

    return ClassSessionResponseDto.fromEntity(saved);
  }

  async createRecurring(
    dto: CreateRecurringSessionsDto,
  ): Promise<ClassSessionResponseDto[]> {
    const gymClass = await this.getActiveClassOrFail(dto.classUuid);

    const startDates = this.expandRecurrence(
      dto.startDate,
      dto.endDate,
      dto.time,
      dto.daysOfWeek,
    ).filter((date) => date.getTime() > Date.now());

    if (startDates.length === 0) {
      throw new BadRequestDomainException(
        'No future sessions match the given recurrence',
      );
    }

    const sessions = startDates.map((startsAt) =>
      this.buildSession(gymClass, startsAt),
    );
    const saved = await this.dataSource.transaction((manager) =>
      manager.save(ClassSession, sessions),
    );
    saved.forEach((session) => this.emitCreated(session));

    return saved.map((session) => ClassSessionResponseDto.fromEntity(session));
  }

  async findByUuid(uuid: string): Promise<ClassSessionResponseDto> {
    const session = await this.getOrFail(uuid);
    return ClassSessionResponseDto.fromEntity(session);
  }

  async findAll(
    query: ClassSessionQueryDto,
  ): Promise<PaginatedResponseDto<ClassSessionResponseDto>> {
    const [sessions, total] = await this.sessionRepository.findPaginated(
      query.page,
      query.limit,
      query.classUuid,
    );
    const data = sessions.map((s) => ClassSessionResponseDto.fromEntity(s));
    return PaginatedResponseDto.from(data, total, query.page, query.limit);
  }

  async cancel(uuid: string): Promise<ClassSessionResponseDto> {
    const session = await this.getOrFail(uuid);
    if (session.status !== ClassSessionStatus.Scheduled) {
      throw new BadRequestDomainException(
        'Only scheduled sessions can be cancelled',
      );
    }

    session.status = ClassSessionStatus.Cancelled;
    const saved = await this.sessionRepository.save(session);

    this.eventEmitter.emit(
      ClassSessionCancelledEvent.eventName,
      new ClassSessionCancelledEvent(saved.uuid, saved.classUuid),
    );

    return ClassSessionResponseDto.fromEntity(saved);
  }

  private buildSession(gymClass: GymClass, startsAt: Date): ClassSession {
    const session = new ClassSession();
    session.classUuid = gymClass.uuid;
    session.classNameSnapshot = gymClass.name;
    session.instructorNameSnapshot = gymClass.instructorNameSnapshot;
    session.capacitySnapshot = gymClass.capacity;
    session.startsAt = startsAt;
    session.endsAt = this.addMinutes(startsAt, gymClass.durationMinutes);
    session.status = ClassSessionStatus.Scheduled;
    return session;
  }

  private emitCreated(session: ClassSession): void {
    this.eventEmitter.emit(
      ClassSessionCreatedEvent.eventName,
      new ClassSessionCreatedEvent(
        session.uuid,
        session.classUuid,
        session.startsAt,
      ),
    );
  }

  private async getActiveClassOrFail(uuid: string): Promise<GymClass> {
    const gymClass = await this.gymClassRepository.findByUuid(uuid);
    if (!gymClass) {
      throw new NotFoundDomainException(
        `Gym class with uuid ${uuid} not found`,
      );
    }
    if (gymClass.status !== GymClassStatus.Active) {
      throw new BadRequestDomainException('Gym class is not active');
    }
    return gymClass;
  }

  private async getOrFail(uuid: string): Promise<ClassSession> {
    const session = await this.sessionRepository.findByUuid(uuid);
    if (!session) {
      throw new NotFoundDomainException(
        `Class session with uuid ${uuid} not found`,
      );
    }
    return session;
  }

  private ensureFuture(startsAt: Date): void {
    if (startsAt.getTime() <= Date.now()) {
      throw new BadRequestDomainException('Session must start in the future');
    }
  }

  private expandRecurrence(
    startDate: string,
    endDate: string,
    time: string,
    daysOfWeek: number[],
  ): Date[] {
    const start = new Date(`${startDate}T00:00:00.000Z`);
    const end = new Date(`${endDate}T00:00:00.000Z`);
    if (start.getTime() > end.getTime()) {
      throw new BadRequestDomainException(
        'startDate must be on or before endDate',
      );
    }

    const days = new Set(daysOfWeek);
    const sessions: Date[] = [];
    const cursor = new Date(start);
    while (cursor.getTime() <= end.getTime()) {
      if (days.has(cursor.getUTCDay())) {
        const dateStr = cursor.toISOString().slice(0, 10);
        sessions.push(new Date(`${dateStr}T${time}:00.000Z`));
      }
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
    return sessions;
  }

  private addMinutes(date: Date, minutes: number): Date {
    return new Date(date.getTime() + minutes * 60000);
  }
}
