import { describe, expect, it } from 'vitest';
import { BAR } from './arcade';
import { GREEN, HOLES } from './courses';
import { createDisk } from './program';
import { createWorlds, isOpen } from './worlds';

const HIGH = GREEN.h + BAR;
const make = (shots: number[] = [], at = 1) => {
  const disk = createDisk(), started: number[] = [];
  disk.shots = shots;
  const list = createWorlds(disk, HIGH, at, level => { started.push(level); }, () => {});
  const settle = () => { for (let i = 0; i < 120 && list.step!(1 / 60) === 'changed'; i++); };
  /** Everything that can be pressed now, by where it is */
  const shown = () => {
    const found = new Map<string | number, { x: number; y: number }>();
    for (let y = 0; y < HIGH; y += 2) for (let x = 0; x < GREEN.w; x += 2) {
      const target = list.targetAt(x, y);
      if (target !== undefined && !found.has(target)) found.set(target, { x, y });
    }
    return found;
  };
  return { list, started, settle, shown };
};

describe('Golf\'s worlds', () => {
  it('has every world open from the start, and its holes one after the other', () => {
    expect([1, 2, 9, 10, 11, 46].map(level => isOpen({ shots: [] }, level))).toEqual([true, false, false, true, false, true]);
    expect(isOpen({ shots: [] }, 55)).toBe(true);
    expect([1, 2, 3, 4].map(level => isOpen({ shots: [2, 3] }, level))).toEqual([true, true, true, false]);
  });
  it('opens on the world being played, with all nine of its holes in view', () => {
    const { shown } = make([], 12), found = shown();
    for (let level = 10; level <= 18; level++) expect(found.has(level), `${level}`).toBe(true);
    expect(found.has('world 1')).toBe(true);
    expect(found.has(1)).toBe(false);
  });
  it('opens one world at a time, wherever it is in the list, and closes it again', () => {
    const { list, settle, shown } = make();
    for (let world = 6; world >= 0; world--) {
      expect(list.choose(`world ${world}`)).toBe(false);
      settle();
      const levels = [...shown().keys()].filter(target => typeof target === 'number');
      expect(levels).toEqual(Array.from({ length: 9 }, (_, i) => world * 9 + i + 1));
    }
    list.choose('world 0');
    settle();
    expect([...shown().keys()].some(target => typeof target === 'number')).toBe(false);
  });
  it('starts a hole that is open, and no other', () => {
    const { list, started } = make([2]);
    expect(list.choose(3)).toBe(false);
    expect(list.choose(2)).toBe(true);
    expect(list.choose(28)).toBe(true);
    expect(started).toEqual([2, 28]);
    expect(list.choose('back')).toBe(true);
  });
  it('scrolls by a finger and by its arrows, and no further than its ends', () => {
    const { list, settle, shown } = make();
    list.drag!(-1000);
    expect(shown().has('world 6')).toBe(true);
    expect(shown().has('world 0')).toBe(false);
    list.drag!(1000);
    expect(shown().get('world 0')!.y).toBeLessThan(20);
    for (let i = 0; i < 9; i++) list.choose('after');
    settle();
    expect(shown().has('world 6')).toBe(true);
    for (let i = 0; i < 9; i++) list.choose('before');
    settle();
    expect(shown().has('world 0')).toBe(true);
  });
  it('reaches every world and every open hole by the keys, always in view', () => {
    const { list, started, settle, shown } = make(HOLES.map(() => 3));
    for (let i = 0; i < 12; i++) list.key('ArrowUp');
    for (let world = 0; world < 7; world++) {
      // The first is open already
      if (world) list.key('Enter');
      settle();
      expect(shown().has(`world ${world}`), `${world}`).toBe(true);
      list.key('ArrowDown');
      for (let i = 0; i < 8; i++) list.key('ArrowRight');
      settle();
      expect(shown().has(world * 9 + 9)).toBe(true);
      expect(list.key(' ')).toBe(true);
      list.key('ArrowDown');
    }
    expect(started).toEqual([9, 18, 27, 36, 45, 54, 63]);
  });
});
