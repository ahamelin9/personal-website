import { describe, expect, it } from 'vitest';
import { seasonAfter, seasonOf } from './season';

describe('the season outside', () => {
  it('changes with the months', () => {
    const months = Array.from({ length: 12 }, (_, m) => seasonOf(new Date(2027, m, 15)));
    expect(months).toEqual(['winter', 'winter', 'spring', 'spring', 'spring', 'summer', 'summer', 'summer', 'autumn', 'autumn', 'autumn', 'winter']);
    expect(seasonOf(new Date(2026, 1, 28, 23, 59))).toBe('winter');
    expect(seasonOf(new Date(2026, 2, 1))).toBe('spring');
  });
  it('goes round', () => {
    expect(seasonAfter('winter')).toBe('spring');
    expect(seasonAfter('autumn')).toBe('winter');
  });
});
