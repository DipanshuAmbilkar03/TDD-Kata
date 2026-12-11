import { MemoryRouter } from 'react-router-dom';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { BookingItem, EventItem } from '@/types';
import { BookingDialog } from './booking-dialog';

const mocks = vi.hoisted(() => ({
  mutateAsync: vi.fn(),
  reset: vi.fn(),
  authUser: {
    id: 'user-1',
    name: 'Maya Chen',
    email: 'maya@example.com',
    role: 'user',
    createdAt: '',
  } as { id: string; name: string; email: string; role: string; createdAt: string } | null,
}));

vi.mock('@/lib/auth', () => ({
  useAuth: () => ({ user: mocks.authUser }),
}));

vi.mock('@/lib/queries', () => ({
  useBookTickets: () => ({
    mutateAsync: mocks.mutateAsync,
    reset: mocks.reset,
    isPending: false,
  }),
}));

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const event: EventItem = {
  id: 'a8a3f9e9-8d3f-4f4c-bb3c-5f7a1c3e2d10',
  eventCode: 'MER-101',
  name: 'Midnight at the Meridian',
  description: 'An after-hours concert.',
  venue: 'Meridian Hall',
  category: 'concert',
  startAt: new Date(2027, 1, 14, 19, 30).toISOString(),
  ticketPrice: 65,
  seatsTotal: 240,
  seatsAvailable: 120,
  hasStarted: false,
  isSoldOut: false,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

const booking: BookingItem = {
  id: 'b1',
  reference: 'AO-ABC123DEF4',
  tickets: 2,
  totalPrice: 130,
  status: 'confirmed',
  bookedAt: new Date().toISOString(),
  cancelledAt: null,
  canCancel: true,
  event: {
    id: event.id,
    eventCode: event.eventCode,
    name: event.name,
    venue: event.venue,
    category: event.category,
    startAt: event.startAt,
    ticketPrice: event.ticketPrice,
    hasStarted: false,
  },
};

function renderDialog() {
  return render(
    <MemoryRouter>
      <BookingDialog event={event} open onOpenChange={() => undefined} />
    </MemoryRouter>,
  );
}

describe('BookingDialog', () => {
  beforeEach(() => {
    mocks.authUser = {
      id: 'user-1',
      name: 'Maya Chen',
      email: 'maya@example.com',
      role: 'user',
      createdAt: '',
    };
  });

  it('updates the total as tickets are added and books the selected count', async () => {
    const user = userEvent.setup();
    mocks.mutateAsync.mockResolvedValue(booking);

    renderDialog();
    expect(screen.getByRole('heading', { name: 'Midnight at the Meridian' })).toBeInTheDocument();
    expect(screen.getAllByText('$65').length).toBeGreaterThan(0);

    await user.click(screen.getByRole('button', { name: 'Add one ticket' }));
    expect(screen.getByText('$130')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Confirm 2 tickets/i }));

    await waitFor(() => {
      expect(mocks.mutateAsync).toHaveBeenCalledWith({ eventId: event.id, tickets: 2 });
    });
    expect(await screen.findByText("You're in.")).toBeInTheDocument();
    expect(screen.getByText('AO-ABC123DEF4')).toBeInTheDocument();
  });

  it('asks guests to sign in instead of showing the checkout', () => {
    mocks.authUser = null;
    renderDialog();
    expect(screen.getByText('Sign in to take a seat')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Confirm/i })).not.toBeInTheDocument();
  });

  it('does not let the count drop below one', async () => {
    const user = userEvent.setup();
    renderDialog();
    const minus = screen.getByRole('button', { name: 'Remove one ticket' });
    expect(minus).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Add one ticket' }));
    expect(minus).toBeEnabled();
  });
});
