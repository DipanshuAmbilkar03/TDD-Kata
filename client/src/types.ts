export const CATEGORIES = [
  'concert',
  'conference',
  'sports',
  'theatre',
  'comedy',
  'workshop',
  'festival',
] as const;

export type Category = (typeof CATEGORIES)[number];
export type UserRole = 'user' | 'admin';
export type BookingStatus = 'confirmed' | 'cancelled';

export const CATEGORY_LABELS: Record<Category, string> = {
  concert: 'Concert',
  conference: 'Conference',
  sports: 'Sport',
  theatre: 'Theatre',
  comedy: 'Comedy',
  workshop: 'Workshop',
  festival: 'Festival',
};

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export interface EventItem {
  id: string;
  eventCode: string;
  name: string;
  description: string;
  venue: string;
  category: Category;
  startAt: string;
  ticketPrice: number;
  seatsTotal: number;
  seatsAvailable: number;
  hasStarted: boolean;
  isSoldOut: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface BookingItem {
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
    category: Category;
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

export interface AuthSession {
  user: User;
  accessToken: string;
}

export interface ListResponse<T> {
  data: T[];
  meta: PaginationMeta;
}

export interface DataResponse<T> {
  data: T;
}

export interface AdminStats {
  upcomingEvents: number;
  totalEvents: number;
  confirmedBookings: number;
  ticketsSold: number;
  revenue: number;
}

export interface ValidationField {
  path: string;
  message: string;
}
