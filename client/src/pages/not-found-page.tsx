import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';

export function NotFoundPage() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col items-center px-5 py-24 text-center sm:px-8">
      <div className="relative rounded-[4px] border border-ink/20 bg-paper-2 px-10 py-8 shadow-lift">
        <span className="absolute -left-2.5 top-1/2 h-5 w-5 -translate-y-1/2 rounded-full border border-ink/12 bg-paper" />
        <span className="absolute -right-2.5 top-1/2 h-5 w-5 -translate-y-1/2 rounded-full border border-ink/12 bg-paper" />
        <p className="font-mono text-[0.6rem] font-bold uppercase tracking-[0.2em] text-accent-deep">
          Stub 404 · Void
        </p>
        <p className="mt-4 font-display text-[6rem] font-semibold leading-none tracking-tight text-ink">
          4<span className="text-accent">0</span>4
        </p>
        <div className="perforation my-5" aria-hidden="true" />
        <p className="font-mono text-[0.58rem] uppercase tracking-[0.16em] text-muted">
          This seat does not exist
        </p>
      </div>

      <h1 className="mt-8 font-display text-3xl font-semibold text-ink">Wrong door, friend.</h1>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">
        The page you were looking for has moved on. The calendar, however, is still very much open.
      </p>
      <Link to="/" className={buttonVariants({ variant: 'primary', size: 'lg' }) + ' mt-6'}>
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to the calendar
        <Compass className="h-4 w-4" aria-hidden="true" />
      </Link>
    </div>
  );
}
