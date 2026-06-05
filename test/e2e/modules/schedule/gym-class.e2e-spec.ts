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

describe('GymClass (e2e)', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let token: string;

  const auth = () => ({ Authorization: `Bearer ${token}` });

  const createDiscipline = async (name = 'Danza'): Promise<string> => {
    const res = await request(app.getHttpServer())
      .post('/api/disciplines')
      .set(auth())
      .send({ name })
      .expect(201);
    return res.body.id as string;
  };

  const createInstructor = async (
    specialtyUuids: string[] = [],
  ): Promise<string> => {
    const res = await request(app.getHttpServer())
      .post('/api/instructors')
      .set(auth())
      .send({ name: 'Laura Pérez', specialtyUuids })
      .expect(201);
    return res.body.id as string;
  };

  const classPayload = (
    disciplineUuid: string,
    instructorUuid: string,
    overrides: Record<string, unknown> = {},
  ) => ({
    name: 'Danza Árabe',
    disciplineUuid,
    instructorUuid,
    capacity: 20,
    durationMinutes: 60,
    ...overrides,
  });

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

  it('creates a class snapshotting discipline and instructor names', async () => {
    const danza = await createDiscipline('Danza');
    const instructorId = await createInstructor([danza]);

    const res = await request(app.getHttpServer())
      .post('/api/gym-classes')
      .set(auth())
      .send(classPayload(danza, instructorId))
      .expect(201);

    expect(res.body).toMatchObject({
      id: expect.any(String),
      name: 'Danza Árabe',
      disciplineUuid: danza,
      disciplineNameSnapshot: 'Danza',
      instructorUuid: instructorId,
      instructorNameSnapshot: 'Laura Pérez',
      capacity: 20,
      durationMinutes: 60,
      status: 'active',
    });
  });

  it('returns 404 when the discipline does not exist', async () => {
    const danza = await createDiscipline('Danza');
    const instructorId = await createInstructor([danza]);

    await request(app.getHttpServer())
      .post('/api/gym-classes')
      .set(auth())
      .send(
        classPayload('00000000-0000-0000-0000-000000000000', instructorId),
      )
      .expect(404);
  });

  it('returns 404 when the instructor does not exist', async () => {
    const danza = await createDiscipline('Danza');

    await request(app.getHttpServer())
      .post('/api/gym-classes')
      .set(auth())
      .send(classPayload(danza, '00000000-0000-0000-0000-000000000000'))
      .expect(404);
  });

  it('returns 400 when the instructor does not teach the discipline', async () => {
    const danza = await createDiscipline('Danza');
    const kungfu = await createDiscipline('Kung-fu');
    const instructorId = await createInstructor([kungfu]); // no enseña danza

    await request(app.getHttpServer())
      .post('/api/gym-classes')
      .set(auth())
      .send(classPayload(danza, instructorId))
      .expect(400);
  });

  it('returns 400 when the instructor is inactive', async () => {
    const danza = await createDiscipline('Danza');
    const instructorId = await createInstructor([danza]);
    await request(app.getHttpServer())
      .patch(`/api/instructors/${instructorId}/deactivate`)
      .set(auth())
      .expect(200);

    await request(app.getHttpServer())
      .post('/api/gym-classes')
      .set(auth())
      .send(classPayload(danza, instructorId))
      .expect(400);
  });

  it('rejects a duplicated class name', async () => {
    const danza = await createDiscipline('Danza');
    const instructorId = await createInstructor([danza]);
    await request(app.getHttpServer())
      .post('/api/gym-classes')
      .set(auth())
      .send(classPayload(danza, instructorId))
      .expect(201);

    await request(app.getHttpServer())
      .post('/api/gym-classes')
      .set(auth())
      .send(classPayload(danza, instructorId))
      .expect(400);
  });
});
