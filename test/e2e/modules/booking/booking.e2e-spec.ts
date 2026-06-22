import { INestApplication } from '@nestjs/common';
import { getDataSourceToken } from '@nestjs/typeorm';
import request from 'supertest';
import { DataSource } from 'typeorm';
import {
  ADMIN_EMAIL,
  ADMIN_PASSWORD,
  seedAdmin,
  truncateAll,
} from '../../database';
import { createTestApp } from '../../test-app';

describe('Booking (e2e)', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let token: string;

  const auth = () => ({ Authorization: `Bearer ${token}` });

  const createClass = async (capacity = 20): Promise<string> => {
    const disciplineRes = await request(app.getHttpServer())
      .post('/api/disciplines')
      .set(auth())
      .send({ name: `Danza-${capacity}-${Date.now()}` })
      .expect(201);
    const disciplineId = disciplineRes.body.id as string;

    const instructorRes = await request(app.getHttpServer())
      .post('/api/instructors')
      .set(auth())
      .send({ name: 'Laura Pérez', specialtyUuids: [disciplineId] })
      .expect(201);

    const res = await request(app.getHttpServer())
      .post('/api/gym-classes')
      .set(auth())
      .send({
        name: `Danza ${capacity}-${Date.now()}`,
        disciplineUuid: disciplineId,
        instructorUuid: instructorRes.body.id,
        capacity,
        durationMinutes: 60,
      })
      .expect(201);
    return res.body.id as string;
  };

  const createSession = async (classId: string): Promise<string> => {
    const res = await request(app.getHttpServer())
      .post('/api/class-sessions')
      .set(auth())
      .send({ classUuid: classId, startsAt: '2099-06-10T18:00:00.000Z' })
      .expect(201);
    return res.body.id as string;
  };

  const createMemberWithMembership = async (email: string): Promise<string> => {
    const memberRes = await request(app.getHttpServer())
      .post('/api/members')
      .set(auth())
      .send({ firstName: 'Ana', lastName: 'García', email })
      .expect(201);
    const memberId = memberRes.body.id as string;

    const planRes = await request(app.getHttpServer())
      .post('/api/membership-plans')
      .set(auth())
      .send({ name: `Plan-${email}`, price: 49.99, durationDays: 30 })
      .expect(201);

    await request(app.getHttpServer())
      .post('/api/memberships')
      .set(auth())
      .send({ memberUuid: memberId, planUuid: planRes.body.id })
      .expect(201);

    return memberId;
  };

  const book = (memberUuid: string, sessionUuid: string) =>
    request(app.getHttpServer())
      .post('/api/bookings')
      .set(auth())
      .send({ memberUuid, sessionUuid });

  const waitForBookingStatus = async (
    bookingId: string,
    expected: string,
    attempts = 30,
  ): Promise<void> => {
    for (let i = 0; i < attempts; i += 1) {
      const res = await request(app.getHttpServer())
        .get(`/api/bookings/${bookingId}`)
        .set(auth());
      if (res.body.status === expected) return;
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    throw new Error(`booking ${bookingId} never reached status ${expected}`);
  };

  beforeAll(async () => {
    app = await createTestApp();
    dataSource = app.get<DataSource>(getDataSourceToken());
  });

  beforeEach(async () => {
    await truncateAll(dataSource);
    await seedAdmin(dataSource);
    const loginRes = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD });
    token = loginRes.body.accessToken as string;
  });

  afterAll(async () => {
    await app.close();
  });

  it('books a seat for a member with an active membership', async () => {
    const sessionId = await createSession(await createClass());
    const memberId = await createMemberWithMembership('ana@example.com');

    const res = await book(memberId, sessionId).expect(201);

    expect(res.body).toMatchObject({
      id: expect.any(String),
      memberUuid: memberId,
      sessionUuid: sessionId,
      status: 'booked',
    });
  });

  it('returns 400 when the member has no active membership', async () => {
    const sessionId = await createSession(await createClass());
    const memberRes = await request(app.getHttpServer())
      .post('/api/members')
      .set(auth())
      .send({ firstName: 'Sin', lastName: 'Membresía', email: 'sin@x.com' })
      .expect(201);

    await book(memberRes.body.id, sessionId).expect(400);
  });

  it('returns 404 when the session does not exist', async () => {
    const memberId = await createMemberWithMembership('ana@example.com');

    await book(memberId, '00000000-0000-0000-0000-000000000000').expect(404);
  });

  it('rejects a duplicated active booking', async () => {
    const sessionId = await createSession(await createClass());
    const memberId = await createMemberWithMembership('ana@example.com');

    await book(memberId, sessionId).expect(201);
    await book(memberId, sessionId).expect(400);
  });

  it('rejects booking when the session is at full capacity', async () => {
    const sessionId = await createSession(await createClass(1));
    const memberA = await createMemberWithMembership('a@example.com');
    const memberB = await createMemberWithMembership('b@example.com');

    await book(memberA, sessionId).expect(201);
    await book(memberB, sessionId).expect(400);
  });

  it('cancels a booking', async () => {
    const sessionId = await createSession(await createClass());
    const memberId = await createMemberWithMembership('ana@example.com');
    const created = await book(memberId, sessionId).expect(201);

    const cancelled = await request(app.getHttpServer())
      .patch(`/api/bookings/${created.body.id}/cancel`)
      .set(auth())
      .expect(200);
    expect(cancelled.body.status).toBe('cancelled');
  });

  it('cancels every booking when its session is cancelled (event cascade)', async () => {
    const classId = await createClass();
    const sessionId = await createSession(classId);
    const memberId = await createMemberWithMembership('ana@example.com');
    const created = await book(memberId, sessionId).expect(201);

    await request(app.getHttpServer())
      .patch(`/api/class-sessions/${sessionId}/cancel`)
      .set(auth())
      .expect(200);

    await waitForBookingStatus(created.body.id, 'cancelled');
  });

  it('returns 401 without a token', async () => {
    await request(app.getHttpServer()).get('/api/bookings').expect(401);
  });
});
