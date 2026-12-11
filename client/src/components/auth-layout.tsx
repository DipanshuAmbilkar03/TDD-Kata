import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Asterisk } from 'lucide-react';
import { LogoLink } from './logo';

interface AuthLayoutProps {
  eyebrow: string;
  title: ReactNode;
  intro: string;
  children: ReactNode;
  footer: ReactNode;
}

export function AuthLayout({ eyebrow, title, intro, children, footer }: AuthLayoutProps) {
  return (
    <div className="grid min-h-svh lg:grid-cols-[1.02fr_0.98fr]">
      <aside className="relative hidden overflow-hidden bg-ink px-12 py-10 text-paper lg:flex lg:flex-col lg:justify-between">
        <div
          aria-hidden="true"
          className="noise-print pointer-events-none absolute inset-0 opacity-[0.05]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-40 -left-32 h-[30rem] w-[30rem] rounded-full border border-paper/10"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-16 h-72 w-72 rounded-full border border-paper/10"
        />

        <div className="relative z-10">
          <LogoLink inverted />
        </div>

        <div className="relative z-10 max-w-md">
          <p className="flex items-center gap-2.5 font-mono text-[0.6rem] font-bold uppercase tracking-[0.2em] text-accent-bright">
            <Asterisk className="h-3.5 w-3.5" aria-hidden="true" />A small promise
          </p>
          <p className="mt-5 font-display text-[2.6rem] font-semibold leading-[1.02] tracking-[-0.03em]">
            A good night out starts with a simple{' '}
            <span className="display-soft italic text-accent-bright">yes.</span>
          </p>
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-paper/65">
            No queues, no printing, no forty-minute checkout. Just pick a night, take a seat, and
            show up.
          </p>

          <div className="mt-9 max-w-xs overflow-hidden rounded-[4px] border border-paper/15 bg-paper/5">
            <div className="flex items-center justify-between border-b border-dashed border-paper/20 px-5 py-3 font-mono text-[0.55rem] uppercase tracking-[0.18em] text-paper/60">
              <span>Admit one</span>
              <span>Est. 2026</span>
            </div>
            <div className="px-5 py-4">
              <p className="font-display text-2xl font-semibold leading-tight text-paper">
                One very good evening.
              </p>
              <p className="mt-2 font-mono text-[0.58rem] uppercase leading-relaxed tracking-[0.14em] text-paper/60">
                Venue · To be decided
                <br />
                Seat · Wherever the night takes you
              </p>
            </div>
          </div>
        </div>

        <p className="relative z-10 max-w-xs font-mono text-[0.55rem] uppercase leading-relaxed tracking-[0.16em] text-paper/55">
          No algorithms were consulted in the making of this calendar.
        </p>
      </aside>

      <main className="flex flex-col bg-paper">
        <div className="flex items-center justify-between px-5 py-5 sm:px-10">
          <div className="lg:hidden">
            <LogoLink />
          </div>
          <Link
            to="/"
            className="ml-auto inline-flex items-center gap-2 font-mono text-[0.6rem] font-bold uppercase tracking-[0.14em] text-muted transition-colors hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to the calendar
          </Link>
        </div>

        <div className="flex flex-1 items-center justify-center px-5 pb-12 pt-4 sm:px-10">
          <div className="w-full max-w-md animate-rise">
            <p className="label-caps text-accent-deep">{eyebrow}</p>
            <h1 className="mt-3 text-[2.7rem] font-semibold leading-[0.98] tracking-[-0.035em] text-ink">
              {title}
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-muted">{intro}</p>
            <div className="mt-8">{children}</div>
            <div className="mt-6 border-t border-ink/12 pt-5 text-sm text-muted">{footer}</div>
          </div>
        </div>
      </main>
    </div>
  );
}
