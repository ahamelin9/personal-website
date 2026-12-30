import { describe, expect, it } from 'vitest';
import { frameFor, maximizedFrame, WINDOW_SIZES } from './frames';
import { MENU_BAR_HEIGHT } from './useWindows';

const LAPTOP = { width: 1400, height: 764 }, PHONE = { width: 390, height: 534 }, SIDEWAYS = { width: 844, height: 260 };

describe('frameFor', () => {
  it('opens each size as big as it says on a laptop', () => {
    for (const [size, box] of Object.entries(WINDOW_SIZES)) expect(frameFor(size as keyof typeof WINDOW_SIZES, LAPTOP).size).toEqual(box);
  });
  it('keeps every size on the screen and clear of the Dock, wherever it lands', () => {
    for (const space of [LAPTOP, PHONE, SIDEWAYS]) for (const size of ['small', 'medium', 'large'] as const) for (const chance of [0, 0.5, 0.999]) {
      const { position, size: box } = frameFor(size, space, () => chance);
      expect(position.x).toBeGreaterThanOrEqual(8);
      expect(position.y).toBeGreaterThanOrEqual(MENU_BAR_HEIGHT + 8);
      expect(position.x + box.width).toBeLessThanOrEqual(space.width - 8);
      expect(position.y + box.height).toBeLessThanOrEqual(MENU_BAR_HEIGHT + space.height);
    }
  });
  it('gives a phone three different sizes too, taller each time', () => {
    const [small, medium, large] = (['small', 'medium', 'large'] as const).map(s => frameFor(s, PHONE).size.height);
    expect(small).toBeLessThan(medium);
    expect(medium).toBeLessThan(large);
  });
  it('fills all the room there is, maximized', () => {
    expect(maximizedFrame(PHONE)).toEqual({ position: { x: 0, y: MENU_BAR_HEIGHT }, size: PHONE });
  });
});
