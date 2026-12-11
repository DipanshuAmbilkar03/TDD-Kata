import { describe, expect, it } from 'vitest';
import { escapeLike } from '../../src/utils/like';

describe('escapeLike', () => {
  it('escapes wildcards so search input stays literal', () => {
    expect(escapeLike('100%_sure\\now')).toBe('100\\%\\_sure\\\\now');
    expect(escapeLike('plain text')).toBe('plain text');
  });
});
