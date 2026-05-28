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

describe('Member (e2e)', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let token: string;

  const createMember = (overrides: Record<string, string> = {}) => ({
    firstName: 'Ana',
    lastName: 'García',
    email: 'ana@example.com',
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

  describe('Authentication', () => {
    it('returns 401 when listing without a token', async () => {
      await request(app.getHttpServer()).get('/api/members').expect(401);
    });

    it('returns 401 when creating without a token', async () => {
      await request(app.getHttpServer())
        .post('/api/members')
        .send(createMember())
        .expect(401);
    });
  });

  describe('POST /api/members', () => {
    it('creates a member and returns the DTO with uuid as id', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/members')
        .set('Authorization', `Bearer ${token}`)
        .send(createMember())
        .expect(201);

      expect(res.body).toMatchObject({
        id: expect.any(String),
        firstName: 'Ana',
        lastName: 'García',
        email: 'ana@example.com',
        status: 'active',
      });
      expect(res.body.id).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
      );
    });

    it('returns 400 when the email is already in use', async () => {
      await request(app.getHttpServer())
        .post('/api/members')
        .set('Authorization', `Bearer ${token}`)
        .send(createMember())
        .expect(201);

      await request(app.getHttpServer())
        .post('/api/members')
        .set('Authorization', `Bearer ${token}`)
        .send(createMember({ firstName: 'Otra' }))
        .expect(400);
    });

    it('returns 400 when required fields are missing', async () => {
      await request(app.getHttpServer())
        .post('/api/members')
        .set('Authorization', `Bearer ${token}`)
        .send({ firstName: 'Ana' })
        .expect(400);
    });

    it('returns 400 when unknown fields are sent', async () => {
      await request(app.getHttpServer())
        .post('/api/members')
        .set('Authorization', `Bearer ${token}`)
        .send({ ...createMember(), age: 25 })
        .expect(400);
    });
  });

  describe('GET /api/members', () => {
    it('returns a paginated list ordered by creation desc', async () => {
      await request(app.getHttpServer())
        .post('/api/members')
        .set('Authorization', `Bearer ${token}`)
        .send(createMember({ email: 'a@example.com' }));
      await request(app.getHttpServer())
        .post('/api/members')
        .set('Authorization', `Bearer ${token}`)
        .send(createMember({ email: 'b@example.com' }));

      const res = await request(app.getHttpServer())
        .get('/api/members?page=1&limit=10')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(res.body.data).toHaveLength(2);
      expect(res.body.meta).toEqual({
        total: 2,
        page: 1,
        limit: 10,
        pageCount: 1,
      });
      expect(res.body.data[0].email).toBe('b@example.com');
    });
  });

  describe('GET /api/members/:uuid', () => {
    it('returns the member when found', async () => {
      const created = await request(app.getHttpServer())
        .post('/api/members')
        .set('Authorization', `Bearer ${token}`)
        .send(createMember());

      const res = await request(app.getHttpServer())
        .get(`/api/members/${created.body.id}`)
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(res.body.id).toBe(created.body.id);
    });

    it('returns 404 when the uuid does not exist', async () => {
      await request(app.getHttpServer())
        .get('/api/members/00000000-0000-0000-0000-000000000000')
        .set('Authorization', `Bearer ${token}`)
        .expect(404);
    });

    it('returns 400 when the uuid is malformed', async () => {
      await request(app.getHttpServer())
        .get('/api/members/not-a-uuid')
        .set('Authorization', `Bearer ${token}`)
        .expect(400);
    });
  });

  describe('PATCH /api/members/:uuid', () => {
    it('updates the member partially', async () => {
      const created = await request(app.getHttpServer())
        .post('/api/members')
        .set('Authorization', `Bearer ${token}`)
        .send(createMember());

      const res = await request(app.getHttpServer())
        .patch(`/api/members/${created.body.id}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ firstName: 'Ana María' })
        .expect(200);

      expect(res.body.firstName).toBe('Ana María');
      expect(res.body.lastName).toBe('García');
    });
  });

  describe('PATCH /api/members/:uuid/activate and /deactivate', () => {
    it('toggles status active → inactive → active', async () => {
      const created = await request(app.getHttpServer())
        .post('/api/members')
        .set('Authorization', `Bearer ${token}`)
        .send(createMember());

      const deactivated = await request(app.getHttpServer())
        .patch(`/api/members/${created.body.id}/deactivate`)
        .set('Authorization', `Bearer ${token}`)
        .expect(200);
      expect(deactivated.body.status).toBe('inactive');

      const reactivated = await request(app.getHttpServer())
        .patch(`/api/members/${created.body.id}/activate`)
        .set('Authorization', `Bearer ${token}`)
        .expect(200);
      expect(reactivated.body.status).toBe('active');
    });
  });

  describe('DELETE /api/members/:uuid', () => {
    it('soft-deletes the member and a subsequent GET returns 404', async () => {
      const created = await request(app.getHttpServer())
        .post('/api/members')
        .set('Authorization', `Bearer ${token}`)
        .send(createMember());

      await request(app.getHttpServer())
        .delete(`/api/members/${created.body.id}`)
        .set('Authorization', `Bearer ${token}`)
        .expect(204);

      await request(app.getHttpServer())
        .get(`/api/members/${created.body.id}`)
        .set('Authorization', `Bearer ${token}`)
        .expect(404);
    });
  });
});
