import { ArrowUpRight } from 'lucide-react';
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
  onSelect: (event: EventItem) => void;
  index?: number;
}

export function EventCard({ event, onSelect, index = 0 }: EventCardProps) {
  const date = formatDateBlock(event.startAt);
  const soldOut = event.isSoldOut || event.hasStarted;
  const scarce = event.seatsAvailable > 0 && event.seatsAvailable <= 8;

  return (
    <article
      className="group relative animate-rise"
      style={{ animationDelay: `${Math.min(index, 5) * 35}ms` }}
    >
      <button
        type="button"
        onClick={() => onSelect(event)}
        aria-label={`${event.name} at ${event.venue}, ${date.month} ${date.day}. ${soldOut ? 'Unavailable' : `From ${formatPrice(event.ticketPrice)}`}`}
        className={cn(
          'flex h-full w-full flex-col border border-ink/15 bg-paper-2 text-left transition-all duration-200',
          'hover:-translate-y-1 hover:border-ink/35 hover:shadow-lift focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral focus-visible:ring-offset-2 focus-visible:ring-offset-paper',
        )}
      >
        <div className="flex items-stretch border-b border-ink/12">
          <div className="flex w-16 shrink-0 flex-col items-center justify-center border-r border-ink/12 py-3">
            <span className="font-mono text-[0.58rem] font-bold uppercase tracking-[0.2em] text-coral-deep">
              {date.month}
            </span>
            <span className="mt-0.5 font-display text-2xl font-semibold leading-none text-ink">
              {date.day}
            </span>
          </div>
          <div className="flex min-w-0 flex-1 items-center justify-between gap-3 px-4 py-3">
            <div className="min-w-0">
              <p className="font-mono text-[0.58rem] font-bold uppercase tracking-[0.16em] text-muted">
                {categoryLabel(event.category)}
              </p>
              <p className="mt-0.5 text-[0.72rem] font-medium text-ink-soft">
                {formatEventTime(event.startAt)}
              </p>
            </div>
            <span className="font-mono text-[0.55rem] uppercase tracking-[0.12em] text-muted/70">
              {event.eventCode}
            </span>
          </div>
        </div>

        <div className="flex flex-1 flex-col px-5 pb-5 pt-4">
          <h3 className="font-display text-[1.35rem] font-semibold leading-[1.12] text-ink transition-colors group-hover:text-coral-deep">
            {event.name}
          </h3>
          <p className="mt-2 flex items-center gap-1.5 text-[0.8rem] text-muted">
            <span className="inline-block h-1 w-1 bg-coral" aria-hidden="true" />
            {event.venue}
          </p>
          {event.description && (
            <p className="mt-3 line-clamp-2 text-[0.82rem] leading-relaxed text-muted/90">
              {event.description}
            </p>
          )}

          <div className="mt-auto pt-5">
            <div className="perforation mb-3.5 opacity-70" aria-hidden="true" />
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="font-mono text-[0.55rem] uppercase tracking-[0.16em] text-muted">
                  From
                </p>
                <p className="mt-0.5 font-display text-lg font-semibold text-ink">
                  {formatPrice(event.ticketPrice)}
                </p>
              </div>
              <div className="flex items-center gap-2.5">
                <span
                  className={cn(
                    'font-mono text-[0.58rem] font-bold uppercase tracking-[0.12em]',
                    soldOut ? 'text-coral-deep' : scarce ? 'text-coral-deep' : 'text-moss',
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
                    'flex h-8 w-8 items-center justify-center border border-ink/20 transition-colors',
                    soldOut
                      ? 'bg-transparent text-muted/50'
                      : 'bg-ink text-paper group-hover:border-coral group-hover:bg-coral',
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
    <div className="border border-ink/10 bg-paper-2">
      <div className="flex border-b border-ink/10">
        <div className="h-[4.4rem] w-16 animate-pulse border-r border-ink/10 bg-ink/5" />
        <div className="flex-1 space-y-2 px-4 py-3">
          <div className="h-2 w-16 animate-pulse bg-ink/8" />
          <div className="h-2.5 w-10 animate-pulse bg-ink/8" />
        </div>
      </div>
      <div className="space-y-3 p-5">
        <div className="h-5 w-4/5 animate-pulse bg-ink/8" />
        <div className="h-3 w-2/5 animate-pulse bg-ink/6" />
        <div className="h-3 w-full animate-pulse bg-ink/5" />
        <div className="h-3 w-3/4 animate-pulse bg-ink/5" />
        <div className="perforation mt-6 opacity-50" />
        <div className="flex justify-between">
          <div className="h-6 w-16 animate-pulse bg-ink/8" />
          <div className="h-8 w-20 animate-pulse bg-ink/6" />
        </div>
      </div>
    </div>
  );
}
