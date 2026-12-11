import { describe, expect, it } from 'vitest';
import {
  formatDateBlock,
  formatEventDate,
  formatEventTime,
  formatPrice,
  seatsLeftLabel,
  seatsPercent,
  toDateTimeLocal,
} from './format';

describe('display formatting', () => {
  it('formats prices with cents only when needed', () => {
    expect(formatPrice(65)).toBe('$65');
    expect(formatPrice(42.5)).toBe('$42.50');
    expect(formatPrice(0)).toBe('$0');
  });

  it('formats the date block and event times', () => {
    const value = new Date(2027, 1, 14, 19, 30).toISOString();
    expect(formatDateBlock(value)).toEqual({ month: 'FEB', day: '14' });
    expect(formatEventDate(value)).toContain('Feb');
    expect(formatEventTime(value)).toMatch(/7:30/);
  });

  it('describes scarcity without inventing urgency', () => {
    expect(seatsLeftLabel(0, 100)).toBe('Sold out');
    expect(seatsLeftLabel(1, 100)).toBe('Last seat');
    expect(seatsLeftLabel(5, 100)).toBe('5 seats left');
    expect(seatsLeftLabel(40, 100)).toBe('40 open');
  });

  it('clamps the seat percentage', () => {
    expect(seatsPercent(50, 100)).toBe(50);
    expect(seatsPercent(0, 0)).toBe(0);
    expect(seatsPercent(200, 100)).toBe(100);
  });

  it('round-trips a datetime-local value without losing local time', () => {
    const iso = new Date(2027, 1, 14, 19, 30).toISOString();
    const local = toDateTimeLocal(iso);
    expect(local).toBe('2027-02-14T19:30');
  });
});
