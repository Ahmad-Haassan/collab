import { Router } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { z } from 'zod';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import {
  assertGroupMembership,
  buildGroupDto,
  computeGroupBalances,
  getExpensesForGroups,
  type GroupRow,
} from '../services/ledgerService.js';
import { HttpError } from '../utils/errors.js';
import { getInitials } from '../utils/formatters.js';
import { hashPassword } from '../utils/password.js';

const createGroupSchema = z.object({
  name: z.string().trim().min(2),
  description: z.string().trim().optional(),
  category: z.enum(['FRIENDS', 'TRIP', 'HOME', 'DINNER', 'OFFICE', 'OTHER']).default('FRIENDS'),
  coverVariant: z.enum(['lahore', 'mountains', 'apartment', 'night']).default('lahore'),
  currency: z.enum(['PKR', 'USD', 'EUR', 'GBP']).default('PKR'),
  initialMembers: z
    .array(
      z.object({
        name: z.string().trim().min(1),
        email: z.string().trim().email(),
      }),
    )
    .default([]),
});

const addMemberSchema = z.object({
  name: z.string().trim().min(2),
  email: z.string().trim().email(),
});

const createExpenseSchema = z.object({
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

function findOrCreateMemberUser(
  db: DatabaseSync,
  name: string,
  email: string,
  currency: string,
): string {
  const normalized = email.trim().toLowerCase();
  const existing = db
    .prepare('SELECT id FROM users WHERE lower(email) = ?')
    .get(normalized) as { id: string } | undefined;

  if (existing) return existing.id;

  const id = `u-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO users (id, name, email, password_hash, initials, default_currency, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  ).run(id, name.trim(), normalized, hashPassword('Password123!'), getInitials(name), currency, now);

  return id;
}

export function createGroupRouter(db: DatabaseSync): Router {
  const router = Router();
  router.use(requireAuth);

  router.get('/', (req: AuthenticatedRequest, res, next) => {
    try {
      const rows = db
        .prepare(
          `SELECT g.id, g.name, g.description, g.category, g.cover_variant, g.currency, g.created_at
           FROM groups g
           JOIN group_members gm ON gm.group_id = g.id
           WHERE gm.user_id = ?
           ORDER BY g.created_at DESC`,
        )
        .all(req.userId!) as unknown as GroupRow[];

      res.json(rows.map((g) => buildGroupDto(db, g, req.userId!)));
    } catch (err) {
      next(err);
    }
  });

  router.post('/', (req: AuthenticatedRequest, res, next) => {
    try {
      const parsed = createGroupSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new HttpError(400, parsed.error.issues[0]?.message || 'Invalid group payload.');
      }

      const groupId = `g-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
      const now = new Date().toISOString();

      db.prepare(
        `INSERT INTO groups (id, name, description, category, cover_variant, currency, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      ).run(
        groupId,
        parsed.data.name,
        parsed.data.description ?? null,
        parsed.data.category,
        parsed.data.coverVariant,
        parsed.data.currency,
        now,
      );

      const insertMember = db.prepare(
        `INSERT OR IGNORE INTO group_members (group_id, user_id, role, avatar_tone, joined_at)
         VALUES (?, ?, ?, ?, ?)`,
      );
      insertMember.run(groupId, req.userId!, 'OWNER', 'crimson', now);

      parsed.data.initialMembers.forEach((m, index) => {
        const memberId = findOrCreateMemberUser(db, m.name, m.email, parsed.data.currency);
        insertMember.run(
          groupId,
          memberId,
          'MEMBER',
          index % 2 === 0 ? 'slate' : 'zinc',
          now,
        );
      });

      const created = assertGroupMembership(db, groupId, req.userId!);
      res.status(201).json(buildGroupDto(db, created, req.userId!));
    } catch (err) {
      next(err);
    }
  });

  router.get('/:id', (req: AuthenticatedRequest, res, next) => {
    try {
      const group = assertGroupMembership(db, String(req.params.id), req.userId!);
      res.json(buildGroupDto(db, group, req.userId!));
    } catch (err) {
      next(err);
    }
  });

  router.post('/:id/members', (req: AuthenticatedRequest, res, next) => {
    try {
      const groupId = String(req.params.id);
      const group = assertGroupMembership(db, groupId, req.userId!);

      const parsed = addMemberSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new HttpError(400, 'Provide a valid member name and email.');
      }

      const memberId = findOrCreateMemberUser(db, parsed.data.name, parsed.data.email, group.currency);
      const alreadyIn = db
        .prepare('SELECT 1 FROM group_members WHERE group_id = ? AND user_id = ?')
        .get(groupId, memberId);

      if (alreadyIn) {
        throw new HttpError(409, 'This person is already a member of the group.');
      }

      const memberCount = (
        db.prepare('SELECT COUNT(*) AS count FROM group_members WHERE group_id = ?').get(groupId) as {
          count: number;
        }
      ).count;

      db.prepare(
        `INSERT INTO group_members (group_id, user_id, role, avatar_tone, joined_at)
         VALUES (?, ?, 'MEMBER', ?, ?)`,
      ).run(groupId, memberId, memberCount % 2 === 0 ? 'slate' : 'zinc', new Date().toISOString());

      res.status(201).json(buildGroupDto(db, group, req.userId!));
    } catch (err) {
      next(err);
    }
  });

  router.delete('/:id/members/:userId', (req: AuthenticatedRequest, res, next) => {
    try {
      const groupId = String(req.params.id);
      const targetUserId = String(req.params.userId);
      const group = assertGroupMembership(db, groupId, req.userId!);

      const report = computeGroupBalances(db, group);
      const targetBalance = report.netMap[targetUserId] ?? 0;
      if (targetBalance !== 0) {
        throw new HttpError(400, 'Settle this member’s balance to 0 before removing them.');
      }

      db.prepare('DELETE FROM group_members WHERE group_id = ? AND user_id = ?').run(
        groupId,
        targetUserId,
      );

      res.json(buildGroupDto(db, group, req.userId!));
    } catch (err) {
      next(err);
    }
  });

  router.get('/:id/balances', (req: AuthenticatedRequest, res, next) => {
    try {
      const group = assertGroupMembership(db, String(req.params.id), req.userId!);
      const report = computeGroupBalances(db, group);
      res.json({
        groupId: report.groupId,
        groupName: report.groupName,
        currency: report.currency,
        memberBalances: report.memberBalances,
        simplifiedDebts: report.simplifiedDebts,
      });
    } catch (err) {
      next(err);
    }
  });

  router.get('/:id/expenses', (req: AuthenticatedRequest, res, next) => {
    try {
      const groupId = String(req.params.id);
      assertGroupMembership(db, groupId, req.userId!);
      res.json(getExpensesForGroups(db, [groupId]));
    } catch (err) {
      next(err);
    }
  });

  router.post('/:id/expenses', (req: AuthenticatedRequest, res, next) => {
    try {
      const groupId = String(req.params.id);
      assertGroupMembership(db, groupId, req.userId!);

      const parsed = createExpenseSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new HttpError(400, parsed.error.issues[0]?.message || 'Invalid expense payload.');
      }

      const activeSplits = parsed.data.splits.filter((s) => s.amountMinor > 0);
      const splitTotal = activeSplits.reduce((sum, s) => sum + s.amountMinor, 0);
      if (splitTotal !== parsed.data.amountMinor) {
        throw new HttpError(400, 'Split shares must sum exactly to the expense total.');
      }

      const payerInGroup = db
        .prepare('SELECT 1 FROM group_members WHERE group_id = ? AND user_id = ?')
        .get(groupId, parsed.data.paidByUserId);
      if (!payerInGroup) {
        throw new HttpError(400, 'Selected payer is not a member of this group.');
      }

      const expenseId = `e-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
      const now = new Date().toISOString();

      db.prepare(
        `INSERT INTO expenses (id, group_id, description, category, amount_minor, paid_by_user_id, split_type, expense_date, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(
        expenseId,
        groupId,
        parsed.data.description,
        parsed.data.category,
        parsed.data.amountMinor,
        parsed.data.paidByUserId,
        parsed.data.splitType,
        parsed.data.expenseDate,
        now,
      );

      const insertSplit = db.prepare(
        `INSERT INTO expense_splits (expense_id, user_id, amount_minor, percentage)
         VALUES (?, ?, ?, ?)`,
      );
      for (const s of activeSplits) {
        insertSplit.run(expenseId, s.userId, s.amountMinor, s.percentage ?? null);
      }

      const created = getExpensesForGroups(db, [groupId]).find((e) => e.id === expenseId);
      res.status(201).json(created);
    } catch (err) {
      next(err);
    }
  });

  return router;
}
