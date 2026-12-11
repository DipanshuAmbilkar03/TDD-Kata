import { Router } from 'express';
import { authenticate, optionalAuthenticate, requireAdmin } from '../../middleware/auth';
import { adminLimiter } from '../../middleware/security';
import { asyncHandler } from '../../utils/asyncHandler';
import {
  createEvent,
  deleteEvent,
  getEventById,
  listEvents,
  searchEvents,
  updateEvent,
} from './event.controller';

export const eventRouter = Router();

eventRouter.get('/', asyncHandler(listEvents));
eventRouter.get('/search', optionalAuthenticate, asyncHandler(searchEvents));
eventRouter.get('/:id', asyncHandler(getEventById));

eventRouter.post('/', authenticate, requireAdmin, adminLimiter, asyncHandler(createEvent));
eventRouter.put('/:id', authenticate, requireAdmin, adminLimiter, asyncHandler(updateEvent));
eventRouter.delete('/:id', authenticate, requireAdmin, adminLimiter, asyncHandler(deleteEvent));
