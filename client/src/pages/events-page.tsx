import { useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowDown,
  ArrowRight,
  Asterisk,
  ChevronLeft,
  ChevronRight,
  Search,
  Ticket,
  X,
} from 'lucide-react';
import { CATEGORIES, CATEGORY_LABELS, type Category, type EventItem } from '@/types';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { useEvents, type EventSort } from '@/lib/queries';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { EventCard, EventCardSkeleton } from '@/components/event-card';
import { BookingDialog } from '@/components/booking-dialog';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';

const PRICE_RANGES: { value: string; label: string; min?: number; max?: number }[] = [
  { value: 'any', label: 'Any price' },
  { value: 'under-500', label: 'Under ₹500', max: 500 },
  { value: '500-1500', label: '₹500 – ₹1,500', min: 500, max: 1500 },
  { value: 'over-1500', label: '₹1,500 and up', min: 1500 },
];

function isCategory(value: string | null): value is Category {
  return Boolean(value && (CATEGORIES as readonly string[]).includes(value));
}

export function EventsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const urlCategory = searchParams.get('category');

  const [category, setCategory] = useState<Category | 'all'>(
    isCategory(urlCategory) ? urlCategory : 'all',
  );
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<EventSort>('date_asc');
  const [price, setPrice] = useState('any');
  const [page, setPage] = useState(1);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [bookingOpen, setBookingOpen] = useState(false);
  const lastTriggerRef = useRef<HTMLButtonElement | null>(null);

  const debouncedQuery = useDebouncedValue(query.trim(), 350);
  const priceRange = PRICE_RANGES.find((range) => range.value === price) ?? PRICE_RANGES[0]!;

  const filters = useMemo(
    () => ({
      q: debouncedQuery || undefined,
      category,
      sort,
      page,
      limit: 9,
      minPrice: priceRange.min,
      maxPrice: priceRange.max,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [debouncedQuery, category, sort, page, price],
  );

  const events = useEvents(filters);

  const total = events.data?.meta.total ?? 0;
  const totalPages = events.data?.meta.totalPages ?? 1;
  const hasFilters = Boolean(debouncedQuery) || category !== 'all' || price !== 'any';

  function chooseCategory(next: Category | 'all') {
    setCategory(next);
    setPage(1);
    const params = new URLSearchParams(searchParams);
    if (next === 'all') params.delete('category');
    else params.set('category', next);
    setSearchParams(params, { replace: true });
  }

  function openBooking(event: EventItem, trigger?: HTMLButtonElement) {
    lastTriggerRef.current = trigger ?? null;
    setSelectedEvent(event);
    setBookingOpen(true);
  }

  function clearFilters() {
    setQuery('');
    setPrice('any');
    chooseCategory('all');
  }

  return (
    <>
      <section className="relative overflow-hidden border-b border-ink/12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-24 hidden h-80 w-80 rounded-full border border-ink/8 lg:block"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-8 -top-12 hidden h-56 w-56 rounded-full border border-ink/8 lg:block"
        />

        <div className="mx-auto grid max-w-6xl gap-12 px-5 py-14 sm:px-8 md:py-20 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:gap-8">
          <div className="animate-rise">
            <p className="flex items-center gap-2.5 font-mono text-[0.63rem] font-bold uppercase tracking-[0.2em] text-accent-deep">
              <span className="inline-block h-px w-8 bg-accent-deep" aria-hidden="true" />
              The independent night out
            </p>
            <h1 className="mt-5 text-[clamp(3.1rem,7.2vw,5.4rem)] font-semibold leading-[0.92] tracking-[-0.04em] text-ink">
              Pick a night.
              <br />
              <span className="display-soft italic text-accent-deep">Take a seat.</span>
            </h1>
            <p className="mt-6 max-w-md text-[0.95rem] leading-relaxed text-muted">
              Concerts in the round, talks in the loft, the last set at midnight. A hand-picked
              calendar of things worth leaving the house for — with honest prices and no small
              print.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <a href="#calendar" className="inline-flex">
                <span className="inline-flex h-12 items-center justify-center gap-2 rounded-[4px] border border-ink bg-ink px-6 text-sm font-semibold text-paper shadow-[3px_3px_0_0_var(--color-accent)] transition-all hover:-translate-y-0.5 hover:shadow-[4px_5px_0_0_var(--color-accent)]">
                  Browse the calendar
                  <ArrowDown className="h-4 w-4" aria-hidden="true" />
                </span>
              </a>
              <span className="font-mono text-[0.6rem] uppercase leading-relaxed tracking-[0.14em] text-muted">
                Free to join
                <br />
                Cancel until doors
              </span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-sm animate-rise [animation-delay:120ms] lg:mr-2">
            <div
              aria-hidden="true"
              className="absolute -left-4 top-5 h-full w-full -rotate-3 rounded-[4px] border border-ink/25 bg-moss-soft"
            />
            <div
              aria-hidden="true"
              className="absolute -right-3 top-2 h-full w-full rotate-2 rounded-[4px] border border-ink/25 bg-accent/20"
            />

            <div className="relative -rotate-1 rounded-[4px] border border-ink bg-paper-2 shadow-lift">
              <div className="flex items-center justify-between rounded-t-[4px] bg-ink px-5 py-3 text-paper">
                <span className="font-mono text-[0.58rem] font-bold uppercase tracking-[0.22em]">
                  Admit One · Season 2026
                </span>
                <Asterisk className="h-4 w-4 text-accent-bright" aria-hidden="true" />
              </div>

              <div className="px-6 pb-5 pt-6">
                <p className="label-caps text-muted">A ticket to somewhere better</p>
                <p className="mt-2 font-display text-[2.1rem] font-semibold leading-[0.98] tracking-tight text-ink">
                  Good nights,
                  <br />
                  kept in print.
                </p>

                <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-ink/15 pt-4">
                  <div>
                    <p className="label-caps text-muted">Venue</p>
                    <p className="mt-1 text-sm font-semibold text-ink">Various, citywide</p>
                  </div>
                  <div>
                    <p className="label-caps text-muted">Doors</p>
                    <p className="mt-1 text-sm font-semibold text-ink">Whenever you like</p>
                  </div>
                  <div>
                    <p className="label-caps text-muted">Seat</p>
                    <p className="mt-1 text-sm font-semibold text-ink">Yours, held</p>
                  </div>
                  <div>
                    <p className="label-caps text-muted">Fees</p>
                    <p className="mt-1 text-sm font-semibold text-accent-deep">None. Ever.</p>
                  </div>
                </div>
              </div>

              <div className="relative border-t border-dashed border-ink/25 px-6 py-4">
                <span className="absolute -left-2.5 top-1/2 h-5 w-5 -translate-y-1/2 rounded-full border border-ink/15 bg-paper" />
                <span className="absolute -right-2.5 top-1/2 h-5 w-5 -translate-y-1/2 rounded-full border border-ink/15 bg-paper" />
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="font-mono text-[0.55rem] uppercase tracking-[0.16em] text-muted">
                      No. 000001
                    </p>
                    <p className="mt-1 font-display text-sm font-semibold italic text-ink">
                      See you in the front row.
                    </p>
                  </div>
                  <div className="barcode h-9 w-24 text-ink/80" aria-hidden="true" />
                </div>
              </div>
            </div>

            <div className="absolute -bottom-5 -right-3 flex h-20 w-20 rotate-6 items-center justify-center rounded-full border-2 border-accent bg-paper font-mono text-[0.56rem] font-bold uppercase leading-tight tracking-[0.1em] text-accent-deep shadow-lift-sm sm:-right-5">
              <span className="text-center">
                No
                <br />
                booking
                <br />
                fees
              </span>
            </div>
          </div>
        </div>
      </section>

      <div className="overflow-hidden border-b border-ink/15 bg-ink py-3 text-paper">
        <div className="flex w-max animate-marquee items-center gap-8 whitespace-nowrap motion-reduce:animate-none">
          {[0, 1].map((copy) => (
            <div
              key={copy}
              aria-hidden={copy === 1}
              className="flex items-center gap-8 font-mono text-[0.62rem] font-bold uppercase tracking-[0.22em] text-paper/80"
            >
              {CATEGORIES.map((item) => (
                <span key={item} className="flex items-center gap-8">
                  {CATEGORY_LABELS[item]}
                  <Asterisk className="h-3 w-3 text-accent-bright" aria-hidden="true" />
                </span>
              ))}
              <span className="flex items-center gap-8">
                Book direct
                <Asterisk className="h-3 w-3 text-accent" aria-hidden="true" />
              </span>
            </div>
          ))}
        </div>
      </div>

      <section id="calendar" className="mx-auto max-w-6xl scroll-mt-24 px-5 pb-4 pt-14 sm:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="label-caps text-accent-deep">The calendar</p>
            <h2 className="mt-2 text-4xl font-semibold tracking-[-0.03em] text-ink sm:text-5xl">
              Now booking
            </h2>
          </div>
          <p className="flex items-center gap-2 font-mono text-[0.62rem] uppercase tracking-[0.14em] text-muted">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-moss" aria-hidden="true" />
            {events.isSuccess
              ? `${total} ${total === 1 ? 'night' : 'nights'} on the board`
              : 'Checking the board…'}
          </p>
        </div>

        <div className="mt-8 rounded-[4px] border border-ink/20 bg-paper-2 p-3 sm:p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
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
                placeholder="Search a show, a venue, a mood…"
                aria-label="Search events"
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

            <div className="flex flex-col gap-3 sm:flex-row">
              <Select
                value={price}
                onChange={(event) => {
                  setPrice(event.target.value);
                  setPage(1);
                }}
                aria-label="Filter by price"
                className="h-11 bg-paper sm:w-40"
              >
                {PRICE_RANGES.map((range) => (
                  <option key={range.value} value={range.value}>
                    {range.label}
                  </option>
                ))}
              </Select>
              <Select
                value={sort}
                onChange={(event) => {
                  setSort(event.target.value as EventSort);
                  setPage(1);
                }}
                aria-label="Sort events"
                className="h-11 bg-paper sm:w-44"
              >
                <option value="date_asc">Soonest first</option>
                <option value="date_desc">Furthest out</option>
                <option value="price_asc">Price: low to high</option>
                <option value="price_desc">Price: high to low</option>
                <option value="newest">Just added</option>
              </Select>
            </div>
          </div>

          <div className="mt-3 flex gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <button
              type="button"
              onClick={() => chooseCategory('all')}
              aria-pressed={category === 'all'}
              className={cn(
                'shrink-0 rounded-[4px] border px-3 py-1.5 font-mono text-[0.6rem] font-bold uppercase tracking-[0.12em] transition-colors',
                category === 'all'
                  ? 'border-ink bg-ink text-paper'
                  : 'border-ink/15 bg-transparent text-muted hover:border-ink/40 hover:text-ink',
              )}
            >
              Everything
            </button>
            {CATEGORIES.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => chooseCategory(item)}
                aria-pressed={category === item}
                className={cn(
                  'shrink-0 rounded-[4px] border px-3 py-1.5 font-mono text-[0.6rem] font-bold uppercase tracking-[0.12em] transition-colors',
                  category === item
                    ? 'border-ink bg-ink text-paper'
                    : 'border-ink/15 bg-transparent text-muted hover:border-ink/40 hover:text-ink',
                )}
              >
                {CATEGORY_LABELS[item]}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6">
          {events.isPending ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, index) => (
                <EventCardSkeleton key={index} />
              ))}
            </div>
          ) : events.isError ? (
            <ErrorState
              message="We could not load the calendar. Check your connection and give it another go."
              onRetry={() => void events.refetch()}
            />
          ) : events.data.data.length === 0 ? (
            <EmptyState
              title={hasFilters ? 'No nights match that' : 'The board is quiet'}
              message={
                hasFilters
                  ? 'Try a different category, a wider price range, or a shorter search.'
                  : 'New events are added as venues confirm. Check back shortly.'
              }
              action={
                hasFilters ? (
                  <Button variant="outline" size="sm" onClick={clearFilters}>
                    Clear the filters
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {events.data.data.map((event, index) => (
                <EventCard key={event.id} event={event} index={index} onSelect={openBooking} />
              ))}
            </div>
          )}
        </div>

        {!events.isPending && totalPages > 1 && (
          <div className="mt-8 flex items-center justify-between border-t border-ink/15 pt-5">
            <p className="font-mono text-[0.62rem] uppercase tracking-[0.14em] text-muted">
              Page {page} of {totalPages}
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </div>
          </div>
        )}
      </section>

      <section className="mx-auto max-w-6xl px-5 pt-16 sm:px-8">
        <div className="grid overflow-hidden rounded-[4px] border border-ink/20 md:grid-cols-3">
          {[
            {
              number: '01',
              title: 'Pick your night',
              copy: 'Browse a calendar that is edited, not generated. Every listing is a real room with real seats.',
            },
            {
              number: '02',
              title: 'Hold your seat',
              copy: 'Book in a couple of clicks. The price you see is the price you pay — no fees at checkout.',
            },
            {
              number: '03',
              title: 'Change your mind',
              copy: 'Plans move. Cancel from your account any time before the event starts and the seat goes back on the board.',
            },
          ].map((item, index) => (
            <div
              key={item.number}
              className={cn(
                'relative p-6 sm:p-7',
                index > 0 && 'border-t border-ink/20 md:border-l md:border-t-0',
              )}
            >
              <span className="font-mono text-[0.6rem] font-bold tracking-[0.16em] text-accent-deep">
                {item.number}
              </span>
              <h3 className="mt-3 font-display text-xl font-semibold text-ink">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{item.copy}</p>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-5 rounded-[4px] bg-moss px-6 py-8 text-paper sm:flex-row sm:items-center sm:px-8">
          <div>
            <p className="font-mono text-[0.6rem] font-bold uppercase tracking-[0.18em] text-paper/70">
              For the chronically curious
            </p>
            <p className="mt-2 font-display text-2xl font-semibold leading-tight sm:text-3xl">
              Create an account and keep your nights in one place.
            </p>
          </div>
          <Link
            to="/register"
            className="inline-flex h-11 shrink-0 items-center gap-2 rounded-[4px] border border-paper/30 bg-paper px-5 text-sm font-semibold text-ink transition-colors hover:bg-accent hover:text-white"
          >
            <Ticket className="h-4 w-4" aria-hidden="true" />
            Get a ticket
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>

      <BookingDialog
        key={`${selectedEvent?.id ?? 'none'}-${String(bookingOpen)}`}
        event={selectedEvent}
        open={bookingOpen}
        onOpenChange={setBookingOpen}
        returnFocusRef={lastTriggerRef}
      />
    </>
  );
}
