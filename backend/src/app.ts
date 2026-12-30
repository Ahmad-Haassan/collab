import express from 'express';
import cors from 'cors';
import type { DatabaseSync } from 'node:sqlite';
import { config } from './config.js';
import { createAuthRouter } from './routes/authRoutes.js';
import { createBalanceRouter } from './routes/balanceRoutes.js';
import { createExpenseRouter } from './routes/expenseRoutes.js';
import { createGroupRouter } from './routes/groupRoutes.js';
import { createSettlementRouter } from './routes/settlementRoutes.js';
import { errorHandler } from './utils/errors.js';

export function createApp(db: DatabaseSync) {
  const app = express();

  app.use(
    cors({
      origin: config.corsOrigin,
      credentials: true,
    }),
  );
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'billsplit-backend' });
  });

  app.use('/api/auth', createAuthRouter(db));
  app.use('/api/groups', createGroupRouter(db));
  app.use('/api/expenses', createExpenseRouter(db));
  app.use('/api/balances', createBalanceRouter(db));
  app.use('/api/settlements', createSettlementRouter(db));

  app.use((_req, res) => {
    res.status(404).json({ message: 'Endpoint not found.' });
  });

  app.use(errorHandler);

  return app;
}
