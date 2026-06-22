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

describe('MembershipPlan (e2e)', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let token: string;

  const createPlan = (overrides: Record<string, unknown> = {}) => ({
    name: 'Mensual',
    description: 'Acceso ilimitado por 30 días',
    price: 49.99,
    durationDays: 30,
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

  describe('POST /api/membership-plans', () => {
    it('creates a plan and returns the DTO with uuid as id', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/membership-plans')
        .set('Authorization', `Bearer ${token}`)
        .send(createPlan())
        .expect(201);

      expect(res.body).toMatchObject({
        id: expect.any(String),
        name: 'Mensual',
        price: '49.99',
        durationDays: 30,
        status: 'active',
      });
      expect(res.body.id).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
      );
    });

    it('returns 400 when the name is already in use', async () => {
      await request(app.getHttpServer())
        .post('/api/membership-plans')
        .set('Authorization', `Bearer ${token}`)
        .send(createPlan())
        .expect(201);

      await request(app.getHttpServer())
        .post('/api/membership-plans')
        .set('Authorization', `Bearer ${token}`)
        .send(createPlan({ price: 59 }))
        .expect(400);
    });

    it('returns 400 when required fields are missing', async () => {
      await request(app.getHttpServer())
        .post('/api/membership-plans')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Sin precio' })
        .expect(400);
    });

    it('returns 401 without a token', async () => {
      await request(app.getHttpServer())
        .post('/api/membership-plans')
        .send(createPlan())
        .expect(401);
    });
  });

  describe('PATCH /api/membership-plans/:uuid', () => {
    it('updates price', async () => {
      const created = await request(app.getHttpServer())
        .post('/api/membership-plans')
        .set('Authorization', `Bearer ${token}`)
        .send(createPlan());

      const res = await request(app.getHttpServer())
        .patch(`/api/membership-plans/${created.body.id}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ price: 59.5 })
        .expect(200);

      expect(res.body.price).toBe('59.50');
    });
  });

  describe('PATCH /api/membership-plans/:uuid/deactivate and /activate', () => {
    it('toggles status active → inactive → active', async () => {
      const created = await request(app.getHttpServer())
        .post('/api/membership-plans')
        .set('Authorization', `Bearer ${token}`)
        .send(createPlan());

      const deactivated = await request(app.getHttpServer())
        .patch(`/api/membership-plans/${created.body.id}/deactivate`)
        .set('Authorization', `Bearer ${token}`)
        .expect(200);
      expect(deactivated.body.status).toBe('inactive');

      const reactivated = await request(app.getHttpServer())
        .patch(`/api/membership-plans/${created.body.id}/activate`)
        .set('Authorization', `Bearer ${token}`)
        .expect(200);
      expect(reactivated.body.status).toBe('active');
    });
  });

  describe('DELETE /api/membership-plans/:uuid', () => {
    it('soft-deletes and a subsequent GET returns 404', async () => {
      const created = await request(app.getHttpServer())
        .post('/api/membership-plans')
        .set('Authorization', `Bearer ${token}`)
        .send(createPlan());

      await request(app.getHttpServer())
        .delete(`/api/membership-plans/${created.body.id}`)
        .set('Authorization', `Bearer ${token}`)
        .expect(204);

      await request(app.getHttpServer())
        .get(`/api/membership-plans/${created.body.id}`)
        .set('Authorization', `Bearer ${token}`)
        .expect(404);
    });
  });
});
