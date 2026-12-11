import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export function Spinner({ className, label = 'Loading' }: { className?: string; label?: string }) {
  return (
    <span className="inline-flex items-center gap-2" role="status" aria-label={label}>
      <Loader2 className={cn('h-4 w-4 animate-spin', className)} aria-hidden="true" />
    </span>
  );
}

export function PageLoader({ label = 'Opening the doors' }: { label?: string }) {
  return (
    <div className="flex min-h-[55vh] flex-col items-center justify-center gap-4">
      <div className="relative flex h-14 w-24 items-center justify-center rounded-[4px] border border-ink/20 bg-paper-2">
        <span className="absolute -left-2 top-1/2 h-4 w-4 -translate-y-1/2 rounded-full bg-paper" />
        <span className="absolute -right-2 top-1/2 h-4 w-4 -translate-y-1/2 rounded-full bg-paper" />
        <Loader2 className="h-5 w-5 animate-spin text-accent" aria-hidden="true" />
      </div>
      <p className="font-mono text-[0.68rem] uppercase tracking-[0.18em] text-muted">{label}</p>
    </div>
  );
}
