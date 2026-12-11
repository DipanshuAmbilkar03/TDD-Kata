import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';

export function TicketMark({
  className,
  inverted = false,
}: {
  className?: string;
  inverted?: boolean;
}) {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true" className={cn('h-8 w-8', className)} fill="none">
      <rect x="2.5" y="2.5" width="35" height="35" fill="currentColor" />
      <path
        d="M8 14.5h24v5.2a4.3 4.3 0 0 0 0 8.6v5.2H8v-5.2a4.3 4.3 0 0 0 0-8.6v-5.2Z"
        fill={inverted ? 'var(--color-ink)' : 'var(--color-paper)'}
      />
      <path
        d="M17.5 16v16"
        stroke={inverted ? 'var(--color-accent-bright)' : 'var(--color-accent-deep)'}
        strokeWidth="1.6"
        strokeDasharray="2.4 3.2"
      />
      <circle
        cx="27.5"
        cy="24"
        r="3.4"
        fill={inverted ? 'var(--color-accent-bright)' : 'var(--color-accent-deep)'}
      />
    </svg>
  );
}

export function Logo({ inverted = false }: { inverted?: boolean }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-2.5">
      <TicketMark
        inverted={inverted}
        className={cn('h-7 w-7 shrink-0 sm:h-8 sm:w-8', inverted ? 'text-paper' : 'text-ink')}
      />
      <span className="flex min-w-0 flex-col leading-none">
        <span
          className={cn(
            'display-soft whitespace-nowrap text-[1.2rem] font-semibold tracking-[-0.03em] sm:text-[1.35rem]',
            inverted ? 'text-paper' : 'text-ink',
          )}
        >
          Admit One
        </span>
        <span
          className={cn(
            'mt-1 hidden font-mono text-[0.52rem] uppercase tracking-[0.26em] sm:block',
            inverted ? 'text-paper/55' : 'text-muted',
          )}
        >
          Nights worth keeping
        </span>
      </span>
    </span>
  );
}

export function LogoLink({ inverted = false }: { inverted?: boolean }) {
  return (
    <Link to="/" aria-label="Admit One — home" className="group inline-flex shrink-0">
      <Logo inverted={inverted} />
    </Link>
  );
}
