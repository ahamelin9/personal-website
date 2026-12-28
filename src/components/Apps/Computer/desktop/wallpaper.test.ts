import { describe, expect, it } from 'vitest';
import { INKS } from './pen';
import { stone, wallpaper } from './wallpaper';

describe('the marble wallpaper', () => {
  it('is one ink for every dot, and not all the same', () => {
    const dots = wallpaper(320, 240);
    expect(dots.length).toBe(320 * 240);
    expect(Math.max(...dots)).toBeLessThan(INKS.length);
    expect(new Set(dots).size).toBeGreaterThan(2);
  });
  it('is worked out once', () => {
    expect(wallpaper(320, 240)).toBe(wallpaper(320, 240));
  });
  it('stays between its darkest and its lightest', () => {
    for (let y = 0; y < 240; y += 7) for (let x = 0; x < 320; x += 7) {
      expect(stone(x, y)).toBeGreaterThanOrEqual(0);
      expect(stone(x, y)).toBeLessThanOrEqual(1);
    }
  });
});
