import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, Clock, MapPin, Ticket, TicketX } from 'lucide-react';
import { toast } from 'sonner';
import { asApiError } from '@/lib/api';
import { useMyBookings, useCancelBooking } from '@/lib/queries';
import {
  bookingDate,
  categoryLabel,
  formatDateBlock,
  formatFullDate,
  formatPrice,
} from '@/lib/format';
import type { BookingItem } from '@/types';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { PageLoader } from '@/components/ui/spinner';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

type Tab = 'all' | 'upcoming' | 'past' | 'cancelled';

const TABS: { value: Tab; label: string }[] = [
  { value: 'all', label: 'All stubs' },
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'past', label: 'Past' },
  { value: 'cancelled', label: 'Cancelled' },
];

function bookingTab(booking: BookingItem): Exclude<Tab, 'all'> {
  if (booking.status === 'cancelled') return 'cancelled';
  return booking.event.hasStarted ? 'past' : 'upcoming';
}

export function BookingsPage() {
  const bookings = useMyBookings(true);
  const cancelBooking = useCancelBooking();
  const [tab, setTab] = useState<Tab>('all');
  const [pendingCancel, setPendingCancel] = useState<BookingItem | null>(null);

  const all = useMemo(() => bookings.data?.data ?? [], [bookings.data]);
  const filtered = useMemo(
    () => (tab === 'all' ? all : all.filter((booking) => bookingTab(booking) === tab)),
    [all, tab],
  );

  const upcomingCount = all.filter((booking) => bookingTab(booking) === 'upcoming').length;
  const seatsHeld = all
    .filter((booking) => bookingTab(booking) === 'upcoming')
    .reduce((sum, booking) => sum + booking.tickets, 0);

  async function confirmCancel() {
    if (!pendingCancel) return;
    try {
      await cancelBooking.mutateAsync(pendingCancel.id);
      toast.success(
        `Cancelled. ${pendingCancel.tickets} ${pendingCancel.tickets === 1 ? 'seat' : 'seats'} back on the board.`,
      );
      setPendingCancel(null);
    } catch (cause) {
      toast.error(asApiError(cause).message);
      setPendingCancel(null);
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-5 pb-8 pt-12 sm:px-8">
      <div className="border-b border-ink/15 pb-8">
        <p className="label-caps text-coral-deep">Your stubs</p>
        <div className="mt-2 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-[clamp(2.4rem,5vw,3.6rem)] font-semibold leading-[0.95] tracking-[-0.035em] text-ink">
              Nights you&apos;ve
              <br />
              <span className="display-soft italic text-coral-deep">claimed.</span>
            </h1>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-muted">
              Everything you have booked, in one place. Cancel before the doors open and the seats
              go straight back on the board.
            </p>
          </div>

          <dl className="flex gap-6 border-l-0 border-ink/15 sm:border-l sm:pl-6">
            <div>
              <dt className="label-caps text-muted">Upcoming</dt>
              <dd className="mt-1 font-display text-3xl font-semibold leading-none text-ink">
                {String(upcomingCount).padStart(2, '0')}
              </dd>
            </div>
            <div>
              <dt className="label-caps text-muted">Seats held</dt>
              <dd className="mt-1 font-display text-3xl font-semibold leading-none text-ink">
                {String(seatsHeld).padStart(2, '0')}
              </dd>
            </div>
          </dl>
        </div>
      </div>

      <div className="mt-6 flex items-center justify-between gap-4">
        <div className="grid flex-1 grid-cols-4 gap-1 sm:flex sm:flex-none">
          {TABS.map((item) => {
            const count =
              item.value === 'all'
                ? all.length
                : all.filter((booking) => bookingTab(booking) === item.value).length;
            return (
              <button
                key={item.value}
                type="button"
                onClick={() => setTab(item.value)}
                className={cn(
                  'flex shrink-0 items-center justify-center gap-1.5 border px-2 py-2 font-mono text-[0.56rem] font-bold uppercase tracking-[0.08em] transition-colors sm:gap-2 sm:px-3 sm:text-[0.6rem] sm:tracking-[0.12em]',
                  tab === item.value
                    ? 'border-ink bg-ink text-paper'
                    : 'border-ink/15 text-muted hover:border-ink/40 hover:text-ink',
                )}
              >
                {item.label}
                <span
                  className={cn(
                    'hidden h-4 min-w-4 items-center justify-center px-1 text-[0.55rem] sm:flex',
                    tab === item.value ? 'bg-paper/15 text-paper' : 'bg-ink/8 text-muted',
                  )}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <Link
          to="/"
          className="hidden shrink-0 font-mono text-[0.6rem] font-bold uppercase tracking-[0.12em] text-muted underline decoration-coral decoration-2 underline-offset-4 transition-colors hover:text-ink sm:block"
        >
          Find another night
        </Link>
      </div>

      <div className="mt-6 space-y-5">
        {bookings.isPending ? (
          <PageLoader label="Finding your stubs" />
        ) : bookings.isError ? (
          <ErrorState
            message="We could not load your bookings. Give it a moment and try again."
            onRetry={() => void bookings.refetch()}
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<TicketX className="h-5 w-5" aria-hidden="true" />}
            title={
              tab === 'all'
                ? 'No stubs yet'
                : tab === 'cancelled'
                  ? 'Nothing cancelled'
                  : tab === 'past'
                    ? 'No past nights'
                    : 'Nothing coming up'
            }
            message={
              tab === 'all'
                ? 'Your first booking is out there. The calendar is only a click away.'
                : 'This drawer is empty. Try another tab, or book your next night out.'
            }
            action={
              <Button asChild variant="primary" size="md">
                <Link to="/">
                  <Ticket className="h-4 w-4" aria-hidden="true" />
                  Browse the calendar
                </Link>
              </Button>
            }
          />
        ) : (
          filtered.map((booking) => (
            <BookingStub
              key={booking.id}
              booking={booking}
              onCancel={() => setPendingCancel(booking)}
            />
          ))
        )}
      </div>

      <AlertDialog
        open={Boolean(pendingCancel)}
        onOpenChange={(open) => !open && setPendingCancel(null)}
      >
        <AlertDialogContent>
          <AlertDialogTitle>Let this one go?</AlertDialogTitle>
          <AlertDialogDescription>
            {pendingCancel && (
              <>
                <span className="font-semibold text-ink">{pendingCancel.event.name}</span> on{' '}
                {formatFullDate(pendingCancel.event.startAt)}. Your {pendingCancel.tickets}{' '}
                {pendingCancel.tickets === 1 ? 'seat' : 'seats'} go back on the board and the
                booking is cancelled for good.
              </>
            )}
          </AlertDialogDescription>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={cancelBooking.isPending}>Keep my seat</AlertDialogCancel>
            <AlertDialogAction
              disabled={cancelBooking.isPending}
              onClick={(event) => {
                event.preventDefault();
                void confirmCancel();
              }}
            >
              {cancelBooking.isPending ? 'Cancelling…' : 'Yes, cancel it'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function BookingStub({ booking, onCancel }: { booking: BookingItem; onCancel: () => void }) {
  const date = formatDateBlock(booking.event.startAt);
  const cancelled = booking.status === 'cancelled';
  const past = booking.event.hasStarted;

  return (
    <article
      className={cn(
        'relative grid border bg-paper-2 md:grid-cols-[1fr_17rem]',
        cancelled ? 'border-ink/12' : 'border-ink/20',
      )}
    >
      <span
        aria-hidden="true"
        className="absolute -left-2.5 top-1/2 hidden h-5 w-5 -translate-y-1/2 rounded-full border border-ink/12 bg-paper md:block"
      />

      <div className={cn('flex gap-5 p-5 sm:p-6', cancelled && 'opacity-65')}>
        <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center border border-ink/15 bg-paper">
          <span className="font-mono text-[0.58rem] font-bold uppercase tracking-[0.18em] text-coral-deep">
            {date.month}
          </span>
          <span className="mt-0.5 font-display text-3xl font-semibold leading-none text-ink">
            {date.day}
          </span>
        </div>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={cancelled ? 'cancelled' : past ? 'outline' : 'confirmed'}>
              {cancelled ? 'Cancelled' : past ? 'Past' : 'Confirmed'}
            </Badge>
            <span className="font-mono text-[0.56rem] uppercase tracking-[0.14em] text-muted">
              {categoryLabel(booking.event.category)} · {booking.event.eventCode}
            </span>
          </div>

          <h2
            className={cn(
              'mt-2 font-display text-[1.45rem] font-semibold leading-tight',
              cancelled
                ? 'text-ink-soft line-through decoration-coral/50 decoration-2'
                : 'text-ink',
            )}
          >
            {booking.event.name}
          </h2>

          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[0.78rem] text-muted">
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
              {formatFullDate(booking.event.startAt)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              {booking.event.venue}
            </span>
          </div>

          <p className="mt-2 inline-flex items-center gap-1.5 font-mono text-[0.56rem] uppercase tracking-[0.1em] text-muted/75">
            <Clock className="h-3 w-3" aria-hidden="true" />
            Booked {bookingDate(booking.bookedAt)}
            {booking.cancelledAt && ` · Cancelled ${bookingDate(booking.cancelledAt)}`}
          </p>
        </div>
      </div>

      <div className="relative flex flex-col justify-between gap-4 border-t border-dashed border-ink/25 bg-paper px-5 py-4 md:justify-center md:border-l md:border-t-0 md:py-5">
        <span
          aria-hidden="true"
          className="absolute -top-2.5 left-1/2 h-5 w-5 -translate-x-1/2 rounded-full border border-ink/12 bg-paper md:-top-2.5"
        />

        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="label-caps text-muted">Reference</p>
            <p className="mt-1 whitespace-nowrap font-mono text-[0.68rem] font-bold tracking-[0.04em] text-ink">
              {booking.reference}
            </p>
          </div>
          <div className="flex gap-6">
            <div>
              <p className="label-caps text-muted">Tickets</p>
              <p className="mt-1 font-mono text-[0.68rem] font-bold text-ink">{booking.tickets}</p>
            </div>
            <div>
              <p className="label-caps text-muted">Total</p>
              <p className="mt-1 font-mono text-[0.68rem] font-bold text-ink">
                {formatPrice(booking.totalPrice)}
              </p>
            </div>
          </div>
        </div>

        <div className="shrink-0">
          {booking.canCancel ? (
            <Button variant="outline" size="sm" className="w-full" onClick={onCancel}>
              Cancel booking
            </Button>
          ) : (
            <p className="font-mono text-[0.55rem] uppercase leading-relaxed tracking-[0.1em] text-muted/70">
              {cancelled ? 'Booking closed' : past ? 'Event has passed' : 'Cancellation closed'}
            </p>
          )}
        </div>
      </div>
    </article>
  );
}
