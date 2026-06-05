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

describe('ClassSession (e2e)', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let token: string;

  const auth = () => ({ Authorization: `Bearer ${token}` });

  const createClass = async (): Promise<string> => {
    const disciplineRes = await request(app.getHttpServer())
      .post('/api/disciplines')
      .set(auth())
      .send({ name: 'Danza' })
      .expect(201);
    const disciplineId = disciplineRes.body.id as string;

    const instructorRes = await request(app.getHttpServer())
      .post('/api/instructors')
      .set(auth())
      .send({ name: 'Laura Pérez', specialtyUuids: [disciplineId] })
      .expect(201);

    const classRes = await request(app.getHttpServer())
      .post('/api/gym-classes')
      .set(auth())
      .send({
        name: 'Danza Árabe',
        disciplineUuid: disciplineId,
        instructorUuid: instructorRes.body.id,
        capacity: 20,
        durationMinutes: 60,
      })
      .expect(201);
    return classRes.body.id as string;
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

  it('schedules a single future session snapshotting the class', async () => {
    const classId = await createClass();

    const res = await request(app.getHttpServer())
      .post('/api/class-sessions')
      .set(auth())
      .send({ classUuid: classId, startsAt: '2099-06-10T18:00:00.000Z' })
      .expect(201);

    expect(res.body).toMatchObject({
      id: expect.any(String),
      classUuid: classId,
      classNameSnapshot: 'Danza Árabe',
      instructorNameSnapshot: 'Laura Pérez',
      capacitySnapshot: 20,
      status: 'scheduled',
    });
    expect(new Date(res.body.endsAt).toISOString()).toBe(
      '2099-06-10T19:00:00.000Z',
    );
  });

  it('rejects scheduling a session in the past', async () => {
    const classId = await createClass();

    await request(app.getHttpServer())
      .post('/api/class-sessions')
      .set(auth())
      .send({ classUuid: classId, startsAt: '2000-01-01T10:00:00.000Z' })
      .expect(400);
  });

  it('generates recurring sessions in a range', async () => {
    const classId = await createClass();

    const res = await request(app.getHttpServer())
      .post('/api/class-sessions/recurring')
      .set(auth())
      .send({
        classUuid: classId,
        time: '18:00',
        daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
        startDate: '2099-06-01',
        endDate: '2099-06-03',
      })
      .expect(201);

    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body).toHaveLength(3);
  });

  it('cancels a scheduled session', async () => {
    const classId = await createClass();
    const created = await request(app.getHttpServer())
      .post('/api/class-sessions')
      .set(auth())
      .send({ classUuid: classId, startsAt: '2099-06-10T18:00:00.000Z' })
      .expect(201);

    const cancelled = await request(app.getHttpServer())
      .patch(`/api/class-sessions/${created.body.id}/cancel`)
      .set(auth())
      .expect(200);
    expect(cancelled.body.status).toBe('cancelled');

    await request(app.getHttpServer())
      .patch(`/api/class-sessions/${created.body.id}/cancel`)
      .set(auth())
      .expect(400);
  });
});
