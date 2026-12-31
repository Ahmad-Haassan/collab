import type { Expense, Group, Settlement, User } from '@/types/domain';

export interface StoredUserRecord extends User {
  password: string;
}

export interface MockDatabase {
  users: StoredUserRecord[];
  groups: Group[];
  expenses: Expense[];
  settlements: Settlement[];
}

export const DEMO_CREDENTIALS = {
  email: 'abdullah@example.com',
  password: 'Password123!',
};

export function createSeedDatabase(): MockDatabase {
  const abdullah: StoredUserRecord = {
    id: 'u-abdullah',
    name: 'Abdullah',
    email: DEMO_CREDENTIALS.email,
    password: DEMO_CREDENTIALS.password,
    initials: 'AZ',
    defaultCurrency: 'PKR',
  };

  const ahmed: StoredUserRecord = {
    id: 'u-ahmed',
    name: 'Ahmed',
    email: 'ahmed@example.com',
    password: 'Password123!',
    initials: 'AH',
    defaultCurrency: 'PKR',
  };

  const ali: StoredUserRecord = {
    id: 'u-ali',
    name: 'Ali',
    email: 'ali@example.com',
    password: 'Password123!',
    initials: 'AL',
    defaultCurrency: 'PKR',
  };

  const hamza: StoredUserRecord = {
    id: 'u-hamza',
    name: 'Hamza',
    email: 'hamza@example.com',
    password: 'Password123!',
    initials: 'HM',
    defaultCurrency: 'PKR',
  };

  const bilal: StoredUserRecord = {
    id: 'u-bilal',
    name: 'Bilal',
    email: 'bilal@example.com',
    password: 'Password123!',
    initials: 'BL',
    defaultCurrency: 'PKR',
  };

  const usman: StoredUserRecord = {
    id: 'u-usman',
    name: 'Usman',
    email: 'usman@example.com',
    password: 'Password123!',
    initials: 'US',
    defaultCurrency: 'PKR',
  };

  const groups: Group[] = [
    {
      id: 'g-university',
      name: 'University Friends',
      description: 'Semester dinners, rides, and weekend errands around Lahore.',
      category: 'FRIENDS',
      coverVariant: 'lahore',
      currency: 'PKR',
      totalSpentMinor: 0,
      userNetBalanceMinor: 0,
      createdAt: '2026-11-10T09:00:00Z',
      members: [
        {
          userId: abdullah.id,
          name: abdullah.name,
          email: abdullah.email,
          initials: 'AZ',
          avatarTone: 'crimson',
          role: 'OWNER',
          joinedAt: '2026-11-10T09:00:00Z',
        },
        {
          userId: ahmed.id,
          name: ahmed.name,
          email: ahmed.email,
          initials: 'AH',
          avatarTone: 'crimson',
          role: 'MEMBER',
          joinedAt: '2026-11-10T09:05:00Z',
        },
        {
          userId: ali.id,
          name: ali.name,
          email: ali.email,
          initials: 'AL',
          avatarTone: 'slate',
          role: 'MEMBER',
          joinedAt: '2026-11-10T09:10:00Z',
        },
        {
          userId: hamza.id,
          name: hamza.name,
          email: hamza.email,
          initials: 'HM',
          avatarTone: 'zinc',
          role: 'MEMBER',
          joinedAt: '2026-11-10T09:15:00Z',
        },
      ],
    },
    {
      id: 'g-hunza',
      name: 'Hunza Road Trip',
      description: 'Four-day northern trip fuel, hotel rooms, and highway stops.',
      category: 'TRIP',
      coverVariant: 'mountains',
      currency: 'PKR',
      totalSpentMinor: 0,
      userNetBalanceMinor: 0,
      createdAt: '2026-12-01T08:00:00Z',
      members: [
        {
          userId: abdullah.id,
          name: abdullah.name,
          email: abdullah.email,
          initials: 'AZ',
          avatarTone: 'crimson',
          role: 'OWNER',
          joinedAt: '2026-12-01T08:00:00Z',
        },
        {
          userId: bilal.id,
          name: bilal.name,
          email: bilal.email,
          initials: 'BL',
          avatarTone: 'crimson',
          role: 'MEMBER',
          joinedAt: '2026-12-01T08:10:00Z',
        },
        {
          userId: usman.id,
          name: usman.name,
          email: usman.email,
          initials: 'US',
          avatarTone: 'slate',
          role: 'MEMBER',
          joinedAt: '2026-12-01T08:15:00Z',
        },
      ],
    },
    {
      id: 'g-flat4b',
      name: 'Hostel Flat 4B',
      description: 'Shared internet, electricity, and monthly kitchen staples.',
      category: 'HOME',
      coverVariant: 'apartment',
      currency: 'PKR',
      totalSpentMinor: 0,
      userNetBalanceMinor: 0,
      createdAt: '2026-10-05T10:00:00Z',
      members: [
        {
          userId: abdullah.id,
          name: abdullah.name,
          email: abdullah.email,
          initials: 'AZ',
          avatarTone: 'crimson',
          role: 'OWNER',
          joinedAt: '2026-10-05T10:00:00Z',
        },
        {
          userId: ahmed.id,
          name: ahmed.name,
          email: ahmed.email,
          initials: 'AH',
          avatarTone: 'crimson',
          role: 'MEMBER',
          joinedAt: '2026-10-05T10:05:00Z',
        },
        {
          userId: usman.id,
          name: usman.name,
          email: usman.email,
          initials: 'US',
          avatarTone: 'zinc',
          role: 'MEMBER',
          joinedAt: '2026-10-05T10:10:00Z',
        },
      ],
    },
  ];

  // University Friends math produces exact reference balances:
  // Abdullah +Rs. 1,200 | Ahmed -Rs. 800 | Ali -Rs. 400 | Hamza Rs. 0
  const expenses: Expense[] = [
    {
      id: 'e-pizza',
      groupId: 'g-university',
      groupName: 'University Friends',
      description: 'Pizza Dinner',
      category: 'FOOD',
      amountMinor: 400_000,
      currency: 'PKR',
      paidByUserId: abdullah.id,
      paidByName: abdullah.name,
      paidByInitials: 'AZ',
      splitType: 'EQUAL',
      expenseDate: '2026-12-30',
      createdAt: '2026-12-30T20:15:00Z',
      splits: [
        { userId: abdullah.id, userName: abdullah.name, userInitials: 'AZ', amountMinor: 100_000 },
        { userId: ahmed.id, userName: ahmed.name, userInitials: 'AH', amountMinor: 100_000 },
        { userId: ali.id, userName: ali.name, userInitials: 'AL', amountMinor: 100_000 },
        { userId: hamza.id, userName: hamza.name, userInitials: 'HM', amountMinor: 100_000 },
      ],
    },
    {
      id: 'e-fuel',
      groupId: 'g-university',
      groupName: 'University Friends',
      description: 'Fuel',
      category: 'FUEL',
      amountMinor: 250_000,
      currency: 'PKR',
      paidByUserId: ahmed.id,
      paidByName: ahmed.name,
      paidByInitials: 'AH',
      splitType: 'EXACT',
      expenseDate: '2026-12-28',
      createdAt: '2026-12-28T17:40:00Z',
      splits: [
        { userId: abdullah.id, userName: abdullah.name, userInitials: 'AZ', amountMinor: 100_000 },
        { userId: ahmed.id, userName: ahmed.name, userInitials: 'AH', amountMinor: 70_000 },
        { userId: ali.id, userName: ali.name, userInitials: 'AL', amountMinor: 40_000 },
        { userId: hamza.id, userName: hamza.name, userInitials: 'HM', amountMinor: 40_000 },
      ],
    },
    {
      id: 'e-groceries',
      groupId: 'g-university',
      groupName: 'University Friends',
      description: 'Groceries',
      category: 'GROCERIES',
      amountMinor: 320_000,
      currency: 'PKR',
      paidByUserId: hamza.id,
      paidByName: hamza.name,
      paidByInitials: 'HM',
      splitType: 'PERCENTAGE',
      expenseDate: '2026-12-25',
      createdAt: '2026-12-25T14:20:00Z',
      splits: [
        { userId: abdullah.id, userName: abdullah.name, userInitials: 'AZ', amountMinor: 80_000, percentage: 25 },
        { userId: ahmed.id, userName: ahmed.name, userInitials: 'AH', amountMinor: 160_000, percentage: 50 },
        { userId: hamza.id, userName: hamza.name, userInitials: 'HM', amountMinor: 80_000, percentage: 25 },
      ],
    },
    {
      id: 'e-hunza-hotel',
      groupId: 'g-hunza',
      groupName: 'Hunza Road Trip',
      description: 'Karimabad Lodge (2 Nights)',
      category: 'STAY',
      amountMinor: 1_800_000,
      currency: 'PKR',
      paidByUserId: abdullah.id,
      paidByName: abdullah.name,
      paidByInitials: 'AZ',
      splitType: 'EQUAL',
      expenseDate: '2026-12-20',
      createdAt: '2026-12-20T19:00:00Z',
      splits: [
        { userId: abdullah.id, userName: abdullah.name, userInitials: 'AZ', amountMinor: 600_000 },
        { userId: bilal.id, userName: bilal.name, userInitials: 'BL', amountMinor: 600_000 },
        { userId: usman.id, userName: usman.name, userInitials: 'US', amountMinor: 600_000 },
      ],
    },
    {
      id: 'e-hunza-jeep',
      groupId: 'g-hunza',
      groupName: 'Hunza Road Trip',
      description: 'Attabad Lake Jeep Rental',
      category: 'TRANSPORT',
      amountMinor: 900_000,
      currency: 'PKR',
      paidByUserId: bilal.id,
      paidByName: bilal.name,
      paidByInitials: 'BL',
      splitType: 'EQUAL',
      expenseDate: '2026-12-21',
      createdAt: '2026-12-21T12:30:00Z',
      splits: [
        { userId: abdullah.id, userName: abdullah.name, userInitials: 'AZ', amountMinor: 300_000 },
        { userId: bilal.id, userName: bilal.name, userInitials: 'BL', amountMinor: 300_000 },
        { userId: usman.id, userName: usman.name, userInitials: 'US', amountMinor: 300_000 },
      ],
    },
    {
      id: 'e-flat-wifi',
      groupId: 'g-flat4b',
      groupName: 'Hostel Flat 4B',
      description: 'Fiber Internet & Electricity',
      category: 'UTILITIES',
      amountMinor: 1_200_000,
      currency: 'PKR',
      paidByUserId: usman.id,
      paidByName: usman.name,
      paidByInitials: 'US',
      splitType: 'EQUAL',
      expenseDate: '2026-12-18',
      createdAt: '2026-12-18T11:00:00Z',
      splits: [
        { userId: abdullah.id, userName: abdullah.name, userInitials: 'AZ', amountMinor: 400_000 },
        { userId: ahmed.id, userName: ahmed.name, userInitials: 'AH', amountMinor: 400_000 },
        { userId: usman.id, userName: usman.name, userInitials: 'US', amountMinor: 400_000 },
      ],
    },
  ];

  const settlements: Settlement[] = [
    {
      id: 's-ali-hamza',
      groupId: 'g-university',
      groupName: 'University Friends',
      fromUserId: ali.id,
      fromUserName: ali.name,
      toUserId: hamza.id,
      toUserName: hamza.name,
      amountMinor: 100_000,
      currency: 'PKR',
      method: 'MOBILE_WALLET',
      note: 'JazzCash transfer for groceries share',
      settledAt: '2026-12-26',
    },
    {
      id: 's-bilal-abdullah',
      groupId: 'g-hunza',
      groupName: 'Hunza Road Trip',
      fromUserId: bilal.id,
      fromUserName: bilal.name,
      toUserId: abdullah.id,
      toUserName: abdullah.name,
      amountMinor: 300_000,
      currency: 'PKR',
      method: 'BANK_TRANSFER',
      note: 'Partial lodge share',
      settledAt: '2026-12-23',
    },
  ];

  return {
    users: [abdullah, ahmed, ali, hamza, bilal, usman],
    groups,
    expenses,
    settlements,
  };
}
