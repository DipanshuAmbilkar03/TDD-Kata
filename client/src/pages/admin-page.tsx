import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Armchair,
  CalendarDays,
  CalendarPlus,
  CircleDollarSign,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Ticket,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { asApiError } from '@/lib/api';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import {
  formatEventTime,
  formatPrice,
  formatRevenue,
  formatShortDate,
  seatsPercent,
} from '@/lib/format';
import { useAdminEvents, useAdminStats, useDeleteEvent } from '@/lib/queries';
import { CATEGORIES, CATEGORY_LABELS, type Category, type EventItem } from '@/types';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { EventFormDialog } from '@/components/admin/event-form-dialog';
import { AddSeatsDialog } from '@/components/admin/add-seats-dialog';

export function AdminPage() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<Category | 'all'>('all');
  const [page, setPage] = useState(1);
  const debouncedQuery = useDebouncedValue(query.trim(), 300);

  const stats = useAdminStats(true);
  const events = useAdminEvents(
    { q: debouncedQuery || undefined, category, page, limit: 12, sort: 'date_asc' },
    true,
  );
  const deleteEvent = useDeleteEvent();

  const [formOpen, setFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [seatEvent, setSeatEvent] = useState<EventItem | null>(null);
  const [pendingDelete, setPendingDelete] = useState<EventItem | null>(null);

  const total = events.data?.meta.total ?? 0;
  const totalPages = events.data?.meta.totalPages ?? 1;
  const rows = useMemo(() => events.data?.data ?? [], [events.data]);

  async function handleDelete() {
    if (!pendingDelete) return;
    try {
      await deleteEvent.mutateAsync(pendingDelete.id);
      toast.success(`“${pendingDelete.name}” removed from the calendar.`);
      setPendingDelete(null);
    } catch (cause) {
      toast.error(asApiError(cause).message);
      setPendingDelete(null);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-5 pb-8 pt-12 sm:px-8">
      <div className="flex flex-col gap-6 border-b border-ink/15 pb-8 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="label-caps text-accent-deep">The back office</p>
          <h1 className="mt-2 text-[clamp(2.4rem,5vw,3.6rem)] font-semibold leading-[0.95] tracking-[-0.035em] text-ink">
            Mind the shop.
          </h1>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-muted">
            Add nights, adjust capacity, and keep the calendar honest. Everything here is live the
            moment you save it.
          </p>
        </div>
        <Button
          variant="primary"
          size="lg"
          onClick={() => {
            setEditingEvent(null);
            setFormOpen(true);
          }}
        >
          <CalendarPlus className="h-4 w-4" aria-hidden="true" />
          New event
        </Button>
      </div>

      <div className="mt-8 grid overflow-hidden rounded-[4px] border border-ink/20 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={<CalendarDays className="h-4 w-4" aria-hidden="true" />}
          label="Upcoming events"
          value={stats.data ? String(stats.data.upcomingEvents).padStart(2, '0') : '—'}
          hint={stats.data ? `${stats.data.totalEvents} total on the books` : 'Loading the ledger'}
        />
        <StatCard
          icon={<Ticket className="h-4 w-4" aria-hidden="true" />}
          label="Tickets sold"
          value={stats.data ? String(stats.data.ticketsSold) : '—'}
          hint={
            stats.data ? `${stats.data.confirmedBookings} confirmed bookings` : 'Loading the ledger'
          }
        />
        <StatCard
          icon={<Users className="h-4 w-4" aria-hidden="true" />}
          label="Seats available"
          value={
            events.data ? String(rows.reduce((sum, event) => sum + event.seatsAvailable, 0)) : '—'
          }
          hint="Across the page shown"
        />
        <StatCard
          icon={<CircleDollarSign className="h-4 w-4" aria-hidden="true" />}
          label="Booked value"
          value={stats.data ? formatRevenue(stats.data.revenue) : '—'}
          hint="Confirmed bookings only"
          accent
        />
      </div>

      <div className="mt-8 flex flex-col gap-3 rounded-[4px] border border-ink/20 bg-paper-2 p-3 sm:flex-row sm:items-center sm:p-4">
        <div className="relative min-w-0 flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setPage(1);
            }}
            placeholder="Find an event by name, code, or venue…"
            aria-label="Search the event catalogue"
            className="h-11 bg-paper pl-10 pr-9"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-muted transition-colors hover:text-ink"
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        <Select
          value={category}
          onChange={(event) => {
            setCategory(event.target.value as Category | 'all');
            setPage(1);
          }}
          aria-label="Filter by category"
          className="h-11 bg-paper sm:w-48"
        >
          <option value="all">All categories</option>
          {CATEGORIES.map((item) => (
            <option key={item} value={item}>
              {CATEGORY_LABELS[item]}
            </option>
          ))}
        </Select>
        <p className="shrink-0 px-1 font-mono text-[0.6rem] uppercase tracking-[0.12em] text-muted">
          {events.isSuccess ? `${total} ${total === 1 ? 'event' : 'events'}` : '…'}
        </p>
      </div>

      <div className="mt-5">
        {events.isPending ? (
          <div className="space-y-2">
            {Array.from({ length: 5 }).map((_, index) => (
              <div
                key={index}
                className="h-20 animate-pulse rounded-[4px] border border-ink/10 bg-ink/4"
              />
            ))}
          </div>
        ) : events.isError ? (
          <ErrorState
            message="The event catalogue could not be loaded. Try again in a moment."
            onRetry={() => void events.refetch()}
          />
        ) : rows.length === 0 ? (
          <EmptyState
            title={
              debouncedQuery || category !== 'all' ? 'Nothing in that drawer' : 'A blank calendar'
            }
            message={
              debouncedQuery || category !== 'all'
                ? 'No events match those filters. Clear them or try a shorter search.'
                : 'Add the first night to get the calendar started.'
            }
            action={
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  setEditingEvent(null);
                  setFormOpen(true);
                }}
              >
                <CalendarPlus className="h-4 w-4" aria-hidden="true" />
                New event
              </Button>
            }
          />
        ) : (
          <div className="overflow-hidden rounded-[4px] border border-ink/20 bg-paper-2">
            <div className="hidden grid-cols-[minmax(0,2.4fr)_0.8fr_0.7fr_1fr_0.9fr_2.5rem] items-center gap-4 border-b border-ink/15 bg-paper px-5 py-3 lg:grid">
              {['Event', 'Date', 'Price', 'Seats', 'Status', ''].map((heading, index) => (
                <span
                  key={`${heading}-${index}`}
                  className="font-mono text-[0.58rem] font-bold uppercase tracking-[0.14em] text-muted"
                >
                  {heading}
                </span>
              ))}
            </div>

            <div className="divide-y divide-ink/10">
              {rows.map((event) => (
                <EventRow
                  key={event.id}
                  event={event}
                  onEdit={() => {
                    setEditingEvent(event);
                    setFormOpen(true);
                  }}
                  onAddSeats={() => setSeatEvent(event)}
                  onDelete={() => setPendingDelete(event)}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {totalPages > 1 && (
        <div className="mt-5 flex items-center justify-between border-t border-ink/15 pt-4">
          <p className="font-mono text-[0.6rem] uppercase tracking-[0.12em] text-muted">
            Page {page} of {totalPages}
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      <div className="mt-10 flex flex-col items-start justify-between gap-4 rounded-[4px] border border-ink/15 bg-paper-2 px-5 py-5 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-[4px] border border-ink/15 bg-paper text-moss">
            <Armchair className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-semibold text-ink">Need a hand with a booking?</p>
            <p className="text-xs text-muted">Cancellations restore seats automatically.</p>
          </div>
        </div>
        <Link
          to="/bookings"
          className="font-mono text-[0.6rem] font-bold uppercase tracking-[0.12em] text-muted underline decoration-accent decoration-2 underline-offset-4 transition-colors hover:text-ink"
        >
          Open my bookings
        </Link>
      </div>

      {formOpen && (
        <EventFormDialog
          key={editingEvent?.id ?? 'new-event'}
          event={editingEvent}
          open
          onOpenChange={(open) => {
            if (!open) {
              setFormOpen(false);
              setEditingEvent(null);
            }
          }}
        />
      )}

      {seatEvent && (
        <AddSeatsDialog
          key={seatEvent.id}
          event={seatEvent}
          open
          onOpenChange={(open) => {
            if (!open) setSeatEvent(null);
          }}
        />
      )}

      <AlertDialog
        open={Boolean(pendingDelete)}
        onOpenChange={(open) => !open && setPendingDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogTitle>Take it off the calendar?</AlertDialogTitle>
          <AlertDialogDescription>
            {pendingDelete && (
              <>
                <span className="font-semibold text-ink">{pendingDelete.name}</span> will be removed
                from the public calendar. Existing bookings keep their references, but the event can
                no longer be booked.
              </>
            )}
          </AlertDialogDescription>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteEvent.isPending}>Leave it up</AlertDialogCancel>
            <AlertDialogAction
              disabled={deleteEvent.isPending}
              onClick={(event) => {
                event.preventDefault();
                void handleDelete();
              }}
            >
              {deleteEvent.isPending ? 'Removing…' : 'Remove event'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  hint,
  accent = false,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  hint: string;
  accent?: boolean;
}) {
  return (
    <div
      className={cn(
        'relative p-5',
        accent ? 'bg-ink text-paper' : 'bg-paper-2',
        'border-ink/15 [&:not(:first-child)]:border-t sm:[&:not(:first-child)]:border-l sm:[&:nth-child(2)]:border-t-0 lg:[&:not(:first-child)]:border-t-0',
      )}
    >
      <div className="flex items-center justify-between">
        <p className={cn('label-caps', accent ? 'text-paper/65' : 'text-muted')}>{label}</p>
        <span className={accent ? 'text-accent-bright' : 'text-muted'}>{icon}</span>
      </div>
      <p
        className={cn(
          'mt-3 font-display text-[2rem] font-semibold leading-none tracking-tight',
          accent ? 'text-paper' : 'text-ink',
        )}
      >
        {value}
      </p>
      <p className={cn('mt-1.5 text-[0.68rem]', accent ? 'text-paper/65' : 'text-muted')}>{hint}</p>
    </div>
  );
}

function EventRow({
  event,
  onEdit,
  onAddSeats,
  onDelete,
}: {
  event: EventItem;
  onEdit: () => void;
  onAddSeats: () => void;
  onDelete: () => void;
}) {
  const past = event.hasStarted;
  const soldOut = event.isSoldOut && !past;
  const statusLabel = past ? 'Past' : soldOut ? 'Sold out' : 'On sale';

  return (
    <div className="grid gap-4 px-5 py-4 lg:grid-cols-[minmax(0,2.4fr)_0.8fr_0.7fr_1fr_0.9fr_2.5rem] lg:items-center">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="truncate font-display text-lg font-semibold leading-tight text-ink">
            {event.name}
          </span>
          {past && <Badge variant="outline">Past</Badge>}
        </div>
        <p className="mt-1 truncate font-mono text-[0.56rem] uppercase tracking-[0.12em] text-muted">
          {event.eventCode} · {event.venue} · {CATEGORY_LABELS[event.category]}
        </p>
      </div>

      <div className="flex items-center gap-4 text-[0.78rem] text-ink-soft lg:block">
        <span className="lg:hidden label-caps text-muted">Date</span>
        <div>
          <p className="font-medium">{formatShortDate(event.startAt)}</p>
          <p className="text-[0.7rem] text-muted">{formatEventTime(event.startAt)}</p>
        </div>
      </div>

      <div className="flex items-center justify-between text-[0.82rem] font-medium text-ink lg:block">
        <span className="label-caps text-muted lg:hidden">Price</span>
        <span>{formatPrice(event.ticketPrice)}</span>
      </div>

      <div className="flex items-center gap-4 lg:block">
        <div className="min-w-0 flex-1 lg:max-w-32">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-[0.78rem] font-medium text-ink">
              {event.seatsAvailable}
              <span className="text-muted"> / {event.seatsTotal}</span>
            </span>
            <span className="label-caps text-muted lg:hidden">Seats</span>
          </div>
          <div className="mt-1.5 h-1 w-full bg-ink/10" aria-hidden="true">
            <div
              className={cn('h-full', soldOut ? 'bg-danger' : 'bg-moss')}
              style={{ width: `${seatsPercent(event.seatsAvailable, event.seatsTotal)}%` }}
            />
          </div>
        </div>
      </div>

      <div>
        <Badge variant={past ? 'outline' : soldOut ? 'cancelled' : 'confirmed'}>
          {statusLabel}
        </Badge>
      </div>

      <div className="flex justify-end">
        <DropdownMenu>
          <DropdownMenuTrigger
            className="flex h-8 w-8 items-center justify-center rounded-[4px] border border-ink/15 text-muted transition-colors hover:border-ink hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            aria-label={`Actions for ${event.name}`}
          >
            <MoreHorizontal className="h-4 w-4" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={onEdit}>
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              Edit details
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={onAddSeats}>
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add seats
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={onDelete}
              className="text-danger-deep focus:bg-danger-deep focus:text-white"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Delete event
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}
