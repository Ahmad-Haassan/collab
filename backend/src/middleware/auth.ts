import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { HttpError } from '../utils/errors.js';

export interface AuthenticatedRequest extends Request {
  userId?: string;
}

export function signAuthToken(userId: string): string {
  return jwt.sign({ sub: userId }, config.jwtSecret, { expiresIn: '7d' });
}

export function requireAuth(req: AuthenticatedRequest, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    next(new HttpError(401, 'Missing or invalid authorization token.'));
    return;
  }

  const token = header.slice('Bearer '.length).trim();
  try {
    const payload = jwt.verify(token, config.jwtSecret) as { sub?: string };
    if (!payload.sub) {
      next(new HttpError(401, 'Invalid token payload.'));
      return;
    }
    req.userId = payload.sub;
    next();
  } catch {
    next(new HttpError(401, 'Session expired. Please sign in again.'));
  }
}
