import type { DatabaseSync } from 'node:sqlite';
import { HttpError } from '../utils/errors.js';

export interface UserRow {
  id: string;
  name: string;
  email: string;
  initials: string;
  default_currency: string;
}

export interface GroupRow {
  id: string;
  name: string;
  description: string | null;
  category: string;
  cover_variant: string;
  currency: string;
  created_at: string;
}

export interface MemberRow {
  userId: string;
  name: string;
  email: string;
  initials: string;
  avatarTone: 'crimson' | 'slate' | 'zinc';
  role: 'OWNER' | 'MEMBER';
  joinedAt: string;
}

export interface ExpenseDto {
  id: string;
  groupId: string;
  groupName: string;
  description: string;
  category: string;
  amountMinor: number;
  currency: string;
  paidByUserId: string;
  paidByName: string;
  paidByInitials: string;
  splitType: string;
  splits: Array<{
    userId: string;
    userName: string;
    userInitials: string;
    amountMinor: number;
    percentage?: number;
  }>;
  expenseDate: string;
  createdAt: string;
}

export interface SettlementDto {
  id: string;
  groupId: string;
  groupName: string;
  fromUserId: string;
  fromUserName: string;
  toUserId: string;
  toUserName: string;
  amountMinor: number;
  currency: string;
  method: string;
  note?: string;
  settledAt: string;
}

export function formatUser(row: UserRow) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    initials: row.initials,
    defaultCurrency: row.default_currency,
  };
}

export function assertGroupMembership(db: DatabaseSync, groupId: string, userId: string): GroupRow {
  const group = db
    .prepare('SELECT id, name, description, category, cover_variant, currency, created_at FROM groups WHERE id = ?')
    .get(groupId) as GroupRow | undefined;

  if (!group) {
    throw new HttpError(404, 'Group not found.');
  }

  const membership = db
    .prepare('SELECT 1 FROM group_members WHERE group_id = ? AND user_id = ?')
    .get(groupId, userId);

  if (!membership) {
    throw new HttpError(403, 'You are not a member of this group.');
  }

  return group;
}

export function getGroupMembers(db: DatabaseSync, groupId: string): MemberRow[] {
  return db
    .prepare(
      `SELECT u.id AS userId, u.name, u.email, u.initials, gm.avatar_tone AS avatarTone, gm.role, gm.joined_at AS joinedAt
       FROM group_members gm
       JOIN users u ON u.id = gm.user_id
       WHERE gm.group_id = ?
       ORDER BY gm.joined_at ASC`,
    )
    .all(groupId) as unknown as MemberRow[];
}

export function getExpensesForGroups(db: DatabaseSync, groupIds: string[]): ExpenseDto[] {
  if (groupIds.length === 0) return [];
  const placeholders = groupIds.map(() => '?').join(', ');

  const rows = db
    .prepare(
      `SELECT e.id, e.group_id AS groupId, g.name AS groupName, e.description, e.category,
              e.amount_minor AS amountMinor, g.currency, e.paid_by_user_id AS paidByUserId,
              u.name AS paidByName, u.initials AS paidByInitials, e.split_type AS splitType,
              e.expense_date AS expenseDate, e.created_at AS createdAt
       FROM expenses e
       JOIN groups g ON g.id = e.group_id
       JOIN users u ON u.id = e.paid_by_user_id
       WHERE e.group_id IN (${placeholders})
       ORDER BY e.expense_date DESC, e.created_at DESC`,
    )
    .all(...groupIds) as Array<Omit<ExpenseDto, 'splits'>>;

  const splitStmt = db.prepare(
    `SELECT es.user_id AS userId, u.name AS userName, u.initials AS userInitials,
            es.amount_minor AS amountMinor, es.percentage
     FROM expense_splits es
     JOIN users u ON u.id = es.user_id
     WHERE es.expense_id = ?`,
  );

  return rows.map((row) => {
    const rawSplits = splitStmt.all(row.id) as Array<{
      userId: string;
      userName: string;
      userInitials: string;
      amountMinor: number;
      percentage: number | null;
    }>;

    return {
      ...row,
      splits: rawSplits.map((s) => ({
        userId: s.userId,
        userName: s.userName,
        userInitials: s.userInitials,
        amountMinor: s.amountMinor,
        ...(s.percentage !== null ? { percentage: s.percentage } : {}),
      })),
    };
  });
}

export function getSettlementsForGroups(db: DatabaseSync, groupIds: string[]): SettlementDto[] {
  if (groupIds.length === 0) return [];
  const placeholders = groupIds.map(() => '?').join(', ');

  const rows = db
    .prepare(
      `SELECT s.id, s.group_id AS groupId, g.name AS groupName,
              s.from_user_id AS fromUserId, uFrom.name AS fromUserName,
              s.to_user_id AS toUserId, uTo.name AS toUserName,
              s.amount_minor AS amountMinor, g.currency, s.method, s.note, s.settled_at AS settledAt
       FROM settlements s
       JOIN groups g ON g.id = s.group_id
       JOIN users uFrom ON uFrom.id = s.from_user_id
       JOIN users uTo ON uTo.id = s.to_user_id
       WHERE s.group_id IN (${placeholders})
       ORDER BY s.settled_at DESC, s.created_at DESC`,
    )
    .all(...groupIds) as Array<Omit<SettlementDto, 'note'> & { note: string | null }>;

  return rows.map((r) => {
    const { note, ...rest } = r;
    return {
      ...rest,
      ...(note ? { note } : {}),
    };
  });
}

export function computeGroupBalances(
  db: DatabaseSync,
  group: GroupRow,
) {
  const members = getGroupMembers(db, group.id);
  const expenses = getExpensesForGroups(db, [group.id]);
  const settlements = getSettlementsForGroups(db, [group.id]);

  const netMap: Record<string, number> = {};
  for (const m of members) {
    netMap[m.userId] = 0;
  }

  for (const exp of expenses) {
    netMap[exp.paidByUserId] = (netMap[exp.paidByUserId] ?? 0) + exp.amountMinor;
    for (const s of exp.splits) {
      netMap[s.userId] = (netMap[s.userId] ?? 0) - s.amountMinor;
    }
  }

  for (const st of settlements) {
    netMap[st.fromUserId] = (netMap[st.fromUserId] ?? 0) + st.amountMinor;
    netMap[st.toUserId] = (netMap[st.toUserId] ?? 0) - st.amountMinor;
  }

  const memberBalances = members.map((m) => ({
    userId: m.userId,
    name: m.name,
    initials: m.initials,
    avatarTone: m.avatarTone,
    netMinor: netMap[m.userId] ?? 0,
  }));

  const usersById = Object.fromEntries(members.map((m) => [m.userId, m.name]));
  const debtors: Array<{ userId: string; amount: number }> = [];
  const creditors: Array<{ userId: string; amount: number }> = [];

  for (const [uid, net] of Object.entries(netMap)) {
    if (net < 0) debtors.push({ userId: uid, amount: Math.abs(net) });
    else if (net > 0) creditors.push({ userId: uid, amount: net });
  }

  debtors.sort((a, b) => b.amount - a.amount);
  creditors.sort((a, b) => b.amount - a.amount);

  const simplifiedDebts: Array<{
    groupId: string;
    groupName: string;
    fromUserId: string;
    fromUserName: string;
    toUserId: string;
    toUserName: string;
    amountMinor: number;
    currency: string;
  }> = [];

  let i = 0;
  let j = 0;
  while (i < debtors.length && j < creditors.length) {
    const d = debtors[i];
    const c = creditors[j];
    const transfer = Math.min(d.amount, c.amount);
    if (transfer > 0) {
      simplifiedDebts.push({
        groupId: group.id,
        groupName: group.name,
        fromUserId: d.userId,
        fromUserName: usersById[d.userId] ?? 'Unknown',
        toUserId: c.userId,
        toUserName: usersById[c.userId] ?? 'Unknown',
        amountMinor: transfer,
        currency: group.currency,
      });
    }
    d.amount -= transfer;
    c.amount -= transfer;
    if (d.amount === 0) i += 1;
    if (c.amount === 0) j += 1;
  }

  const totalSpentMinor = expenses.reduce((sum, e) => sum + e.amountMinor, 0);

  return {
    groupId: group.id,
    groupName: group.name,
    currency: group.currency,
    members,
    totalSpentMinor,
    netMap,
    memberBalances,
    simplifiedDebts,
  };
}

export function buildGroupDto(db: DatabaseSync, group: GroupRow, currentUserId: string) {
  const report = computeGroupBalances(db, group);
  return {
    id: group.id,
    name: group.name,
    ...(group.description ? { description: group.description } : {}),
    category: group.category,
    coverVariant: group.cover_variant,
    currency: group.currency,
    members: report.members,
    totalSpentMinor: report.totalSpentMinor,
    userNetBalanceMinor: report.netMap[currentUserId] ?? 0,
    createdAt: group.created_at,
  };
}
