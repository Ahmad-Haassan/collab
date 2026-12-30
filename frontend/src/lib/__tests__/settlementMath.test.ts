import { describe, expect, it } from 'vitest';
import { createSeedDatabase } from '@/api/mock/seedData';
import { computeNetBalances, simplifyDebts } from '@/lib/settlementMath';

describe('settlementMath', () => {
  it('reproduces exact seeded balances for University Friends', () => {
    const db = createSeedDatabase();
    const uni = db.groups.find((g) => g.id === 'g-university')!;
    const expenses = db.expenses.filter((e) => e.groupId === uni.id);
    const settlements = db.settlements.filter((s) => s.groupId === uni.id);

    const nets = computeNetBalances(expenses, settlements, uni.members);
    expect(nets).toEqual({
      'u-abdullah': 120_000, // +Rs. 1,200
      'u-ahmed': -80_000, // -Rs. 800
      'u-ali': -40_000, // -Rs. 400
      'u-hamza': 0, // Rs. 0
    });

    const usersById = Object.fromEntries(uni.members.map((m) => [m.userId, m.name]));
    const edges = simplifyDebts(nets, usersById, 'PKR', { id: uni.id, name: uni.name });
    expect(edges).toHaveLength(2);
    expect(edges[0]).toMatchObject({
      fromUserId: 'u-ahmed',
      toUserId: 'u-abdullah',
      amountMinor: 80_000,
    });
    expect(edges[1]).toMatchObject({
      fromUserId: 'u-ali',
      toUserId: 'u-abdullah',
      amountMinor: 40_000,
    });
  });

  it('simplifies chained debts into minimum transfers', () => {
    // A owes 500, B is net 0, C is owed 500 -> single edge A -> C
    const edges = simplifyDebts(
      { a: -50_000, b: 0, c: 50_000 },
      { a: 'Ali', b: 'Bilal', c: 'Usman' },
      'PKR',
    );
    expect(edges).toHaveLength(1);
    expect(edges[0]).toMatchObject({
      fromUserId: 'a',
      toUserId: 'c',
      amountMinor: 50_000,
    });
  });
});
