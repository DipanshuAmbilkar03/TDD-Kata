export const EVENT_CATEGORIES = [
  'concert',
  'conference',
  'sports',
  'theatre',
  'comedy',
  'workshop',
  'festival',
] as const;

export type EventCategory = (typeof EVENT_CATEGORIES)[number];
export type UserRole = 'user' | 'admin';
export type BookingStatus = 'confirmed' | 'cancelled';

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export interface EventRecord {
  id: string;
  event_code: string;
  name: string;
  description: string;
  venue: string;
  category: EventCategory;
  start_at: Date;
  ticket_price: string;
  seats_total: number;
  seats_available: number;
  created_by: string | null;
  created_at: Date;
  updated_at: Date;
  deleted_at: Date | null;
}

export interface EventDto {
  id: string;
  eventCode: string;
  name: string;
  description: string;
  venue: string;
  category: EventCategory;
  startAt: string;
  ticketPrice: number;
  seatsTotal: number;
  seatsAvailable: number;
  hasStarted: boolean;
  isSoldOut: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface BookingRecord {
  id: string;
  booking_ref: string;
  user_id: string;
  event_id: string;
  tickets: number;
  total_price: string;
  status: BookingStatus;
  booked_at: Date;
  cancelled_at: Date | null;
}

export interface BookingWithEventRow extends BookingRecord {
  event_code: string;
  event_name: string;
  event_venue: string;
  event_category: EventCategory;
  event_start_at: Date;
  event_ticket_price: string;
  event_deleted_at: Date | null;
}

export interface BookingDto {
  id: string;
  reference: string;
  tickets: number;
  totalPrice: number;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt: string | null;
  canCancel: boolean;
  event: {
    id: string;
    eventCode: string;
    name: string;
    venue: string;
    category: EventCategory;
    startAt: string;
    ticketPrice: number;
    hasStarted: boolean;
  };
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}
