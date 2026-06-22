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

describe('Instructor (e2e)', () => {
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
    overrides: Record<string, unknown> = {},
  ): Promise<string> => {
    const res = await request(app.getHttpServer())
      .post('/api/instructors')
      .set(auth())
      .send({ name: 'Laura Pérez', ...overrides })
      .expect(201);
    return res.body.id as string;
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

  it('creates an instructor with its specialties', async () => {
    const danza = await createDiscipline('Danza');
    const kungfu = await createDiscipline('Kung-fu');

    const res = await request(app.getHttpServer())
      .post('/api/instructors')
      .set(auth())
      .send({ name: 'Laura Pérez', specialtyUuids: [danza, kungfu] })
      .expect(201);

    expect(res.body).toMatchObject({
      id: expect.any(String),
      name: 'Laura Pérez',
      status: 'active',
    });
    expect(res.body.specialtyUuids).toEqual([danza, kungfu]);
  });

  it('creates an instructor with no specialties', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/instructors')
      .set(auth())
      .send({ name: 'Sin Especialidad' })
      .expect(201);
    expect(res.body.specialtyUuids).toEqual([]);
  });

  it('returns 400 when a specialty discipline does not exist', async () => {
    await request(app.getHttpServer())
      .post('/api/instructors')
      .set(auth())
      .send({
        name: 'Laura Pérez',
        specialtyUuids: ['00000000-0000-0000-0000-000000000000'],
      })
      .expect(400);
  });

  it('returns 400 when a specialty discipline is inactive', async () => {
    const danza = await createDiscipline('Danza');
    await request(app.getHttpServer())
      .patch(`/api/disciplines/${danza}/deactivate`)
      .set(auth())
      .expect(200);

    await request(app.getHttpServer())
      .post('/api/instructors')
      .set(auth())
      .send({ name: 'Laura Pérez', specialtyUuids: [danza] })
      .expect(400);
  });

  it('deactivates and reactivates an instructor', async () => {
    const id = await createInstructor();

    const off = await request(app.getHttpServer())
      .patch(`/api/instructors/${id}/deactivate`)
      .set(auth())
      .expect(200);
    expect(off.body.status).toBe('inactive');

    const on = await request(app.getHttpServer())
      .patch(`/api/instructors/${id}/activate`)
      .set(auth())
      .expect(200);
    expect(on.body.status).toBe('active');
  });

  it('soft deletes an instructor', async () => {
    const id = await createInstructor();

    await request(app.getHttpServer())
      .delete(`/api/instructors/${id}`)
      .set(auth())
      .expect(204);

    await request(app.getHttpServer())
      .get(`/api/instructors/${id}`)
      .set(auth())
      .expect(404);
  });

  it('returns 401 without a token', async () => {
    await request(app.getHttpServer()).get('/api/instructors').expect(401);
  });
});
