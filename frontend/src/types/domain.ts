export type CurrencyCode = 'PKR' | 'USD' | 'EUR' | 'GBP';
export type SplitType = 'EQUAL' | 'EXACT' | 'PERCENTAGE';
export type GroupCategory = 'FRIENDS' | 'TRIP' | 'HOME' | 'DINNER' | 'OFFICE' | 'OTHER';
export type ExpenseCategory =
  | 'FOOD'
  | 'FUEL'
  | 'GROCERIES'
  | 'STAY'
  | 'TRANSPORT'
  | 'UTILITIES'
  | 'OTHER';
export type SettlementMethod = 'CASH' | 'BANK_TRANSFER' | 'MOBILE_WALLET' | 'CARD' | 'OTHER';

export interface User {
  id: string;
  name: string;
  email: string;
  initials: string;
  defaultCurrency: CurrencyCode;
}

export interface GroupMember {
  userId: string;
  name: string;
  email: string;
  initials: string;
  avatarTone?: 'crimson' | 'slate' | 'zinc';
  role: 'OWNER' | 'MEMBER';
  joinedAt: string;
}

export interface Group {
  id: string;
  name: string;
  description?: string;
  category: GroupCategory;
  coverVariant: 'lahore' | 'mountains' | 'apartment' | 'night';
  currency: CurrencyCode;
  members: GroupMember[];
  totalSpentMinor: number;
  userNetBalanceMinor: number;
  createdAt: string;
}

export interface ExpenseSplit {
  userId: string;
  userName: string;
  userInitials: string;
  amountMinor: number;
  percentage?: number;
}

export interface Expense {
  id: string;
  groupId: string;
  groupName: string;
  description: string;
  category: ExpenseCategory;
  amountMinor: number;
  currency: CurrencyCode;
  paidByUserId: string;
  paidByName: string;
  paidByInitials: string;
  splitType: SplitType;
  splits: ExpenseSplit[];
  expenseDate: string; // ISO YYYY-MM-DD
  createdAt: string;
}

export interface MemberBalance {
  userId: string;
  name: string;
  initials: string;
  avatarTone?: 'crimson' | 'slate' | 'zinc';
  netMinor: number;
}

export interface DebtEdge {
  groupId?: string;
  groupName?: string;
  fromUserId: string;
  fromUserName: string;
  toUserId: string;
  toUserName: string;
  amountMinor: number;
  currency: CurrencyCode;
}

export interface Settlement {
  id: string;
  groupId: string;
  groupName: string;
  fromUserId: string;
  fromUserName: string;
  toUserId: string;
  toUserName: string;
  amountMinor: number;
  currency: CurrencyCode;
  method: SettlementMethod;
  note?: string;
  settledAt: string;
}

export interface GroupBalanceReport {
  groupId: string;
  groupName: string;
  currency: CurrencyCode;
  memberBalances: MemberBalance[];
  simplifiedDebts: DebtEdge[];
}

export interface DashboardSummary {
  currency: CurrencyCode;
  netBalanceMinor: number;
  totalOwedToYouMinor: number;
  totalYouOweMinor: number;
  groups: Group[];
  recentExpenses: Expense[];
  recentSettlements: Settlement[];
  simplifiedDebts: DebtEdge[];
}

export interface ApiError {
  status: number;
  message: string;
  fieldErrors?: Record<string, string>;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  defaultCurrency: CurrencyCode;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface CreateGroupPayload {
  name: string;
  description?: string;
  category: GroupCategory;
  coverVariant: Group['coverVariant'];
  currency: CurrencyCode;
  initialMembers: Array<{ name: string; email: string }>;
}

export interface AddMemberPayload {
  name: string;
  email: string;
}

export interface UpsertExpensePayload {
  groupId: string;
  description: string;
  category: ExpenseCategory;
  amountMinor: number;
  paidByUserId: string;
  splitType: SplitType;
  expenseDate: string;
  splits: Array<{
    userId: string;
    amountMinor: number;
    percentage?: number;
  }>;
}

export interface CreateSettlementPayload {
  groupId: string;
  fromUserId: string;
  toUserId: string;
  amountMinor: number;
  method: SettlementMethod;
  note?: string;
  settledAt: string;
}
