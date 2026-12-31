import { describe, expect, it } from 'vitest';
import { createLauncher } from './launcher';

/** The middle of a game's picture, as it is before any scrolling */
const at = (i: number) => [36 + (i % 5) * 62, 60 + Math.floor(i / 5) * 59] as const;

describe('Games', () => {
  it('has no bar and nothing to scroll while every game fits', () => {
    const list = createLauncher(15);
    list.scroll(500);
    expect(list.targetAt(...at(14))).toBe(14);
    expect(list.targetAt(316, 100)).toBeUndefined();
  });
  it('scrolls to the last of them and no further, and shows part of the next row first', () => {
    const list = createLauncher(23);
    expect(list.targetAt(36, 235)).toBe(15);
    list.scroll(5000);
    // Its last row is whole, just above the bottom
    expect(list.targetAt(36 + 2 * 62, 225)).toBe(22);
    expect(list.targetAt(36 + 3 * 62, 225)).toBeUndefined();
    list.scroll(-5000);
    expect(list.targetAt(...at(0))).toBe(0);
    list.slide(240);
    expect(list.targetAt(36, 225)).toBe(20);
  });
  it('is left by Back alone, and never takes a game that is under the title for it', () => {
    const list = createLauncher(23);
    list.scroll(40);
    expect(list.targetAt(30, 28)).toBe('back');
    expect(list.targetAt(160, 28)).toBeUndefined();
    expect(list.targetAt(316, 100)).toBe('bar');
  });
  it('keeps the game marked by the keys in sight', () => {
    const list = createLauncher(23);
    expect(list.key('ArrowUp')).toBe(true);
    expect(list.key('ArrowUp')).toBe(false);
    for (let i = 0; i < 4; i++) list.key('ArrowDown');
    expect(list.marked()).toBe(20);
    expect(list.targetAt(36, 225)).toBe(20);
    for (let i = 0; i < 4; i++) list.key('ArrowUp');
    expect(list.targetAt(...at(0))).toBe(0);
  });
});
