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
  formatEventTime,
  formatFullDate,
  formatPrice,
  formatShortDate,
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
    <div className="mx-auto max-w-5xl px-4 pb-8 pt-8 sm:px-8 sm:pt-12">
      <div className="border-b border-ink/15 pb-6 sm:pb-8">
        <p className="label-caps text-accent-deep">Your stubs</p>
        <div className="mt-2 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-[clamp(2.2rem,5vw,3.6rem)] font-semibold leading-[0.95] tracking-[-0.035em] text-ink">
              Nights you&apos;ve
              <br />
              <span className="display-soft italic text-accent-deep">claimed.</span>
            </h1>
            <p className="mt-3 max-w-md text-[0.84rem] leading-relaxed text-muted sm:mt-4 sm:text-sm">
              Everything you have booked, in one place. Cancel before the doors open and the seats
              go straight back on the board.
            </p>
          </div>

          <dl className="flex gap-6 border-l-0 border-ink/15 sm:border-l sm:pl-6">
            <div>
              <dt className="label-caps text-muted">Upcoming</dt>
              <dd className="mt-1 font-display text-2xl font-semibold leading-none text-ink sm:text-3xl">
                {String(upcomingCount).padStart(2, '0')}
              </dd>
            </div>
            <div>
              <dt className="label-caps text-muted">Seats held</dt>
              <dd className="mt-1 font-display text-2xl font-semibold leading-none text-ink sm:text-3xl">
                {String(seatsHeld).padStart(2, '0')}
              </dd>
            </div>
          </dl>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between gap-4 sm:mt-6">
        <div className="grid flex-1 grid-cols-[0.75fr_1.2fr_0.75fr_1.3fr] gap-0.5 rounded-[4px] border border-line-strong bg-paper-2 p-1 sm:gap-1 sm:flex sm:w-fit sm:flex-none">
          {TABS.map((item) => {
            const count =
              item.value === 'all'
                ? all.length
                : all.filter((booking) => bookingTab(booking) === item.value).length;
            const active = tab === item.value;
            return (
              <button
                key={item.value}
                type="button"
                onClick={() => setTab(item.value)}
                aria-pressed={active}
                aria-label={`${item.label}, ${count} ${count === 1 ? 'stub' : 'stubs'}`}
                className={cn(
                  'flex h-11 min-w-0 items-center justify-center gap-0.5 rounded-[4px] border px-0 font-mono text-[0.68rem] font-bold uppercase tracking-normal transition-all duration-200 ease-out sm:h-9 sm:gap-2 sm:px-3.5 sm:text-[0.7rem] sm:tracking-[0.1em]',
                  active
                    ? 'border-ink bg-ink text-paper shadow-[2px_2px_0_0_var(--color-accent)]'
                    : 'border-transparent text-ink-soft hover:border-ink/20 hover:bg-ink/5 hover:text-ink active:scale-[0.98]',
                )}
              >
                <span className="truncate">
                  <span className="sm:hidden">{item.value === 'all' ? 'All' : item.label}</span>
                  <span className="hidden sm:inline">{item.label}</span>
                </span>
                <span
                  className={cn(
                    'flex h-4 min-w-4 shrink-0 items-center justify-center rounded-[4px] px-0.5 text-[0.55rem] leading-none',
                    active ? 'bg-paper/15 text-paper' : 'bg-ink/8 text-ink-soft',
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
          className="hidden shrink-0 font-mono text-[0.6rem] font-bold uppercase tracking-[0.12em] text-muted underline decoration-accent decoration-2 underline-offset-4 transition-colors hover:text-ink sm:block"
        >
          Find another night
        </Link>
      </div>

      <div className="mt-5 space-y-4 sm:mt-6 sm:space-y-5">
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
  const openStub = booking.canCancel;
  const mutedLabel = openStub ? 'text-accent-deep' : 'text-muted';
  const strongValue = 'text-ink';
  const totalValue = openStub ? 'text-accent-deep' : 'text-ink';

  return (
    <article
      className={cn(
        'relative grid rounded-[4px] bg-paper-2 md:grid-cols-[1fr_18.5rem]',
        cancelled ? 'border border-ink/25' : 'border border-ink/40',
      )}
    >
      <span
        aria-hidden="true"
        className="absolute -left-2.5 top-1/2 hidden h-5 w-5 -translate-y-1/2 rounded-full border border-ink/15 bg-paper md:block"
      />

      <div
        className={cn(
          'flex gap-3.5 p-4 sm:gap-5 sm:p-6 md:items-center',
          cancelled && 'opacity-80',
        )}
      >
        <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-[4px] border border-ink/15 bg-paper sm:h-16 sm:w-16">
          <span className="font-mono text-[0.5rem] font-bold uppercase tracking-[0.18em] text-accent-deep sm:text-[0.58rem]">
            {date.month}
          </span>
          <span className="mt-0.5 font-display text-2xl font-semibold leading-none text-ink sm:text-3xl">
            {date.day}
          </span>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <Badge variant={cancelled ? 'cancelled' : past ? 'outline' : 'confirmed'}>
              {cancelled ? 'Cancelled' : past ? 'Past' : 'Confirmed'}
            </Badge>
            <span className="truncate font-mono text-[0.55rem] uppercase tracking-[0.12em] text-muted sm:text-[0.56rem] sm:tracking-[0.14em]">
              {categoryLabel(booking.event.category)} · {booking.event.eventCode}
            </span>
          </div>

          <h2
            className={cn(
              'mt-1.5 font-display text-[1.2rem] font-semibold leading-tight sm:mt-2 sm:text-[1.45rem]',
              cancelled
                ? 'text-ink-soft line-through decoration-danger/50 decoration-2'
                : 'text-ink',
            )}
          >
            {booking.event.name}
          </h2>

          <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[0.72rem] text-muted sm:gap-x-4 sm:text-[0.78rem]">
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="sm:hidden">
                {formatShortDate(booking.event.startAt)} · {formatEventTime(booking.event.startAt)}
              </span>
              <span className="hidden sm:inline">{formatFullDate(booking.event.startAt)}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {booking.event.venue}
            </span>
          </div>

          <p className="mt-2 hidden items-center gap-1.5 font-mono text-[0.56rem] uppercase tracking-[0.1em] text-muted sm:inline-flex">
            <Clock className="h-3 w-3" aria-hidden="true" />
            Booked {bookingDate(booking.bookedAt)}
            {booking.cancelledAt && ` · Cancelled ${bookingDate(booking.cancelledAt)}`}
          </p>
        </div>
      </div>

      <div
        className={cn(
          'relative flex items-center justify-between gap-3 rounded-b-[4px] border-t px-4 py-3 md:flex-col md:items-stretch md:justify-center md:gap-3 md:rounded-b-none md:rounded-r-[4px] md:border-l md:border-t-0 md:px-5 md:py-4',
          openStub
            ? 'border-dashed border-accent/30 bg-accent-soft text-ink'
            : 'border-dashed border-ink/25 bg-paper text-ink',
        )}
      >
        <span
          aria-hidden="true"
          className="absolute -top-2.5 left-1/2 h-5 w-5 -translate-x-1/2 rounded-full border border-ink/20 bg-paper md:-left-2.5 md:top-1/2 md:translate-x-0 md:-translate-y-1/2"
        />

        <div className="min-w-0 flex-1 md:hidden">
          <p className={cn('label-caps', mutedLabel)}>Reference</p>
          <p
            className={cn(
              'mt-1 truncate font-mono text-[0.8rem] font-bold tracking-[0.03em]',
              strongValue,
            )}
          >
            {booking.reference}
          </p>
          <p className="mt-2 flex flex-wrap items-baseline gap-x-2 gap-y-0.5 font-mono text-[0.72rem] uppercase tracking-[0.06em]">
            <span className={mutedLabel}>
              {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'}
            </span>
            <span aria-hidden="true" className="text-ink/25">
              ·
            </span>
            <span
              className={cn(
                'font-display text-lg font-semibold normal-case tracking-normal',
                totalValue,
              )}
            >
              {formatPrice(booking.totalPrice)}
            </span>
            <span className="sr-only"> total</span>
          </p>
        </div>

        <div className="hidden min-w-0 flex-1 md:flex md:flex-col">
          <div className="min-w-0">
            <p className={cn('label-caps', mutedLabel)}>Reference</p>
            <p
              className={cn(
                'mt-1 truncate font-mono text-[0.85rem] font-bold tracking-[0.03em]',
                strongValue,
              )}
            >
              {booking.reference}
            </p>
          </div>

          <div
            className={cn(
              'mt-3.5 grid grid-cols-2 gap-4 border-t pt-3',
              openStub ? 'border-accent/25' : 'border-ink/15',
            )}
          >
            <div>
              <p className={cn('label-caps', mutedLabel)}>Tickets</p>
              <p
                className={cn('mt-1 font-display text-2xl font-semibold leading-none', strongValue)}
              >
                {booking.tickets}
              </p>
            </div>
            <div className="text-right">
              <p className={cn('label-caps', mutedLabel)}>Total</p>
              <p
                className={cn(
                  'mt-1 whitespace-nowrap font-display text-[1.65rem] font-semibold leading-none',
                  totalValue,
                )}
              >
                {formatPrice(booking.totalPrice)}
              </p>
            </div>
          </div>
        </div>

        <div className="shrink-0 md:w-full">
          {booking.canCancel ? (
            <Button
              variant="outline"
              size="sm"
              className="h-11 px-3 md:h-8 md:w-full md:px-3"
              onClick={onCancel}
            >
              <span className="md:hidden">Cancel</span>
              <span className="hidden md:inline">Cancel booking</span>
            </Button>
          ) : (
            <p
              className={cn(
                'font-mono text-[0.58rem] uppercase leading-relaxed tracking-[0.1em] md:text-[0.6rem]',
                'text-muted',
              )}
            >
              <span className="md:hidden">Closed</span>
              <span className="hidden md:inline">
                {cancelled ? 'Booking closed' : past ? 'Event has passed' : 'Cancellation closed'}
              </span>
            </p>
          )}
        </div>
      </div>
    </article>
  );
}
