import { describe, expect, it } from 'vitest';
import { calculateTotal, fromCents, toCents } from '../../src/utils/pricing';

describe('pricing helpers', () => {
  it('keeps money math in integer cents', () => {
    expect(toCents(42.1)).toBe(4210);
    expect(fromCents(4210)).toBe(42.1);
    expect(calculateTotal(42.5, 3)).toBe(127.5);
    expect(calculateTotal(0.1, 3)).toBe(0.3);
    expect(calculateTotal(0, 4)).toBe(0);
  });

  it('rejects invalid ticket counts and prices', () => {
    expect(() => calculateTotal(10, 0)).toThrow();
    expect(() => calculateTotal(10, 1.5)).toThrow();
    expect(() => calculateTotal(10, 100_001)).toThrow();
    expect(() => calculateTotal(-1, 1)).toThrow();
  });
});
