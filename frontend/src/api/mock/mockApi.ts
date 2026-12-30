import { getInitials } from '@/lib/currency';
import { computeNetBalances, simplifyDebts } from '@/lib/settlementMath';
import type {
  AddMemberPayload,
  ApiError,
  AuthResponse,
  CreateGroupPayload,
  CreateSettlementPayload,
  CurrencyCode,
  DashboardSummary,
  DebtEdge,
  Expense,
  Group,
  GroupBalanceReport,
  LoginPayload,
  MemberBalance,
  RegisterPayload,
  Settlement,
  UpsertExpensePayload,
  User,
} from '@/types/domain';
import { createSeedDatabase, type MockDatabase, type StoredUserRecord } from './seedData';

const STORAGE_KEY = 'billsplit_mock_db_v1';
const LATENCY_MS = 140;

function delay(ms = LATENCY_MS): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function makeError(status: number, message: string, fieldErrors?: Record<string, string>): ApiError {
  return { status, message, fieldErrors };
}

function loadDb(): MockDatabase {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as MockDatabase;
    }
  } catch {
    // Fall back to fresh seed
  }
  const seeded = createSeedDatabase();
  saveDb(seeded);
  return seeded;
}

function saveDb(db: MockDatabase): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Ignore storage failures in restricted contexts
  }
}

function stripPassword(record: StoredUserRecord): User {
  return {
    id: record.id,
    name: record.name,
    email: record.email,
    initials: record.initials,
    defaultCurrency: record.defaultCurrency,
  };
}

function encodeToken(userId: string): string {
  return `mock-jwt.${userId}`;
}

function decodeToken(token: string | null): string | null {
  if (!token || !token.startsWith('mock-jwt.')) return null;
  return token.replace('mock-jwt.', '');
}

function enrichGroup(db: MockDatabase, group: Group, currentUserId: string): Group {
  const groupExpenses = db.expenses.filter((e) => e.groupId === group.id);
  const groupSettlements = db.settlements.filter((s) => s.groupId === group.id);
  const netBalances = computeNetBalances(groupExpenses, groupSettlements, group.members);
  const totalSpentMinor = groupExpenses.reduce((sum, e) => sum + e.amountMinor, 0);
  return {
    ...group,
    totalSpentMinor,
    userNetBalanceMinor: netBalances[currentUserId] ?? 0,
  };
}

function buildGroupBalanceReport(db: MockDatabase, group: Group): GroupBalanceReport {
  const groupExpenses = db.expenses.filter((e) => e.groupId === group.id);
  const groupSettlements = db.settlements.filter((s) => s.groupId === group.id);
  const netMap = computeNetBalances(groupExpenses, groupSettlements, group.members);

  const usersById: Record<string, string> = {};
  const memberBalances: MemberBalance[] = group.members.map((m) => {
    usersById[m.userId] = m.name;
    return {
      userId: m.userId,
      name: m.name,
      initials: m.initials,
      avatarTone: m.avatarTone,
      netMinor: netMap[m.userId] ?? 0,
    };
  });

  const simplifiedDebts = simplifyDebts(netMap, usersById, group.currency, {
    id: group.id,
    name: group.name,
  });

  return {
    groupId: group.id,
    groupName: group.name,
    currency: group.currency,
    memberBalances,
    simplifiedDebts,
  };
}

export const mockApi = {
  resetDemoData(): void {
    const seeded = createSeedDatabase();
    saveDb(seeded);
  },

  async login(payload: LoginPayload): Promise<AuthResponse> {
    await delay();
    const db = loadDb();
    const normalizedEmail = payload.email.trim().toLowerCase();
    const user = db.users.find((u) => u.email.toLowerCase() === normalizedEmail);

    if (!user || user.password !== payload.password) {
      throw makeError(401, 'Invalid email or password.');
    }

    return {
      token: encodeToken(user.id),
      user: stripPassword(user),
    };
  },

  async register(payload: RegisterPayload): Promise<AuthResponse> {
    await delay();
    const db = loadDb();
    const normalizedEmail = payload.email.trim().toLowerCase();

    if (db.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      throw makeError(409, 'An account with this email already exists.', {
        email: 'Email is already registered.',
      });
    }

    const created: StoredUserRecord = {
      id: `u-${Date.now()}`,
      name: payload.name.trim(),
      email: normalizedEmail,
      password: payload.password,
      initials: getInitials(payload.name),
      defaultCurrency: payload.defaultCurrency,
    };

    db.users.push(created);
    saveDb(db);

    return {
      token: encodeToken(created.id),
      user: stripPassword(created),
    };
  },

  async getMe(token: string | null): Promise<User> {
    await delay(80);
    const userId = decodeToken(token);
    if (!userId) {
      throw makeError(401, 'Session expired. Please sign in again.');
    }
    const db = loadDb();
    const found = db.users.find((u) => u.id === userId);
    if (!found) {
      throw makeError(401, 'User account not found.');
    }
    return stripPassword(found);
  },

  async updateUserCurrency(token: string | null, currency: CurrencyCode): Promise<User> {
    await delay(80);
    const userId = decodeToken(token);
    const db = loadDb();
    const found = db.users.find((u) => u.id === userId);
    if (!found) {
      throw makeError(401, 'Not authenticated.');
    }
    found.defaultCurrency = currency;
    saveDb(db);
    return stripPassword(found);
  },

  async getGroups(token: string | null): Promise<Group[]> {
    await delay();
    const userId = decodeToken(token);
    if (!userId) throw makeError(401, 'Not authenticated.');
    const db = loadDb();

    return db.groups
      .filter((g) => g.members.some((m) => m.userId === userId))
      .map((g) => enrichGroup(db, g, userId));
  },

  async getGroupDetail(token: string | null, groupId: string): Promise<Group> {
    await delay();
    const userId = decodeToken(token);
    if (!userId) throw makeError(401, 'Not authenticated.');
    const db = loadDb();

    const group = db.groups.find((g) => g.id === groupId);
    if (!group) throw makeError(404, 'Group not found.');
    return enrichGroup(db, group, userId);
  },

  async createGroup(token: string | null, payload: CreateGroupPayload): Promise<Group> {
    await delay();
    const userId = decodeToken(token);
    if (!userId) throw makeError(401, 'Not authenticated.');
    const db = loadDb();
    const currentUser = db.users.find((u) => u.id === userId);
    if (!currentUser) throw makeError(401, 'User not found.');

    const now = new Date().toISOString();
    const members: Group['members'] = [
      {
        userId: currentUser.id,
        name: currentUser.name,
        email: currentUser.email,
        initials: currentUser.initials,
        avatarTone: 'crimson',
        role: 'OWNER',
        joinedAt: now,
      },
    ];

    payload.initialMembers.forEach((m, index) => {
      const email = m.email.trim().toLowerCase();
      const name = m.name.trim();
      if (!email || !name || email === currentUser.email.toLowerCase()) return;

      let existingUser = db.users.find((u) => u.email.toLowerCase() === email);
      if (!existingUser) {
        existingUser = {
          id: `u-${Date.now()}-${index}`,
          name,
          email,
          password: 'Password123!',
          initials: getInitials(name),
          defaultCurrency: payload.currency,
        };
        db.users.push(existingUser);
      }

      if (!members.some((mem) => mem.userId === existingUser!.id)) {
        members.push({
          userId: existingUser.id,
          name: existingUser.name,
          email: existingUser.email,
          initials: existingUser.initials,
          avatarTone: index % 2 === 0 ? 'slate' : 'zinc',
          role: 'MEMBER',
          joinedAt: now,
        });
      }
    });

    const newGroup: Group = {
      id: `g-${Date.now()}`,
      name: payload.name.trim(),
      description: payload.description?.trim(),
      category: payload.category,
      coverVariant: payload.coverVariant,
      currency: payload.currency,
      members,
      totalSpentMinor: 0,
      userNetBalanceMinor: 0,
      createdAt: now,
    };

    db.groups.unshift(newGroup);
    saveDb(db);
    return enrichGroup(db, newGroup, userId);
  },

  async addMember(token: string | null, groupId: string, payload: AddMemberPayload): Promise<Group> {
    await delay();
    const userId = decodeToken(token);
    if (!userId) throw makeError(401, 'Not authenticated.');
    const db = loadDb();

    const group = db.groups.find((g) => g.id === groupId);
    if (!group) throw makeError(404, 'Group not found.');

    const email = payload.email.trim().toLowerCase();
    const name = payload.name.trim();

    if (group.members.some((m) => m.email.toLowerCase() === email)) {
      throw makeError(409, 'This person is already a member of the group.');
    }

    let userRecord = db.users.find((u) => u.email.toLowerCase() === email);
    if (!userRecord) {
      userRecord = {
        id: `u-${Date.now()}`,
        name,
        email,
        password: 'Password123!',
        initials: getInitials(name),
        defaultCurrency: group.currency,
      };
      db.users.push(userRecord);
    }

    group.members.push({
      userId: userRecord.id,
      name: userRecord.name,
      email: userRecord.email,
      initials: userRecord.initials,
      avatarTone: group.members.length % 2 === 0 ? 'slate' : 'zinc',
      role: 'MEMBER',
      joinedAt: new Date().toISOString(),
    });

    saveDb(db);
    return enrichGroup(db, group, userId);
  },

  async removeMember(token: string | null, groupId: string, memberUserId: string): Promise<Group> {
    await delay();
    const userId = decodeToken(token);
    if (!userId) throw makeError(401, 'Not authenticated.');
    const db = loadDb();

    const group = db.groups.find((g) => g.id === groupId);
    if (!group) throw makeError(404, 'Group not found.');

    const report = buildGroupBalanceReport(db, group);
    const targetBalance = report.memberBalances.find((b) => b.userId === memberUserId);
    if (targetBalance && targetBalance.netMinor !== 0) {
      throw makeError(400, 'Settle this member’s balance to 0 before removing them.');
    }

    group.members = group.members.filter((m) => m.userId !== memberUserId);
    saveDb(db);
    return enrichGroup(db, group, userId);
  },

  async getExpenses(token: string | null, groupId?: string): Promise<Expense[]> {
    await delay();
    const userId = decodeToken(token);
    if (!userId) throw makeError(401, 'Not authenticated.');
    const db = loadDb();

    const userGroupIds = new Set(
      db.groups.filter((g) => g.members.some((m) => m.userId === userId)).map((g) => g.id),
    );

    return db.expenses
      .filter((e) => (groupId ? e.groupId === groupId : userGroupIds.has(e.groupId)))
      .sort((a, b) => b.expenseDate.localeCompare(a.expenseDate) || b.createdAt.localeCompare(a.createdAt));
  },

  async getExpenseById(token: string | null, expenseId: string): Promise<Expense> {
    await delay();
    const userId = decodeToken(token);
    if (!userId) throw makeError(401, 'Not authenticated.');
    const db = loadDb();

    const found = db.expenses.find((e) => e.id === expenseId);
    if (!found) throw makeError(404, 'Expense not found.');
    return found;
  },

  async createExpense(token: string | null, payload: UpsertExpensePayload): Promise<Expense> {
    await delay();
    const userId = decodeToken(token);
    if (!userId) throw makeError(401, 'Not authenticated.');
    const db = loadDb();

    const group = db.groups.find((g) => g.id === payload.groupId);
    if (!group) throw makeError(404, 'Selected group not found.');

    const payer = group.members.find((m) => m.userId === payload.paidByUserId);
    if (!payer) throw makeError(400, 'Selected payer is not in this group.');

    const splits = payload.splits
      .filter((s) => s.amountMinor > 0)
      .map((s) => {
        const member = group.members.find((m) => m.userId === s.userId);
        return {
          userId: s.userId,
          userName: member?.name ?? 'Member',
          userInitials: member?.initials ?? 'M',
          amountMinor: Math.round(s.amountMinor),
          percentage: s.percentage,
        };
      });

    const totalSplit = splits.reduce((sum, s) => sum + s.amountMinor, 0);
    if (totalSplit !== payload.amountMinor) {
      throw makeError(400, 'Split shares must sum exactly to the expense total.');
    }

    const expense: Expense = {
      id: `e-${Date.now()}`,
      groupId: group.id,
      groupName: group.name,
      description: payload.description.trim(),
      category: payload.category,
      amountMinor: payload.amountMinor,
      currency: group.currency,
      paidByUserId: payer.userId,
      paidByName: payer.name,
      paidByInitials: payer.initials,
      splitType: payload.splitType,
      splits,
      expenseDate: payload.expenseDate,
      createdAt: new Date().toISOString(),
    };

    db.expenses.unshift(expense);
    saveDb(db);
    return expense;
  },

  async updateExpense(
    token: string | null,
    expenseId: string,
    payload: UpsertExpensePayload,
  ): Promise<Expense> {
    await delay();
    const userId = decodeToken(token);
    if (!userId) throw makeError(401, 'Not authenticated.');
    const db = loadDb();

    const index = db.expenses.findIndex((e) => e.id === expenseId);
    if (index === -1) throw makeError(404, 'Expense not found.');

    const group = db.groups.find((g) => g.id === payload.groupId);
    if (!group) throw makeError(404, 'Group not found.');

    const payer = group.members.find((m) => m.userId === payload.paidByUserId);
    if (!payer) throw makeError(400, 'Payer not found in group.');

    const splits = payload.splits
      .filter((s) => s.amountMinor > 0)
      .map((s) => {
        const member = group.members.find((m) => m.userId === s.userId);
        return {
          userId: s.userId,
          userName: member?.name ?? 'Member',
          userInitials: member?.initials ?? 'M',
          amountMinor: Math.round(s.amountMinor),
          percentage: s.percentage,
        };
      });

    const updated: Expense = {
      ...db.expenses[index],
      groupId: group.id,
      groupName: group.name,
      description: payload.description.trim(),
      category: payload.category,
      amountMinor: payload.amountMinor,
      currency: group.currency,
      paidByUserId: payer.userId,
      paidByName: payer.name,
      paidByInitials: payer.initials,
      splitType: payload.splitType,
      splits,
      expenseDate: payload.expenseDate,
    };

    db.expenses[index] = updated;
    saveDb(db);
    return updated;
  },

  async deleteExpense(token: string | null, expenseId: string): Promise<void> {
    await delay();
    const userId = decodeToken(token);
    if (!userId) throw makeError(401, 'Not authenticated.');
    const db = loadDb();
    db.expenses = db.expenses.filter((e) => e.id !== expenseId);
    saveDb(db);
  },

  async getGroupBalances(token: string | null, groupId: string): Promise<GroupBalanceReport> {
    await delay();
    const userId = decodeToken(token);
    if (!userId) throw makeError(401, 'Not authenticated.');
    const db = loadDb();

    const group = db.groups.find((g) => g.id === groupId);
    if (!group) throw makeError(404, 'Group not found.');

    return buildGroupBalanceReport(db, group);
  },

  async getDashboardSummary(token: string | null): Promise<DashboardSummary> {
    await delay();
    const userId = decodeToken(token);
    if (!userId) throw makeError(401, 'Not authenticated.');
    const db = loadDb();
    const user = db.users.find((u) => u.id === userId);
    if (!user) throw makeError(401, 'User not found.');

    const userGroups = db.groups
      .filter((g) => g.members.some((m) => m.userId === userId))
      .map((g) => enrichGroup(db, g, userId));

    const userGroupIds = new Set(userGroups.map((g) => g.id));

    let totalOwedToYouMinor = 0;
    let totalYouOweMinor = 0;
    const allSimplifiedDebts: DebtEdge[] = [];

    for (const g of userGroups) {
      if (g.userNetBalanceMinor > 0) {
        totalOwedToYouMinor += g.userNetBalanceMinor;
      } else if (g.userNetBalanceMinor < 0) {
        totalYouOweMinor += Math.abs(g.userNetBalanceMinor);
      }

      const report = buildGroupBalanceReport(db, g);
      allSimplifiedDebts.push(...report.simplifiedDebts);
    }

    const recentExpenses = db.expenses
      .filter((e) => userGroupIds.has(e.groupId))
      .sort((a, b) => b.expenseDate.localeCompare(a.expenseDate) || b.createdAt.localeCompare(a.createdAt));

    const recentSettlements = db.settlements
      .filter((s) => userGroupIds.has(s.groupId))
      .sort((a, b) => b.settledAt.localeCompare(a.settledAt));

    return {
      currency: user.defaultCurrency,
      netBalanceMinor: totalOwedToYouMinor - totalYouOweMinor,
      totalOwedToYouMinor,
      totalYouOweMinor,
      groups: userGroups,
      recentExpenses,
      recentSettlements,
      simplifiedDebts: allSimplifiedDebts,
    };
  },

  async getSettlements(token: string | null, groupId?: string): Promise<Settlement[]> {
    await delay();
    const userId = decodeToken(token);
    if (!userId) throw makeError(401, 'Not authenticated.');
    const db = loadDb();

    const userGroupIds = new Set(
      db.groups.filter((g) => g.members.some((m) => m.userId === userId)).map((g) => g.id),
    );

    return db.settlements
      .filter((s) => (groupId ? s.groupId === groupId : userGroupIds.has(s.groupId)))
      .sort((a, b) => b.settledAt.localeCompare(a.settledAt));
  },

  async createSettlement(
    token: string | null,
    payload: CreateSettlementPayload,
  ): Promise<Settlement> {
    await delay();
    const userId = decodeToken(token);
    if (!userId) throw makeError(401, 'Not authenticated.');
    const db = loadDb();

    const group = db.groups.find((g) => g.id === payload.groupId);
    if (!group) throw makeError(404, 'Group not found.');

    if (payload.fromUserId === payload.toUserId) {
      throw makeError(400, 'Payer and receiver must be different people.');
    }

    const fromUser = group.members.find((m) => m.userId === payload.fromUserId);
    const toUser = group.members.find((m) => m.userId === payload.toUserId);
    if (!fromUser || !toUser) {
      throw makeError(400, 'Both members must belong to the selected group.');
    }

    const settlement: Settlement = {
      id: `s-${Date.now()}`,
      groupId: group.id,
      groupName: group.name,
      fromUserId: fromUser.userId,
      fromUserName: fromUser.name,
      toUserId: toUser.userId,
      toUserName: toUser.name,
      amountMinor: Math.round(payload.amountMinor),
      currency: group.currency,
      method: payload.method,
      note: payload.note?.trim(),
      settledAt: payload.settledAt,
    };

    db.settlements.unshift(settlement);
    saveDb(db);
    return settlement;
  },

  async deleteSettlement(token: string | null, settlementId: string): Promise<void> {
    await delay();
    const userId = decodeToken(token);
    if (!userId) throw makeError(401, 'Not authenticated.');
    const db = loadDb();
    db.settlements = db.settlements.filter((s) => s.id !== settlementId);
    saveDb(db);
  },
};
