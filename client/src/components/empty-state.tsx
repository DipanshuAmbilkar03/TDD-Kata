import type { ReactNode } from 'react';
import { SearchX } from 'lucide-react';

interface EmptyStateProps {
  title: string;
  message: string;
  action?: ReactNode;
  icon?: ReactNode;
}

export function EmptyState({ title, message, action, icon }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[4px] border border-dashed border-ink/25 bg-paper-2/60 px-6 py-16 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-[4px] border border-ink/15 bg-paper text-muted">
        {icon ?? <SearchX className="h-5 w-5" aria-hidden="true" />}
      </span>
      <h3 className="mt-4 font-display text-2xl font-semibold text-ink">{title}</h3>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">{message}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
