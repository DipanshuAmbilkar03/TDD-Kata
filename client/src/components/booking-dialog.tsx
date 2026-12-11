import { useState, type RefObject } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, Check, Minus, Plus, Ticket } from 'lucide-react';
import { toast } from 'sonner';
import { asApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { formatFullDate, formatPrice } from '@/lib/format';
import { useBookTickets } from '@/lib/queries';
import type { BookingItem, EventItem } from '@/types';
import { Button } from './ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from './ui/dialog';

interface BookingDialogProps {
  event: EventItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  returnFocusRef?: RefObject<HTMLElement | null>;
}

export function BookingDialog({ event, open, onOpenChange, returnFocusRef }: BookingDialogProps) {
  const { user } = useAuth();
  const location = useLocation();
  const bookTickets = useBookTickets();
  const [tickets, setTickets] = useState(1);
  const [confirmation, setConfirmation] = useState<BookingItem | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!event) return null;

  const maxTickets = Math.max(1, Math.min(event.seatsAvailable, 12));
  const total = Math.round(event.ticketPrice * tickets * 100) / 100;
  const unavailable = event.hasStarted || event.isSoldOut;

  function changeTickets(next: number) {
    setTickets(Math.max(1, Math.min(maxTickets, Number.isFinite(next) ? Math.trunc(next) : 1)));
  }

  async function handleBook() {
    if (!user) return;
    setError(null);
    try {
      const booking = await bookTickets.mutateAsync({ eventId: event!.id, tickets });
      setConfirmation(booking);
      toast.success('Booking confirmed. Your seat is held.');
    } catch (cause) {
      setError(asApiError(cause).message);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-w-xl p-0 sm:p-0"
        onCloseAutoFocus={(event) => {
          if (!returnFocusRef?.current) return;
          event.preventDefault();
          const target = returnFocusRef.current;
          window.setTimeout(() => target.focus(), 0);
        }}
      >
        <div className="border-b border-ink/12 bg-paper px-6 py-5 sm:px-8">
          <p className="label-caps text-accent-deep">
            {confirmation ? 'Seats held' : 'Book tickets'}
          </p>
          {confirmation ? (
            <>
              <DialogTitle className="mt-2 pr-6 text-3xl leading-none">You&apos;re in.</DialogTitle>
              <DialogDescription className="mt-2.5 text-[0.82rem]">
                Keep the stub below — it is your reference for the night.
              </DialogDescription>
            </>
          ) : (
            <>
              <DialogTitle className="mt-2 pr-6 text-3xl leading-none">{event.name}</DialogTitle>
              <DialogDescription className="mt-2.5 text-[0.82rem]">
                {formatFullDate(event.startAt)} · {event.venue}
              </DialogDescription>
              {event.description && (
                <p className="mt-3 border-l-2 border-accent pl-3 text-[0.82rem] leading-relaxed text-ink-soft">
                  {event.description}
                </p>
              )}
            </>
          )}
        </div>

        {confirmation ? (
          <ConfirmationView booking={confirmation} onDone={() => onOpenChange(false)} />
        ) : (
          <div className="px-6 py-5 sm:px-8">
            <dl className="space-y-2.5 text-sm">
              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-muted">Event code</dt>
                <dd className="font-mono text-[0.72rem] font-bold uppercase tracking-[0.12em] text-ink">
                  {event.eventCode}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-muted">Price per ticket</dt>
                <dd className="font-semibold text-ink">{formatPrice(event.ticketPrice)}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-muted">Availability</dt>
                <dd className="font-medium text-ink">
                  {unavailable
                    ? event.hasStarted
                      ? 'This event has already started'
                      : 'Sold out'
                    : `${event.seatsAvailable} of ${event.seatsTotal} seats open`}
                </dd>
              </div>
            </dl>

            <div className="perforation my-5" aria-hidden="true" />

            {unavailable ? (
              <p className="rounded-[4px] border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger-deep">
                {event.hasStarted
                  ? 'Ticket sales closed when this event started.'
                  : 'Every seat has gone. Try another night.'}
              </p>
            ) : !user ? (
              <div className="rounded-[4px] border border-ink/15 bg-paper px-5 py-5">
                <p className="flex items-center gap-2 font-display text-lg font-semibold text-ink">
                  <Ticket className="h-4 w-4 text-accent" aria-hidden="true" />
                  Sign in to take a seat
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">
                  Your booking sits in your account, so you can add seats or cancel without an email
                  chain.
                </p>
                <Button asChild className="mt-4 w-full" variant="primary">
                  <Link to="/login" state={{ from: location.pathname }}>
                    Sign in to book
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
                <p className="mt-3 text-center text-xs text-muted">
                  New here?{' '}
                  <Link
                    to="/register"
                    state={{ from: location.pathname }}
                    className="font-semibold text-ink underline decoration-accent decoration-2 underline-offset-2"
                  >
                    Create an account
                  </Link>
                </p>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="label-caps text-muted">Tickets</p>
                    <p className="mt-1 text-xs text-muted">
                      {event.seatsAvailable <= 12
                        ? `Only ${event.seatsAvailable} left`
                        : 'Up to 12 at a time'}
                    </p>
                  </div>
                  <div className="flex items-center overflow-hidden rounded-[4px] border border-ink/25 bg-paper-2">
                    <button
                      type="button"
                      onClick={() => changeTickets(tickets - 1)}
                      disabled={tickets <= 1}
                      className="flex h-11 w-11 items-center justify-center text-ink transition-colors hover:bg-ink hover:text-paper disabled:pointer-events-none disabled:opacity-30"
                      aria-label="Remove one ticket"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span
                      className="flex h-11 w-14 items-center justify-center border-x border-ink/25 font-mono text-base font-bold"
                      aria-live="polite"
                    >
                      {tickets}
                    </span>
                    <button
                      type="button"
                      onClick={() => changeTickets(tickets + 1)}
                      disabled={tickets >= maxTickets}
                      className="flex h-11 w-11 items-center justify-center text-ink transition-colors hover:bg-ink hover:text-paper disabled:pointer-events-none disabled:opacity-30"
                      aria-label="Add one ticket"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-5 flex items-end justify-between border-t border-ink/15 pt-4">
                  <div>
                    <p className="label-caps text-muted">Total</p>
                    <p className="mt-1 font-display text-3xl font-semibold leading-none text-ink">
                      {formatPrice(total)}
                    </p>
                  </div>
                  <p className="max-w-40 text-right text-[0.68rem] leading-relaxed text-muted">
                    No booking fee. Cancel free until the doors open.
                  </p>
                </div>

                {error && (
                  <p
                    role="alert"
                    className="mt-4 rounded-[4px] border border-danger/35 bg-danger/5 px-4 py-2.5 text-sm text-danger-deep"
                  >
                    {error}
                  </p>
                )}

                <Button
                  variant="accent"
                  size="lg"
                  className="mt-5 w-full"
                  onClick={() => void handleBook()}
                  disabled={bookTickets.isPending}
                >
                  {bookTickets.isPending ? (
                    'Holding your seat…'
                  ) : (
                    <>
                      Confirm {tickets} {tickets === 1 ? 'ticket' : 'tickets'}
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </>
                  )}
                </Button>
              </>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function ConfirmationView({ booking, onDone }: { booking: BookingItem; onDone: () => void }) {
  return (
    <div className="px-6 py-6 sm:px-8">
      <div className="die-cut animate-stamp relative rounded-[4px] border border-ink/25 bg-paper-2 p-5 shadow-lift-sm">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="label-caps text-moss">Admit · Confirmed</p>
            <p className="mt-1.5 font-display text-2xl font-semibold leading-tight text-ink">
              {booking.event.name}
            </p>
            <p className="mt-1 text-sm text-muted">
              {formatFullDate(booking.event.startAt)} · {booking.event.venue}
            </p>
          </div>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-moss/50 text-moss">
            <Check className="h-5 w-5" aria-hidden="true" />
          </span>
        </div>
        <div className="perforation my-4" aria-hidden="true" />
        <div className="grid grid-cols-3 gap-3">
          <div>
            <p className="label-caps text-muted">Reference</p>
            <p className="mt-1 font-mono text-[0.72rem] font-bold tracking-[0.04em] text-ink">
              {booking.reference}
            </p>
          </div>
          <div>
            <p className="label-caps text-muted">Tickets</p>
            <p className="mt-1 font-mono text-[0.72rem] font-bold text-ink">{booking.tickets}</p>
          </div>
          <div>
            <p className="label-caps text-muted">Total</p>
            <p className="mt-1 font-mono text-[0.72rem] font-bold text-ink">
              {formatPrice(booking.totalPrice)}
            </p>
          </div>
        </div>
        <div className="barcode mt-5 h-8 text-ink/70" aria-hidden="true" />
      </div>

      <p className="mt-4 text-center text-sm leading-relaxed text-muted">
        Keep this reference. You can cancel from{' '}
        <Link
          to="/bookings"
          className="font-semibold text-ink underline decoration-accent decoration-2 underline-offset-2"
        >
          My bookings
        </Link>{' '}
        until the event starts.
      </p>

      <div className="mt-5 flex flex-col gap-2 sm:flex-row">
        <Button asChild variant="primary" className="flex-1">
          <Link to="/bookings" onClick={onDone}>
            View my bookings
          </Link>
        </Button>
        <Button variant="outline" className="flex-1" onClick={onDone}>
          Back to the calendar
        </Button>
      </div>
    </div>
  );
}
