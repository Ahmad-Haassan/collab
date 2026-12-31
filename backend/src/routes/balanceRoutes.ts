import { Router } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import {
  buildGroupDto,
  computeGroupBalances,
  getExpensesForGroups,
  getSettlementsForGroups,
  type GroupRow,
} from '../services/ledgerService.js';

export function createBalanceRouter(db: DatabaseSync): Router {
  const router = Router();
  router.use(requireAuth);

  router.get('/summary', (req: AuthenticatedRequest, res, next) => {
    try {
      const userId = req.userId!;
      const userRow = db
        .prepare('SELECT default_currency FROM users WHERE id = ?')
        .get(userId) as { default_currency: string } | undefined;

      const groupRows = db
        .prepare(
          `SELECT g.id, g.name, g.description, g.category, g.cover_variant, g.currency, g.created_at
           FROM groups g
           JOIN group_members gm ON gm.group_id = g.id
           WHERE gm.user_id = ?
           ORDER BY g.created_at DESC`,
        )
        .all(userId) as unknown as GroupRow[];

      const groupIds = groupRows.map((g) => g.id);
      const groups = groupRows.map((g) => buildGroupDto(db, g, userId));

      let totalOwedToYouMinor = 0;
      let totalYouOweMinor = 0;
      const simplifiedDebts: ReturnType<typeof computeGroupBalances>['simplifiedDebts'] = [];

      for (const g of groupRows) {
        const report = computeGroupBalances(db, g);
        const userNet = report.netMap[userId] ?? 0;
        if (userNet > 0) totalOwedToYouMinor += userNet;
        else if (userNet < 0) totalYouOweMinor += Math.abs(userNet);
        simplifiedDebts.push(...report.simplifiedDebts);
      }

      res.json({
        currency: userRow?.default_currency ?? 'PKR',
        netBalanceMinor: totalOwedToYouMinor - totalYouOweMinor,
        totalOwedToYouMinor,
        totalYouOweMinor,
        groups,
        recentExpenses: getExpensesForGroups(db, groupIds),
        recentSettlements: getSettlementsForGroups(db, groupIds),
        simplifiedDebts,
      });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
