import { Link } from 'react-router-dom';
import { LogoLink } from './logo';

export function SiteFooter() {
  return (
    <footer className="relative mt-24 overflow-hidden bg-ink text-paper">
      <div
        aria-hidden="true"
        className="noise-print pointer-events-none absolute inset-0 opacity-[0.045]"
      />
      <div className="relative mx-auto max-w-6xl px-5 py-14 sm:px-8">
        <div className="grid gap-10 border-b border-paper/15 pb-12 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <LogoLink inverted />
            <p className="mt-5 max-w-xs text-sm leading-relaxed text-paper/60">
              A small, carefully kept calendar of nights out. Independent venues, honest prices, and
              a seat with your name on it.
            </p>
          </div>

          <div>
            <p className="label-caps text-paper/40">The calendar</p>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/" className="text-paper/75 transition-colors hover:text-coral">
                  All events
                </Link>
              </li>
              <li>
                <Link
                  to="/?category=concert"
                  className="text-paper/75 transition-colors hover:text-coral"
                >
                  Concerts
                </Link>
              </li>
              <li>
                <Link
                  to="/?category=theatre"
                  className="text-paper/75 transition-colors hover:text-coral"
                >
                  Theatre
                </Link>
              </li>
              <li>
                <Link
                  to="/?category=workshop"
                  className="text-paper/75 transition-colors hover:text-coral"
                >
                  Workshops
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <p className="label-caps text-paper/40">Your account</p>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/bookings" className="text-paper/75 transition-colors hover:text-coral">
                  My bookings
                </Link>
              </li>
              <li>
                <Link to="/login" className="text-paper/75 transition-colors hover:text-coral">
                  Sign in
                </Link>
              </li>
              <li>
                <Link to="/register" className="text-paper/75 transition-colors hover:text-coral">
                  Create an account
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="flex flex-col gap-4 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="font-mono text-[0.6rem] uppercase tracking-[0.16em] text-paper/35">
            © 2026 Admit One. Made for the love of a good night out.
          </p>
          <p className="flex items-center gap-2 font-mono text-[0.6rem] uppercase tracking-[0.16em] text-paper/35">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-coral" aria-hidden="true" />
            No booking fees. No dynamic pricing. Ever.
          </p>
        </div>
      </div>
    </footer>
  );
}
