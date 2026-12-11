import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { EventItem } from '@/types';
import { EventCard } from './event-card';

const event: EventItem = {
  id: '51d6f6b8-4f10-4b9e-b86f-9a2c18f2c2f1',
  eventCode: 'TST-101',
  name: 'A Night of Low Light',
  description: 'An intimate show in a small room.',
  venue: 'The Attic',
  category: 'concert',
  startAt: new Date(2027, 1, 14, 19, 30).toISOString(),
  ticketPrice: 42.5,
  seatsTotal: 100,
  seatsAvailable: 40,
  hasStarted: false,
  isSoldOut: false,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

describe('EventCard', () => {
  it('shows the date, venue, price, and remaining seats', () => {
    render(<EventCard event={event} onSelect={() => undefined} />);

    expect(screen.getByRole('heading', { name: 'A Night of Low Light' })).toBeInTheDocument();
    expect(screen.getByText('The Attic')).toBeInTheDocument();
    expect(screen.getByText('₹42.50')).toBeInTheDocument();
    expect(screen.getByText('40 open')).toBeInTheDocument();
    expect(screen.getByText('TST-101')).toBeInTheDocument();
  });

  it('passes the event back when selected', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<EventCard event={event} onSelect={onSelect} />);

    await user.click(screen.getByRole('button', { name: /A Night of Low Light at The Attic/i }));
    expect(onSelect).toHaveBeenCalledWith(event, expect.any(HTMLButtonElement));
  });

  it('marks sold-out events without hiding the details', () => {
    render(
      <EventCard
        event={{ ...event, seatsAvailable: 0, isSoldOut: true }}
        onSelect={() => undefined}
      />,
    );

    expect(screen.getByText('Sold out')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'A Night of Low Light' })).toBeInTheDocument();
  });
});
