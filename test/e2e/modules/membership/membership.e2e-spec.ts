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

describe('Membership (e2e)', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let token: string;

  const createMemberPayload = (overrides: Record<string, string> = {}) => ({
    firstName: 'Ana',
    lastName: 'García',
    email: 'ana@example.com',
    ...overrides,
  });

  const createPlanPayload = (overrides: Record<string, unknown> = {}) => ({
    name: 'Mensual',
    price: 49.99,
    durationDays: 30,
    ...overrides,
  });

  const createMember = async (
    overrides: Record<string, string> = {},
  ): Promise<string> => {
    const res = await request(app.getHttpServer())
      .post('/api/members')
      .set('Authorization', `Bearer ${token}`)
      .send(createMemberPayload(overrides))
      .expect(201);
    return res.body.id as string;
  };

  const createPlan = async (
    overrides: Record<string, unknown> = {},
  ): Promise<{ id: string; price: string }> => {
    const res = await request(app.getHttpServer())
      .post('/api/membership-plans')
      .set('Authorization', `Bearer ${token}`)
      .send(createPlanPayload(overrides))
      .expect(201);
    return { id: res.body.id, price: res.body.price };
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

  describe('POST /api/memberships', () => {
    it('creates a membership snapshotting price and plan name', async () => {
      const memberId = await createMember();
      const plan = await createPlan();

      const res = await request(app.getHttpServer())
        .post('/api/memberships')
        .set('Authorization', `Bearer ${token}`)
        .send({
          memberUuid: memberId,
          planUuid: plan.id,
          startDate: '2026-05-29',
        })
        .expect(201);

      expect(res.body).toMatchObject({
        id: expect.any(String),
        memberUuid: memberId,
        planUuid: plan.id,
        planNameSnapshot: 'Mensual',
        priceSnapshot: '49.99',
        durationDaysSnapshot: 30,
        startDate: '2026-05-29',
        endDate: '2026-06-28',
        status: 'active',
      });
    });

    it('keeps the original price snapshot when the plan price changes afterwards', async () => {
      const memberId = await createMember();
      const plan = await createPlan();

      const created = await request(app.getHttpServer())
        .post('/api/memberships')
        .set('Authorization', `Bearer ${token}`)
        .send({ memberUuid: memberId, planUuid: plan.id })
        .expect(201);
      expect(created.body.priceSnapshot).toBe('49.99');

      await request(app.getHttpServer())
        .patch(`/api/membership-plans/${plan.id}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ price: 99.99 })
        .expect(200);

      const fetched = await request(app.getHttpServer())
        .get(`/api/memberships/${created.body.id}`)
        .set('Authorization', `Bearer ${token}`)
        .expect(200);
      expect(fetched.body.priceSnapshot).toBe('49.99');
      expect(fetched.body.planNameSnapshot).toBe('Mensual');
    });

    it('returns 404 when the member does not exist', async () => {
      const plan = await createPlan();

      await request(app.getHttpServer())
        .post('/api/memberships')
        .set('Authorization', `Bearer ${token}`)
        .send({
          memberUuid: '00000000-0000-0000-0000-000000000000',
          planUuid: plan.id,
        })
        .expect(404);
    });

    it('returns 404 when the plan does not exist', async () => {
      const memberId = await createMember();

      await request(app.getHttpServer())
        .post('/api/memberships')
        .set('Authorization', `Bearer ${token}`)
        .send({
          memberUuid: memberId,
          planUuid: '00000000-0000-0000-0000-000000000000',
        })
        .expect(404);
    });

    it('returns 400 when the plan is inactive', async () => {
      const memberId = await createMember();
      const plan = await createPlan();
      await request(app.getHttpServer())
        .patch(`/api/membership-plans/${plan.id}/deactivate`)
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      await request(app.getHttpServer())
        .post('/api/memberships')
        .set('Authorization', `Bearer ${token}`)
        .send({ memberUuid: memberId, planUuid: plan.id })
        .expect(400);
    });
  });

  describe('GET /api/memberships', () => {
    it('filters by memberUuid', async () => {
      const memberA = await createMember({ email: 'a@example.com' });
      const memberB = await createMember({ email: 'b@example.com' });
      const plan = await createPlan();

      await request(app.getHttpServer())
        .post('/api/memberships')
        .set('Authorization', `Bearer ${token}`)
        .send({ memberUuid: memberA, planUuid: plan.id })
        .expect(201);
      await request(app.getHttpServer())
        .post('/api/memberships')
        .set('Authorization', `Bearer ${token}`)
        .send({ memberUuid: memberB, planUuid: plan.id })
        .expect(201);

      const res = await request(app.getHttpServer())
        .get(`/api/memberships?memberUuid=${memberA}`)
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(res.body.data).toHaveLength(1);
      expect(res.body.data[0].memberUuid).toBe(memberA);
    });
  });

  describe('Lifecycle transitions', () => {
    const setupMembership = async (): Promise<string> => {
      const memberId = await createMember();
      const plan = await createPlan();
      const res = await request(app.getHttpServer())
        .post('/api/memberships')
        .set('Authorization', `Bearer ${token}`)
        .send({ memberUuid: memberId, planUuid: plan.id })
        .expect(201);
      return res.body.id as string;
    };

    it('freezes an active membership and rejects a second freeze', async () => {
      const id = await setupMembership();

      const frozen = await request(app.getHttpServer())
        .patch(`/api/memberships/${id}/freeze`)
        .set('Authorization', `Bearer ${token}`)
        .expect(200);
      expect(frozen.body.status).toBe('frozen');

      await request(app.getHttpServer())
        .patch(`/api/memberships/${id}/freeze`)
        .set('Authorization', `Bearer ${token}`)
        .expect(400);
    });

    it('unfreezes a frozen membership', async () => {
      const id = await setupMembership();
      await request(app.getHttpServer())
        .patch(`/api/memberships/${id}/freeze`)
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      const unfrozen = await request(app.getHttpServer())
        .patch(`/api/memberships/${id}/unfreeze`)
        .set('Authorization', `Bearer ${token}`)
        .expect(200);
      expect(unfrozen.body.status).toBe('active');
    });

    it('cancels a membership and rejects a second cancel', async () => {
      const id = await setupMembership();

      const cancelled = await request(app.getHttpServer())
        .patch(`/api/memberships/${id}/cancel`)
        .set('Authorization', `Bearer ${token}`)
        .expect(200);
      expect(cancelled.body.status).toBe('cancelled');

      await request(app.getHttpServer())
        .patch(`/api/memberships/${id}/cancel`)
        .set('Authorization', `Bearer ${token}`)
        .expect(400);
    });
  });

  describe('Authentication', () => {
    it('returns 401 without a token', async () => {
      await request(app.getHttpServer()).get('/api/memberships').expect(401);
    });
  });
});
