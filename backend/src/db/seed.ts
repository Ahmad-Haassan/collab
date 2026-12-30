import type { DatabaseSync } from 'node:sqlite';
import { hashPassword } from '../utils/password.js';

export function seedIfEmpty(db: DatabaseSync): void {
  const row = db.prepare('SELECT COUNT(*) AS count FROM users').get() as { count: number };
  if (row.count > 0) return;

  const now = new Date().toISOString();
  const demoHash = hashPassword('Password123!');

  const insertUser = db.prepare(
    `INSERT INTO users (id, name, email, password_hash, initials, default_currency, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  );

  const users = [
    ['u-abdullah', 'Abdullah', 'abdullah@example.com', 'AZ'],
    ['u-ahmed', 'Ahmed', 'ahmed@example.com', 'AH'],
    ['u-ali', 'Ali', 'ali@example.com', 'AL'],
    ['u-hamza', 'Hamza', 'hamza@example.com', 'HM'],
    ['u-bilal', 'Bilal', 'bilal@example.com', 'BL'],
    ['u-usman', 'Usman', 'usman@example.com', 'US'],
  ] as const;

  for (const [id, name, email, initials] of users) {
    insertUser.run(id, name, email, demoHash, initials, 'PKR', now);
  }

  const insertGroup = db.prepare(
    `INSERT INTO groups (id, name, description, category, cover_variant, currency, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  );

  insertGroup.run(
    'g-university',
    'University Friends',
    'Semester dinners, rides, and weekend errands around Lahore.',
    'FRIENDS',
    'lahore',
    'PKR',
    '2026-11-10T09:00:00Z',
  );
  insertGroup.run(
    'g-hunza',
    'Hunza Road Trip',
    'Four-day northern trip fuel, hotel rooms, and highway stops.',
    'TRIP',
    'mountains',
    'PKR',
    '2026-12-01T08:00:00Z',
  );
  insertGroup.run(
    'g-flat4b',
    'Hostel Flat 4B',
    'Shared internet, electricity, and monthly kitchen staples.',
    'HOME',
    'apartment',
    'PKR',
    '2026-10-05T10:00:00Z',
  );

  const insertMember = db.prepare(
    `INSERT INTO group_members (group_id, user_id, role, avatar_tone, joined_at)
     VALUES (?, ?, ?, ?, ?)`,
  );

  // University Friends
  insertMember.run('g-university', 'u-abdullah', 'OWNER', 'crimson', '2026-11-10T09:00:00Z');
  insertMember.run('g-university', 'u-ahmed', 'MEMBER', 'crimson', '2026-11-10T09:05:00Z');
  insertMember.run('g-university', 'u-ali', 'MEMBER', 'slate', '2026-11-10T09:10:00Z');
  insertMember.run('g-university', 'u-hamza', 'MEMBER', 'zinc', '2026-11-10T09:15:00Z');

  // Hunza Road Trip
  insertMember.run('g-hunza', 'u-abdullah', 'OWNER', 'crimson', '2026-12-01T08:00:00Z');
  insertMember.run('g-hunza', 'u-bilal', 'MEMBER', 'crimson', '2026-12-01T08:10:00Z');
  insertMember.run('g-hunza', 'u-usman', 'MEMBER', 'slate', '2026-12-01T08:15:00Z');

  // Hostel Flat 4B
  insertMember.run('g-flat4b', 'u-abdullah', 'OWNER', 'crimson', '2026-10-05T10:00:00Z');
  insertMember.run('g-flat4b', 'u-ahmed', 'MEMBER', 'crimson', '2026-10-05T10:05:00Z');
  insertMember.run('g-flat4b', 'u-usman', 'MEMBER', 'zinc', '2026-10-05T10:10:00Z');

  const insertExpense = db.prepare(
    `INSERT INTO expenses (id, group_id, description, category, amount_minor, paid_by_user_id, split_type, expense_date, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  const insertSplit = db.prepare(
    `INSERT INTO expense_splits (expense_id, user_id, amount_minor, percentage)
     VALUES (?, ?, ?, ?)`,
  );

  // Pizza Dinner
  insertExpense.run(
    'e-pizza',
    'g-university',
    'Pizza Dinner',
    'FOOD',
    400_000,
    'u-abdullah',
    'EQUAL',
    '2026-12-30',
    '2026-12-30T20:15:00Z',
  );
  insertSplit.run('e-pizza', 'u-abdullah', 100_000, null);
  insertSplit.run('e-pizza', 'u-ahmed', 100_000, null);
  insertSplit.run('e-pizza', 'u-ali', 100_000, null);
  insertSplit.run('e-pizza', 'u-hamza', 100_000, null);

  // Fuel
  insertExpense.run(
    'e-fuel',
    'g-university',
    'Fuel',
    'FUEL',
    250_000,
    'u-ahmed',
    'EXACT',
    '2026-12-28',
    '2026-12-28T17:40:00Z',
  );
  insertSplit.run('e-fuel', 'u-abdullah', 100_000, null);
  insertSplit.run('e-fuel', 'u-ahmed', 70_000, null);
  insertSplit.run('e-fuel', 'u-ali', 40_000, null);
  insertSplit.run('e-fuel', 'u-hamza', 40_000, null);

  // Groceries
  insertExpense.run(
    'e-groceries',
    'g-university',
    'Groceries',
    'GROCERIES',
    320_000,
    'u-hamza',
    'PERCENTAGE',
    '2026-12-25',
    '2026-12-25T14:20:00Z',
  );
  insertSplit.run('e-groceries', 'u-abdullah', 80_000, 25);
  insertSplit.run('e-groceries', 'u-ahmed', 160_000, 50);
  insertSplit.run('e-groceries', 'u-hamza', 80_000, 25);

  // Hunza Hotel
  insertExpense.run(
    'e-hunza-hotel',
    'g-hunza',
    'Karimabad Lodge (2 Nights)',
    'STAY',
    1_800_000,
    'u-abdullah',
    'EQUAL',
    '2026-12-20',
    '2026-12-20T19:00:00Z',
  );
  insertSplit.run('e-hunza-hotel', 'u-abdullah', 600_000, null);
  insertSplit.run('e-hunza-hotel', 'u-bilal', 600_000, null);
  insertSplit.run('e-hunza-hotel', 'u-usman', 600_000, null);

  // Hunza Jeep
  insertExpense.run(
    'e-hunza-jeep',
    'g-hunza',
    'Attabad Lake Jeep Rental',
    'TRANSPORT',
    900_000,
    'u-bilal',
    'EQUAL',
    '2026-12-21',
    '2026-12-21T12:30:00Z',
  );
  insertSplit.run('e-hunza-jeep', 'u-abdullah', 300_000, null);
  insertSplit.run('e-hunza-jeep', 'u-bilal', 300_000, null);
  insertSplit.run('e-hunza-jeep', 'u-usman', 300_000, null);

  // Flat WiFi
  insertExpense.run(
    'e-flat-wifi',
    'g-flat4b',
    'Fiber Internet & Electricity',
    'UTILITIES',
    1_200_000,
    'u-usman',
    'EQUAL',
    '2026-12-18',
    '2026-12-18T11:00:00Z',
  );
  insertSplit.run('e-flat-wifi', 'u-abdullah', 400_000, null);
  insertSplit.run('e-flat-wifi', 'u-ahmed', 400_000, null);
  insertSplit.run('e-flat-wifi', 'u-usman', 400_000, null);

  const insertSettlement = db.prepare(
    `INSERT INTO settlements (id, group_id, from_user_id, to_user_id, amount_minor, method, note, settled_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );

  insertSettlement.run(
    's-ali-hamza',
    'g-university',
    'u-ali',
    'u-hamza',
    100_000,
    'MOBILE_WALLET',
    'JazzCash transfer for groceries share',
    '2026-12-26',
    '2026-12-26T10:00:00Z',
  );
  insertSettlement.run(
    's-bilal-abdullah',
    'g-hunza',
    'u-bilal',
    'u-abdullah',
    300_000,
    'BANK_TRANSFER',
    'Partial lodge share',
    '2026-12-23',
    '2026-12-23T15:00:00Z',
  );
}
