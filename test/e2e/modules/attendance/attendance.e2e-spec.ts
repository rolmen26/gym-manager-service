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

describe('Attendance (e2e)', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let token: string;

  const createMember = async (
    overrides: Record<string, string> = {},
  ): Promise<string> => {
    const res = await request(app.getHttpServer())
      .post('/api/members')
      .set('Authorization', `Bearer ${token}`)
      .send({
        firstName: 'Ana',
        lastName: 'García',
        email: 'ana@example.com',
        ...overrides,
      })
      .expect(201);
    return res.body.id as string;
  };

  const createPlan = async (): Promise<string> => {
    const res = await request(app.getHttpServer())
      .post('/api/membership-plans')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Mensual', price: 49.99, durationDays: 30 })
      .expect(201);
    return res.body.id as string;
  };

  const giveActiveMembership = async (memberUuid: string): Promise<string> => {
    const planId = await createPlan();
    const res = await request(app.getHttpServer())
      .post('/api/memberships')
      .set('Authorization', `Bearer ${token}`)
      .send({ memberUuid, planUuid: planId })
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

  describe('POST /api/attendances/check-in', () => {
    it('creates an attendance when the member has an active membership', async () => {
      const memberId = await createMember();
      await giveActiveMembership(memberId);

      const res = await request(app.getHttpServer())
        .post('/api/attendances/check-in')
        .set('Authorization', `Bearer ${token}`)
        .send({ memberUuid: memberId })
        .expect(201);

      expect(res.body).toMatchObject({
        id: expect.any(String),
        memberUuid: memberId,
        status: 'checked_in',
        checkOutAt: null,
        durationMinutes: null,
      });
      expect(res.body.id).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
      );
    });

    it('returns 404 when the member does not exist', async () => {
      await request(app.getHttpServer())
        .post('/api/attendances/check-in')
        .set('Authorization', `Bearer ${token}`)
        .send({ memberUuid: '00000000-0000-0000-0000-000000000000' })
        .expect(404);
    });

    it('returns 400 when the member has no active membership', async () => {
      const memberId = await createMember();

      await request(app.getHttpServer())
        .post('/api/attendances/check-in')
        .set('Authorization', `Bearer ${token}`)
        .send({ memberUuid: memberId })
        .expect(400);
    });

    it('returns 400 when the membership is cancelled', async () => {
      const memberId = await createMember();
      const membershipId = await giveActiveMembership(memberId);
      await request(app.getHttpServer())
        .patch(`/api/memberships/${membershipId}/cancel`)
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      await request(app.getHttpServer())
        .post('/api/attendances/check-in')
        .set('Authorization', `Bearer ${token}`)
        .send({ memberUuid: memberId })
        .expect(400);
    });

    it('returns 400 when the membership is frozen', async () => {
      const memberId = await createMember();
      const membershipId = await giveActiveMembership(memberId);
      await request(app.getHttpServer())
        .patch(`/api/memberships/${membershipId}/freeze`)
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      await request(app.getHttpServer())
        .post('/api/attendances/check-in')
        .set('Authorization', `Bearer ${token}`)
        .send({ memberUuid: memberId })
        .expect(400);
    });

    it('returns 400 on a second check-in while the previous one is still open', async () => {
      const memberId = await createMember();
      await giveActiveMembership(memberId);

      await request(app.getHttpServer())
        .post('/api/attendances/check-in')
        .set('Authorization', `Bearer ${token}`)
        .send({ memberUuid: memberId })
        .expect(201);

      await request(app.getHttpServer())
        .post('/api/attendances/check-in')
        .set('Authorization', `Bearer ${token}`)
        .send({ memberUuid: memberId })
        .expect(400);
    });

    it('returns 401 without a token', async () => {
      await request(app.getHttpServer())
        .post('/api/attendances/check-in')
        .send({ memberUuid: '00000000-0000-0000-0000-000000000000' })
        .expect(401);
    });
  });

  describe('PATCH /api/attendances/:uuid/check-out', () => {
    it('checks out an open attendance and computes durationMinutes', async () => {
      const memberId = await createMember();
      await giveActiveMembership(memberId);
      const checkIn = await request(app.getHttpServer())
        .post('/api/attendances/check-in')
        .set('Authorization', `Bearer ${token}`)
        .send({ memberUuid: memberId })
        .expect(201);

      const res = await request(app.getHttpServer())
        .patch(`/api/attendances/${checkIn.body.id}/check-out`)
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(res.body.status).toBe('checked_out');
      expect(res.body.checkOutAt).not.toBeNull();
      expect(res.body.durationMinutes).toBeGreaterThanOrEqual(0);
    });

    it('allows a new check-in after the previous one is checked out', async () => {
      const memberId = await createMember();
      await giveActiveMembership(memberId);
      const first = await request(app.getHttpServer())
        .post('/api/attendances/check-in')
        .set('Authorization', `Bearer ${token}`)
        .send({ memberUuid: memberId })
        .expect(201);
      await request(app.getHttpServer())
        .patch(`/api/attendances/${first.body.id}/check-out`)
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      await request(app.getHttpServer())
        .post('/api/attendances/check-in')
        .set('Authorization', `Bearer ${token}`)
        .send({ memberUuid: memberId })
        .expect(201);
    });

    it('returns 400 when checking out an already-closed attendance', async () => {
      const memberId = await createMember();
      await giveActiveMembership(memberId);
      const checkIn = await request(app.getHttpServer())
        .post('/api/attendances/check-in')
        .set('Authorization', `Bearer ${token}`)
        .send({ memberUuid: memberId })
        .expect(201);
      await request(app.getHttpServer())
        .patch(`/api/attendances/${checkIn.body.id}/check-out`)
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      await request(app.getHttpServer())
        .patch(`/api/attendances/${checkIn.body.id}/check-out`)
        .set('Authorization', `Bearer ${token}`)
        .expect(400);
    });
  });

  describe('GET /api/attendances', () => {
    it('filters by memberUuid', async () => {
      const memberA = await createMember({ email: 'a@example.com' });
      const memberB = await createMember({ email: 'b@example.com' });
      await giveActiveMembership(memberA);
      const planB = await request(app.getHttpServer())
        .post('/api/membership-plans')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Anual', price: 499, durationDays: 365 })
        .expect(201);
      await request(app.getHttpServer())
        .post('/api/memberships')
        .set('Authorization', `Bearer ${token}`)
        .send({ memberUuid: memberB, planUuid: planB.body.id })
        .expect(201);

      await request(app.getHttpServer())
        .post('/api/attendances/check-in')
        .set('Authorization', `Bearer ${token}`)
        .send({ memberUuid: memberA })
        .expect(201);
      await request(app.getHttpServer())
        .post('/api/attendances/check-in')
        .set('Authorization', `Bearer ${token}`)
        .send({ memberUuid: memberB })
        .expect(201);

      const res = await request(app.getHttpServer())
        .get(`/api/attendances?memberUuid=${memberA}`)
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(res.body.data).toHaveLength(1);
      expect(res.body.data[0].memberUuid).toBe(memberA);
    });
  });
});
