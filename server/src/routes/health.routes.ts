import { Router } from 'express';
import { checkDatabase } from '../db/pool';

export const healthRouter = Router();

healthRouter.get('/', async (_req, res) => {
  const database = await checkDatabase();
  res.status(database ? 200 : 503).json({
    status: database ? 'ok' : 'degraded',
    database: database ? 'up' : 'down',
    uptime: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});
