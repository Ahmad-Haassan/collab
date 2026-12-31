import { Router } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { z } from 'zod';
import { requireAuth, signAuthToken, type AuthenticatedRequest } from '../middleware/auth.js';
import { formatUser, type UserRow } from '../services/ledgerService.js';
import { HttpError } from '../utils/errors.js';
import { getInitials } from '../utils/formatters.js';
import { hashPassword, verifyPassword } from '../utils/password.js';

const registerSchema = z.object({
  name: z.string().trim().min(2),
  email: z.string().trim().email(),
  password: z.string().min(8),
  defaultCurrency: z.enum(['PKR', 'USD', 'EUR', 'GBP']).default('PKR'),
});

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

const patchMeSchema = z.object({
  defaultCurrency: z.enum(['PKR', 'USD', 'EUR', 'GBP']),
});

export function createAuthRouter(db: DatabaseSync): Router {
  const router = Router();

  router.post('/register', (req, res, next) => {
    try {
      const parsed = registerSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new HttpError(400, parsed.error.issues[0]?.message || 'Invalid registration data.');
      }

      const email = parsed.data.email.toLowerCase();
      const existing = db.prepare('SELECT id FROM users WHERE lower(email) = ?').get(email);
      if (existing) {
        throw new HttpError(409, 'An account with this email already exists.', {
          email: 'Email is already registered.',
        });
      }

      const id = `u-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const initials = getInitials(parsed.data.name);
      const passwordHash = hashPassword(parsed.data.password);
      const now = new Date().toISOString();

      db.prepare(
        `INSERT INTO users (id, name, email, password_hash, initials, default_currency, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      ).run(id, parsed.data.name, email, passwordHash, initials, parsed.data.defaultCurrency, now);

      const user = db
        .prepare('SELECT id, name, email, initials, default_currency FROM users WHERE id = ?')
        .get(id) as unknown as UserRow;

      res.status(201).json({
        token: signAuthToken(id),
        user: formatUser(user),
      });
    } catch (err) {
      next(err);
    }
  });

  router.post('/login', (req, res, next) => {
    try {
      const parsed = loginSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new HttpError(400, 'Enter a valid email and password.');
      }

      const email = parsed.data.email.toLowerCase();
      const row = db
        .prepare(
          'SELECT id, name, email, password_hash, initials, default_currency FROM users WHERE lower(email) = ?',
        )
        .get(email) as (UserRow & { password_hash: string }) | undefined;

      if (!row || !verifyPassword(parsed.data.password, row.password_hash)) {
        throw new HttpError(401, 'Invalid email or password.');
      }

      res.json({
        token: signAuthToken(row.id),
        user: formatUser(row),
      });
    } catch (err) {
      next(err);
    }
  });

  router.get('/me', requireAuth, (req: AuthenticatedRequest, res, next) => {
    try {
      const user = db
        .prepare('SELECT id, name, email, initials, default_currency FROM users WHERE id = ?')
        .get(req.userId!) as UserRow | undefined;

      if (!user) {
        throw new HttpError(401, 'User account not found.');
      }
      res.json(formatUser(user));
    } catch (err) {
      next(err);
    }
  });

  router.patch('/me', requireAuth, (req: AuthenticatedRequest, res, next) => {
    try {
      const parsed = patchMeSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new HttpError(400, 'Invalid currency value.');
      }

      db.prepare('UPDATE users SET default_currency = ? WHERE id = ?').run(
        parsed.data.defaultCurrency,
        req.userId!,
      );

      const user = db
        .prepare('SELECT id, name, email, initials, default_currency FROM users WHERE id = ?')
        .get(req.userId!) as UserRow | undefined;

      if (!user) throw new HttpError(401, 'User not found.');
      res.json(formatUser(user));
    } catch (err) {
      next(err);
    }
  });

  router.post('/logout', (_req, res) => {
    res.status(204).send();
  });

  return router;
}
