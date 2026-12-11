import { RotateCcw } from 'lucide-react';
import { Button } from './ui/button';

export function ErrorState({
  message = 'Something went sideways on our side.',
  onRetry,
}: {
  message?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="rounded-[4px] border border-danger/35 bg-danger/5 px-6 py-10 text-center">
      <p className="label-caps text-danger-deep">A small technical problem</p>
      <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-ink-soft">{message}</p>
      {onRetry && (
        <Button variant="outline" size="sm" className="mt-5" onClick={onRetry}>
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Try again
        </Button>
      )}
    </div>
  );
}
