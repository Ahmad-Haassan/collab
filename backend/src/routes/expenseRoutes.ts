import { Router } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { z } from 'zod';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { assertGroupMembership, getExpensesForGroups } from '../services/ledgerService.js';
import { HttpError } from '../utils/errors.js';

const updateExpenseSchema = z.object({
  groupId: z.string().min(1),
  description: z.string().trim().min(2),
  category: z.enum(['FOOD', 'FUEL', 'GROCERIES', 'STAY', 'TRANSPORT', 'UTILITIES', 'OTHER']),
  amountMinor: z.number().int().positive(),
  paidByUserId: z.string().min(1),
  splitType: z.enum(['EQUAL', 'EXACT', 'PERCENTAGE']),
  expenseDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  splits: z
    .array(
      z.object({
        userId: z.string().min(1),
        amountMinor: z.number().int().nonnegative(),
        percentage: z.number().min(0).max(100).optional(),
      }),
    )
    .min(1),
});

export function createExpenseRouter(db: DatabaseSync): Router {
  const router = Router();
  router.use(requireAuth);

  router.get('/', (req: AuthenticatedRequest, res, next) => {
    try {
      const groupRows = db
        .prepare('SELECT group_id FROM group_members WHERE user_id = ?')
        .all(req.userId!) as Array<{ group_id: string }>;
      const groupIds = groupRows.map((r) => r.group_id);
      res.json(getExpensesForGroups(db, groupIds));
    } catch (err) {
      next(err);
    }
  });

  router.get('/:id', (req: AuthenticatedRequest, res, next) => {
    try {
      const expenseId = String(req.params.id);
      const row = db
        .prepare('SELECT group_id FROM expenses WHERE id = ?')
        .get(expenseId) as { group_id: string } | undefined;

      if (!row) throw new HttpError(404, 'Expense not found.');
      assertGroupMembership(db, row.group_id, req.userId!);

      const expense = getExpensesForGroups(db, [row.group_id]).find((e) => e.id === expenseId);
      res.json(expense);
    } catch (err) {
      next(err);
    }
  });

  router.put('/:id', (req: AuthenticatedRequest, res, next) => {
    try {
      const expenseId = String(req.params.id);
      const existing = db
        .prepare('SELECT group_id FROM expenses WHERE id = ?')
        .get(expenseId) as { group_id: string } | undefined;

      if (!existing) throw new HttpError(404, 'Expense not found.');
      assertGroupMembership(db, existing.group_id, req.userId!);

      const parsed = updateExpenseSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new HttpError(400, parsed.error.issues[0]?.message || 'Invalid expense payload.');
      }

      assertGroupMembership(db, parsed.data.groupId, req.userId!);

      const activeSplits = parsed.data.splits.filter((s) => s.amountMinor > 0);
      const splitTotal = activeSplits.reduce((sum, s) => sum + s.amountMinor, 0);
      if (splitTotal !== parsed.data.amountMinor) {
        throw new HttpError(400, 'Split shares must sum exactly to the expense total.');
      }

      db.prepare(
        `UPDATE expenses
         SET group_id = ?, description = ?, category = ?, amount_minor = ?, paid_by_user_id = ?, split_type = ?, expense_date = ?
         WHERE id = ?`,
      ).run(
        parsed.data.groupId,
        parsed.data.description,
        parsed.data.category,
        parsed.data.amountMinor,
        parsed.data.paidByUserId,
        parsed.data.splitType,
        parsed.data.expenseDate,
        expenseId,
      );

      db.prepare('DELETE FROM expense_splits WHERE expense_id = ?').run(expenseId);
      const insertSplit = db.prepare(
        `INSERT INTO expense_splits (expense_id, user_id, amount_minor, percentage)
         VALUES (?, ?, ?, ?)`,
      );
      for (const s of activeSplits) {
        insertSplit.run(expenseId, s.userId, s.amountMinor, s.percentage ?? null);
      }

      const updated = getExpensesForGroups(db, [parsed.data.groupId]).find(
        (e) => e.id === expenseId,
      );
      res.json(updated);
    } catch (err) {
      next(err);
    }
  });

  router.delete('/:id', (req: AuthenticatedRequest, res, next) => {
    try {
      const expenseId = String(req.params.id);
      const existing = db
        .prepare('SELECT group_id FROM expenses WHERE id = ?')
        .get(expenseId) as { group_id: string } | undefined;

      if (!existing) throw new HttpError(404, 'Expense not found.');
      assertGroupMembership(db, existing.group_id, req.userId!);

      db.prepare('DELETE FROM expenses WHERE id = ?').run(expenseId);
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  });

  return router;
}
