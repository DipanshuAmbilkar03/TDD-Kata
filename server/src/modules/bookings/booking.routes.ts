import { Router } from 'express';
import { authenticate, requireAdmin } from '../../middleware/auth';
import { adminLimiter, bookingLimiter } from '../../middleware/security';
import { asyncHandler } from '../../utils/asyncHandler';
import { addSeats, bookEvent, cancel, myBookings } from './booking.controller';

export const bookingRouter = Router();

bookingRouter.post('/events/:id/book', authenticate, bookingLimiter, asyncHandler(bookEvent));
bookingRouter.post(
  '/events/:id/add-seats',
  authenticate,
  requireAdmin,
  adminLimiter,
  asyncHandler(addSeats),
);
bookingRouter.get('/bookings/me', authenticate, asyncHandler(myBookings));
bookingRouter.post('/bookings/:id/cancel', authenticate, bookingLimiter, asyncHandler(cancel));
