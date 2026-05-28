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

describe('Dashboard (e2e)', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let token: string;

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

  it('returns 401 without a token', async () => {
    await request(app.getHttpServer())
      .get('/api/dashboard/stats')
      .expect(401);
  });

  it('returns zeros when there are no members', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/dashboard/stats')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(res.body).toEqual({
      totalMembers: 0,
      newThisMonth: 0,
      activeMembers: 0,
      inactiveMembers: 0,
      suspendedMembers: 0,
    });
  });

  it('reflects member counts and status breakdown', async () => {
    const a = await request(app.getHttpServer())
      .post('/api/members')
      .set('Authorization', `Bearer ${token}`)
      .send({ firstName: 'A', lastName: 'A', email: 'a@example.com' });
    await request(app.getHttpServer())
      .post('/api/members')
      .set('Authorization', `Bearer ${token}`)
      .send({ firstName: 'B', lastName: 'B', email: 'b@example.com' });
    await request(app.getHttpServer())
      .patch(`/api/members/${a.body.id}/deactivate`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    const res = await request(app.getHttpServer())
      .get('/api/dashboard/stats')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(res.body.totalMembers).toBe(2);
    expect(res.body.activeMembers).toBe(1);
    expect(res.body.inactiveMembers).toBe(1);
    expect(res.body.suspendedMembers).toBe(0);
    expect(res.body.newThisMonth).toBe(2);
  });

  it('excludes soft-deleted members from totals', async () => {
    const a = await request(app.getHttpServer())
      .post('/api/members')
      .set('Authorization', `Bearer ${token}`)
      .send({ firstName: 'A', lastName: 'A', email: 'a@example.com' });

    await request(app.getHttpServer())
      .delete(`/api/members/${a.body.id}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(204);

    const res = await request(app.getHttpServer())
      .get('/api/dashboard/stats')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(res.body.totalMembers).toBe(0);
  });
});
