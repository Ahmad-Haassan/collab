import { Router } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { z } from 'zod';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { assertGroupMembership, getSettlementsForGroups } from '../services/ledgerService.js';
import { HttpError } from '../utils/errors.js';

const createSettlementSchema = z.object({
  groupId: z.string().min(1),
  fromUserId: z.string().min(1),
  toUserId: z.string().min(1),
  amountMinor: z.number().int().positive(),
  method: z.enum(['CASH', 'BANK_TRANSFER', 'MOBILE_WALLET', 'CARD', 'OTHER']),
  note: z.string().trim().optional(),
  settledAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export function createSettlementRouter(db: DatabaseSync): Router {
  const router = Router();
  router.use(requireAuth);

  router.get('/', (req: AuthenticatedRequest, res, next) => {
    try {
      const requestedGroupId =
        typeof req.query.groupId === 'string' && req.query.groupId.length > 0
          ? req.query.groupId
          : undefined;

      if (requestedGroupId) {
        assertGroupMembership(db, requestedGroupId, req.userId!);
        res.json(getSettlementsForGroups(db, [requestedGroupId]));
        return;
      }

      const groupRows = db
        .prepare('SELECT group_id FROM group_members WHERE user_id = ?')
        .all(req.userId!) as Array<{ group_id: string }>;
      res.json(getSettlementsForGroups(db, groupRows.map((r) => r.group_id)));
    } catch (err) {
      next(err);
    }
  });

  router.post('/', (req: AuthenticatedRequest, res, next) => {
    try {
      const parsed = createSettlementSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new HttpError(400, parsed.error.issues[0]?.message || 'Invalid settlement payload.');
      }

      if (parsed.data.fromUserId === parsed.data.toUserId) {
        throw new HttpError(400, 'Payer and receiver must be different people.');
      }

      assertGroupMembership(db, parsed.data.groupId, req.userId!);

      const fromInGroup = db
        .prepare('SELECT 1 FROM group_members WHERE group_id = ? AND user_id = ?')
        .get(parsed.data.groupId, parsed.data.fromUserId);
      const toInGroup = db
        .prepare('SELECT 1 FROM group_members WHERE group_id = ? AND user_id = ?')
        .get(parsed.data.groupId, parsed.data.toUserId);

      if (!fromInGroup || !toInGroup) {
        throw new HttpError(400, 'Both members must belong to the selected group.');
      }

      const id = `s-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
      const now = new Date().toISOString();

      db.prepare(
        `INSERT INTO settlements (id, group_id, from_user_id, to_user_id, amount_minor, method, note, settled_at, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(
        id,
        parsed.data.groupId,
        parsed.data.fromUserId,
        parsed.data.toUserId,
        parsed.data.amountMinor,
        parsed.data.method,
        parsed.data.note ?? null,
        parsed.data.settledAt,
        now,
      );

      const created = getSettlementsForGroups(db, [parsed.data.groupId]).find((s) => s.id === id);
      res.status(201).json(created);
    } catch (err) {
      next(err);
    }
  });

  router.delete('/:id', (req: AuthenticatedRequest, res, next) => {
    try {
      const settlementId = String(req.params.id);
      const existing = db
        .prepare('SELECT group_id FROM settlements WHERE id = ?')
        .get(settlementId) as { group_id: string } | undefined;

      if (!existing) throw new HttpError(404, 'Settlement not found.');
      assertGroupMembership(db, existing.group_id, req.userId!);

      db.prepare('DELETE FROM settlements WHERE id = ?').run(settlementId);
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  });

  return router;
}
