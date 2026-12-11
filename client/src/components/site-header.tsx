import { useCallback } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { CalendarDays, ChevronDown, LogOut, Settings2, Ticket } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/lib/auth';
import { initials } from '@/lib/format';
import { cn } from '@/lib/utils';
import { LogoLink } from './logo';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './ui/dropdown-menu';
import { buttonVariants } from './ui/button';

function navClass({ isActive }: { isActive: boolean }): string {
  return cn(
    'relative py-2 font-mono text-[0.75rem] font-bold uppercase tracking-[0.15em] transition-colors',
    'after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:origin-left after:bg-accent after:transition-transform',
    isActive
      ? 'text-ink after:scale-x-100'
      : 'text-muted after:scale-x-0 hover:text-ink hover:after:scale-x-100',
  );
}

export function SiteHeader() {
  const { user, status, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = useCallback(async () => {
    await logout();
    toast.success('Signed out. See you at the next one.');
    navigate('/');
  }, [logout, navigate]);

  return (
    <header className="sticky top-0 z-30 border-b border-ink/12 bg-paper/92 backdrop-blur-md">
      <div className="mx-auto flex h-[4.25rem] max-w-6xl items-center justify-between gap-3 px-5 sm:gap-6 sm:px-8">
        <LogoLink />

        <nav className="hidden items-center gap-7 md:flex" aria-label="Main">
          <NavLink to="/" end className={navClass}>
            Events
          </NavLink>
          {user && (
            <NavLink to="/bookings" className={navClass}>
              My bookings
            </NavLink>
          )}
          {isAdmin && (
            <NavLink to="/admin" className={navClass}>
              Manage
            </NavLink>
          )}
        </nav>

        <div className="flex items-center gap-2.5">
          {status === 'loading' && (
            <div
              className="h-9 w-24 animate-pulse rounded-[4px] border border-ink/10 bg-ink/5"
              aria-hidden="true"
            />
          )}

          {status === 'guest' && (
            <>
              <Link
                to="/login"
                className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }), 'px-1 sm:px-3')}
              >
                Sign in
              </Link>
              <Link
                to="/register"
                className={cn(buttonVariants({ variant: 'primary', size: 'sm' }), 'px-2.5 sm:px-3')}
              >
                Join
                <Ticket className="hidden h-3.5 w-3.5 sm:block" aria-hidden="true" />
              </Link>
            </>
          )}

          {user && (
            <DropdownMenu>
              <DropdownMenuTrigger
                className="flex items-center gap-2 rounded-[4px] border border-ink/20 bg-paper-2 py-1.5 pl-1.5 pr-2.5 text-left transition-colors hover:border-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                aria-label="Account menu"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-[4px] bg-ink font-mono text-[0.62rem] font-bold text-paper">
                  {initials(user.name)}
                </span>
                <span className="hidden max-w-28 truncate text-[0.78rem] font-semibold sm:block">
                  {user.name.split(' ')[0]}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-60">
                <DropdownMenuLabel>Signed in as</DropdownMenuLabel>
                <div className="px-3 pb-2">
                  <p className="truncate text-sm font-semibold text-ink">{user.name}</p>
                  <p className="truncate text-xs text-muted">{user.email}</p>
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link to="/bookings">
                    <CalendarDays className="h-4 w-4" aria-hidden="true" />
                    My bookings
                  </Link>
                </DropdownMenuItem>
                {isAdmin && (
                  <DropdownMenuItem asChild>
                    <Link to="/admin">
                      <Settings2 className="h-4 w-4" aria-hidden="true" />
                      Manage events
                    </Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => void handleLogout()}>
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>
    </header>
  );
}
