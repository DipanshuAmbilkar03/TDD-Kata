import { Router } from 'express';
import { authenticate, requireAdmin } from '../../middleware/auth';
import { adminLimiter } from '../../middleware/security';
import { asyncHandler } from '../../utils/asyncHandler';
import { adminStats } from '../events/event.controller';

export const adminRouter = Router();

adminRouter.get('/stats', authenticate, requireAdmin, adminLimiter, asyncHandler(adminStats));
