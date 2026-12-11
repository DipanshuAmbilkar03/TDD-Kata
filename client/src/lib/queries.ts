import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from './api';
import type { AdminStats, BookingItem, Category, EventItem, ListResponse } from '@/types';

export type EventSort = 'date_asc' | 'date_desc' | 'price_asc' | 'price_desc' | 'newest';

export interface EventFilters {
  q?: string;
  category?: Category | 'all';
  sort?: EventSort;
  page?: number;
  limit?: number;
  includePast?: boolean;
  minPrice?: number;
  maxPrice?: number;
}

function toQuery(params: Record<string, string | number | boolean | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === '' || value === 'all' || value === false) continue;
    search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `?${query}` : '';
}

export function useEvents(filters: EventFilters) {
  return useQuery({
    queryKey: ['events', filters],
    queryFn: () =>
      apiRequest<ListResponse<EventItem>>(
        `/api/events/search${toQuery({
          q: filters.q,
          category: filters.category,
          sort: filters.sort,
          page: filters.page ?? 1,
          limit: filters.limit ?? 9,
          includePast: filters.includePast,
          minPrice: filters.minPrice,
          maxPrice: filters.maxPrice,
        })}`,
      ),
    staleTime: 30_000,
    placeholderData: (previous) => previous,
  });
}

export function useMyBookings(enabled: boolean) {
  return useQuery({
    queryKey: ['bookings', 'mine'],
    queryFn: () => apiRequest<ListResponse<BookingItem>>('/api/bookings/me?limit=50'),
    enabled,
    staleTime: 15_000,
  });
}

export function useBookTickets() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: { eventId: string; tickets: number }) =>
      apiRequest<BookingItem>(`/api/events/${input.eventId}/book`, {
        method: 'POST',
        body: { tickets: input.tickets },
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['events'] });
      void queryClient.invalidateQueries({ queryKey: ['bookings'] });
    },
  });
}

export function useCancelBooking() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (bookingId: string) =>
      apiRequest<BookingItem>(`/api/bookings/${bookingId}/cancel`, { method: 'POST' }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['bookings'] });
      void queryClient.invalidateQueries({ queryKey: ['events'] });
    },
  });
}

export function useAdminStats(enabled: boolean) {
  return useQuery({
    queryKey: ['admin', 'stats'],
    queryFn: () => apiRequest<AdminStats>('/api/admin/stats'),
    enabled,
  });
}

export function useAdminEvents(filters: EventFilters, enabled: boolean) {
  return useQuery({
    queryKey: ['admin', 'events', filters],
    queryFn: () =>
      apiRequest<ListResponse<EventItem>>(
        `/api/events/search${toQuery({
          q: filters.q,
          category: filters.category,
          sort: filters.sort ?? 'date_asc',
          page: filters.page ?? 1,
          limit: filters.limit ?? 50,
          includePast: true,
        })}`,
      ),
    enabled,
    placeholderData: (previous) => previous,
  });
}

export interface EventPayload {
  eventCode: string;
  name: string;
  description: string;
  venue: string;
  category: Category;
  startAt: string;
  ticketPrice: number;
  seatsTotal: number;
}

export function useCreateEvent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: EventPayload) =>
      apiRequest<EventItem>('/api/events', { method: 'POST', body: payload }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin'] });
      void queryClient.invalidateQueries({ queryKey: ['events'] });
    },
  });
}

export function useUpdateEvent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: { id: string; payload: Partial<EventPayload> }) =>
      apiRequest<EventItem>(`/api/events/${input.id}`, {
        method: 'PUT',
        body: input.payload,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin'] });
      void queryClient.invalidateQueries({ queryKey: ['events'] });
    },
  });
}

export function useDeleteEvent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (eventId: string) =>
      apiRequest<void>(`/api/events/${eventId}`, { method: 'DELETE' }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin'] });
      void queryClient.invalidateQueries({ queryKey: ['events'] });
    },
  });
}

export function useAddSeats() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: { eventId: string; seats: number }) =>
      apiRequest<EventItem>(`/api/events/${input.eventId}/add-seats`, {
        method: 'POST',
        body: { seats: input.seats },
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin'] });
      void queryClient.invalidateQueries({ queryKey: ['events'] });
    },
  });
}
