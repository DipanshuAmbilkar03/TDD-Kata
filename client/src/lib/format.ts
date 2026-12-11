import { CATEGORY_LABELS, type Category } from '@/types';

const dateFormatter = new Intl.DateTimeFormat('en-US', {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
});

const longDateFormatter = new Intl.DateTimeFormat('en-US', {
  weekday: 'long',
  month: 'long',
  day: 'numeric',
});

const timeFormatter = new Intl.DateTimeFormat('en-US', {
  hour: 'numeric',
  minute: '2-digit',
});

const monthFormatter = new Intl.DateTimeFormat('en-US', { month: 'short' });
const dayFormatter = new Intl.DateTimeFormat('en-US', { day: '2-digit' });

export function formatEventDate(value: string): string {
  return dateFormatter.format(new Date(value));
}

export function formatEventTime(value: string): string {
  return timeFormatter.format(new Date(value));
}

export function formatFullDate(value: string): string {
  return `${longDateFormatter.format(new Date(value))} · ${timeFormatter.format(new Date(value))}`;
}

export function formatDateBlock(value: string): { month: string; day: string } {
  const date = new Date(value);
  return {
    month: monthFormatter.format(date).toUpperCase(),
    day: dayFormatter.format(date),
  };
}

export function formatPrice(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatRevenue(amount: number): string {
  if (amount >= 100_000) {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      notation: 'compact',
      maximumFractionDigits: 1,
    }).format(amount);
  }
  return formatPrice(amount);
}

export function formatShortDate(value: string): string {
  return dateFormatter.format(new Date(value));
}

export function bookingDate(value: string): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(value));
}

export function categoryLabel(category: Category): string {
  return CATEGORY_LABELS[category];
}

export function seatsLeftLabel(seatsAvailable: number, seatsTotal: number): string {
  if (seatsAvailable <= 0) return 'Sold out';
  if (seatsAvailable === 1) return 'Last seat';
  if (seatsAvailable <= Math.max(4, Math.ceil(seatsTotal * 0.1))) {
    return `${seatsAvailable} seats left`;
  }
  return `${seatsAvailable} open`;
}

export function seatsPercent(seatsAvailable: number, seatsTotal: number): number {
  if (seatsTotal <= 0) return 0;
  return Math.max(0, Math.min(100, (seatsAvailable / seatsTotal) * 100));
}

// datetime-local expects local wall-clock time, not a UTC ISO string.
export function toDateTimeLocal(value: string): string {
  const date = new Date(value);
  const pad = (part: number) => String(part).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`;
}

export function fromDateTimeLocal(value: string): string {
  return new Date(value).toISOString();
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function isFuture(value: string): boolean {
  return new Date(value).getTime() > Date.now();
}
