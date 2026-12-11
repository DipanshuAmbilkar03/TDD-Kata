import { ArrowUpRight, Asterisk } from 'lucide-react';
import {
  categoryLabel,
  formatDateBlock,
  formatEventTime,
  formatPrice,
  seatsLeftLabel,
} from '@/lib/format';
import type { EventItem } from '@/types';
import { cn } from '@/lib/utils';

interface EventCardProps {
  event: EventItem;
  onSelect: (event: EventItem, trigger: HTMLButtonElement) => void;
  index?: number;
}

export function EventCard({ event, onSelect, index = 0 }: EventCardProps) {
  const date = formatDateBlock(event.startAt);
  const soldOut = event.isSoldOut || event.hasStarted;
  const scarce = event.seatsAvailable > 0 && event.seatsAvailable <= 8;

  return (
    <article
      className="group relative h-full animate-rise"
      style={{ animationDelay: `${Math.min(index, 5) * 35}ms` }}
    >
      <button
        type="button"
        onClick={(clickEvent) => onSelect(event, clickEvent.currentTarget)}
        aria-label={`${event.name} at ${event.venue}, ${date.month} ${date.day}. ${soldOut ? 'Unavailable' : `From ${formatPrice(event.ticketPrice)}`}. View details.`}
        className={cn(
          'flex h-full w-full flex-col overflow-hidden rounded-[4px] border border-ink/30 bg-paper-2 text-left',
          'transition-[transform,box-shadow,border-color] duration-200 ease-out',
          'hover:-translate-y-1 hover:border-ink hover:shadow-[5px_5px_0_0_var(--color-accent)]',
          'active:translate-y-0 active:shadow-[2px_2px_0_0_var(--color-ink)] active:duration-75',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-paper',
        )}
      >
        <div className="relative flex items-center justify-between gap-3 overflow-hidden bg-ink px-4 py-2 text-paper">
          <span className="flex min-w-0 items-center gap-2 font-mono text-[0.58rem] font-bold uppercase tracking-[0.18em]">
            <Asterisk className="h-3 w-3 shrink-0 text-accent-bright" aria-hidden="true" />
            <span className="truncate">{categoryLabel(event.category)}</span>
          </span>
          <span className="shrink-0 font-mono text-[0.52rem] uppercase tracking-[0.14em] text-paper/60">
            {event.eventCode}
          </span>
        </div>

        <div className="flex items-stretch border-b border-ink/12">
          <div className="flex w-16 shrink-0 flex-col items-center justify-center border-r border-ink/12 bg-paper py-2.5">
            <span className="font-mono text-[0.52rem] font-bold uppercase tracking-[0.18em] text-accent-deep">
              {date.month}
            </span>
            <span className="mt-0.5 font-display text-[1.55rem] font-semibold leading-none text-ink">
              {date.day}
            </span>
          </div>
          <div className="flex min-w-0 flex-1 items-center justify-between gap-3 px-4 py-2">
            <div className="min-w-0">
              <p className="font-mono text-[0.5rem] font-bold uppercase tracking-[0.16em] text-muted">
                Showtime
              </p>
              <p className="mt-0.5 truncate text-[0.78rem] font-medium text-ink-soft">
                {formatEventTime(event.startAt)}
              </p>
            </div>
            <div className="barcode h-6 w-12 shrink-0 text-ink/25" aria-hidden="true" />
          </div>
        </div>

        <div className="flex flex-1 flex-col px-5 pb-4 pt-3">
          <h3 className="line-clamp-2 font-display text-[1.22rem] font-semibold leading-[1.12] text-ink">
            {event.name}
          </h3>
          <p className="mt-1.5 flex items-center gap-1.5 truncate text-[0.76rem] text-muted">
            <span className="inline-block h-1 w-1 shrink-0 bg-accent" aria-hidden="true" />
            {event.venue}
          </p>

          <div className="mt-auto pt-3">
            <div className="perforation mb-2.5 opacity-70" aria-hidden="true" />
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="font-mono text-[0.5rem] uppercase tracking-[0.16em] text-muted">
                  From
                </p>
                <p className="mt-0.5 font-display text-lg font-semibold leading-none text-ink">
                  {formatPrice(event.ticketPrice)}
                </p>
              </div>
              <div className="flex items-center gap-2.5">
                <span
                  className={cn(
                    'font-mono text-[0.55rem] font-bold uppercase tracking-[0.1em]',
                    soldOut ? 'text-danger-deep' : scarce ? 'text-accent-deep' : 'text-moss',
                  )}
                >
                  {event.hasStarted
                    ? 'Past'
                    : soldOut
                      ? 'Sold out'
                      : seatsLeftLabel(event.seatsAvailable, event.seatsTotal)}
                </span>
                <span
                  className={cn(
                    'flex h-8 w-8 items-center justify-center rounded-[4px] border transition-all duration-200',
                    soldOut
                      ? 'border-ink/20 bg-transparent text-muted/50'
                      : 'border-ink bg-ink text-paper group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:border-accent group-hover:bg-accent group-hover:text-white',
                  )}
                  aria-hidden="true"
                >
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </div>
          </div>
        </div>
      </button>
    </article>
  );
}

export function EventCardSkeleton() {
  return (
    <div className="flex min-h-[14.5rem] flex-col overflow-hidden rounded-[4px] border border-ink/10 bg-paper-2">
      <div className="h-8 animate-pulse bg-ink/80" />
      <div className="flex border-b border-ink/10">
        <div className="h-14 w-16 animate-pulse border-r border-ink/10 bg-ink/5" />
        <div className="flex-1 space-y-2 px-4 py-3">
          <div className="h-1.5 w-12 animate-pulse bg-ink/8" />
          <div className="h-2 w-9 animate-pulse bg-ink/8" />
        </div>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <div className="h-5 w-4/5 animate-pulse bg-ink/8" />
        <div className="mt-1.5 h-3 w-2/5 animate-pulse bg-ink/6" />
        <div className="perforation mt-auto opacity-50" />
        <div className="mt-2.5 flex justify-between">
          <div className="h-6 w-16 animate-pulse bg-ink/8" />
          <div className="h-8 w-24 animate-pulse bg-ink/6" />
        </div>
      </div>
    </div>
  );
}
