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

describe('Discipline (e2e)', () => {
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

  it('creates an active discipline', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/disciplines')
      .set(auth())
      .send({ name: 'Danza' })
      .expect(201);

    expect(res.body).toMatchObject({
      id: expect.any(String),
      name: 'Danza',
      status: 'active',
    });
  });

  it('rejects a duplicated name', async () => {
    await createDiscipline('Danza');
    await request(app.getHttpServer())
      .post('/api/disciplines')
      .set(auth())
      .send({ name: 'Danza' })
      .expect(400);
  });

  it('deactivates a discipline', async () => {
    const id = await createDiscipline();
    const res = await request(app.getHttpServer())
      .patch(`/api/disciplines/${id}/deactivate`)
      .set(auth())
      .expect(200);
    expect(res.body.status).toBe('inactive');
  });

  it('returns 401 without a token', async () => {
    await request(app.getHttpServer()).get('/api/disciplines').expect(401);
  });
});
