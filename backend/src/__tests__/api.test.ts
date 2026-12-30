import { describe, expect, it, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';
import { createDatabase } from '../db/database.js';
import { seedIfEmpty } from '../db/seed.js';

describe('BillSplit Backend API', () => {
  let app: ReturnType<typeof createApp>;

  beforeEach(() => {
    const db = createDatabase(':memory:');
    seedIfEmpty(db);
    app = createApp(db);
  });

  it('returns ok on /api/health', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok', service: 'billsplit-backend' });
  });

  it('registers a new user and rejects duplicate emails', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Zain',
      email: 'zain@example.com',
      password: 'Password123!',
      defaultCurrency: 'PKR',
    });
    expect(res.status).toBe(201);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user.email).toBe('zain@example.com');

    const dup = await request(app).post('/api/auth/register').send({
      name: 'Zain',
      email: 'zain@example.com',
      password: 'Password123!',
      defaultCurrency: 'PKR',
    });
    expect(dup.status).toBe(409);
  });

  it('authenticates seeded demo user and matches University Friends balances', async () => {
    const login = await request(app).post('/api/auth/login').send({
      email: 'abdullah@example.com',
      password: 'Password123!',
    });
    expect(login.status).toBe(200);
    const token = login.body.token as string;

    const me = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);
    expect(me.status).toBe(200);
    expect(me.body.initials).toBe('AZ');

    const balances = await request(app)
      .get('/api/groups/g-university/balances')
      .set('Authorization', `Bearer ${token}`);
    expect(balances.status).toBe(200);

    const byId = Object.fromEntries(
      balances.body.memberBalances.map((m: { userId: string; netMinor: number }) => [
        m.userId,
        m.netMinor,
      ]),
    );
    expect(byId).toEqual({
      'u-abdullah': 120_000,
      'u-ahmed': -80_000,
      'u-ali': -40_000,
      'u-hamza': 0,
    });
  });

  it('rejects unbalanced expense splits and updates balances after settlement', async () => {
    const login = await request(app).post('/api/auth/login').send({
      email: 'abdullah@example.com',
      password: 'Password123!',
    });
    const token = login.body.token as string;

    // Unbalanced split should fail with 400
    const badExpense = await request(app)
      .post('/api/groups/g-university/expenses')
      .set('Authorization', `Bearer ${token}`)
      .send({
        description: 'Bad Split',
        category: 'FOOD',
        amountMinor: 100_000,
        paidByUserId: 'u-abdullah',
        splitType: 'EXACT',
        expenseDate: '2026-12-30',
        splits: [{ userId: 'u-ahmed', amountMinor: 50_000 }],
      });
    expect(badExpense.status).toBe(400);

    // Record Ahmed settling Rs. 800 to Abdullah
    const settle = await request(app)
      .post('/api/settlements')
      .set('Authorization', `Bearer ${token}`)
      .send({
        groupId: 'g-university',
        fromUserId: 'u-ahmed',
        toUserId: 'u-abdullah',
        amountMinor: 80_000,
        method: 'MOBILE_WALLET',
        settledAt: '2026-12-31',
      });
    expect(settle.status).toBe(201);

    const balances = await request(app)
      .get('/api/groups/g-university/balances')
      .set('Authorization', `Bearer ${token}`);
    const ahmed = balances.body.memberBalances.find(
      (m: { userId: string }) => m.userId === 'u-ahmed',
    );
    expect(ahmed.netMinor).toBe(0);
  });
});
