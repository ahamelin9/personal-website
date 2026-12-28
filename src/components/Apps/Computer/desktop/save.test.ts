import { describe, expect, it } from 'vitest';
import { PAPER, blankPaper } from './paint';
import { createDisk } from './program';
import { keepBest, packDisk, unpackDisk } from './save';

describe('what the computer keeps', () => {
  it('comes back as it was', () => {
    const disk = createDisk();
    disk.note = 'Milk\n"eggs"';
    disk.muted = true;
    disk.best = { snake: 4, bricks: 90, pacman: 1200, tetris: 1766, mines: 41 };
    disk.painting = blankPaper();
    disk.painting.forEach((_, i) => { disk.painting![i] = i % 16; });
    expect(unpackDisk(packDisk(disk))).toEqual(disk);
  });

  it('leaves out a painting with nothing on it', () => {
    const disk = createDisk();
    disk.painting = blankPaper();
    expect(packDisk(disk).length).toBeLessThan(150);
  });

  it('starts afresh from nothing, and drops whatever is damaged', () => {
    for (const text of [null, '', '{', 'null', '7', '[]', '{}']) expect(unpackDisk(text), String(text)).toEqual(createDisk());
    const odd = unpackDisk(JSON.stringify({ note: 5, muted: 'yes', best: { snake: -1, bricks: 'x', tetris: 9.7, mines: null }, painting: 'z'.repeat(PAPER.w * PAPER.h) }));
    expect(odd).toEqual({ ...createDisk(), best: { snake: 0, bricks: 0, pacman: 0, tetris: 9 } });
    expect(unpackDisk(JSON.stringify({ note: 'a'.repeat(9000) })).note).toHaveLength(4000);
  });

  it('takes the better of two tabs: more points, but fewer seconds', () => {
    const mine = createDisk(), other = createDisk();
    mine.best = { snake: 5, bricks: 0, pacman: 10, tetris: 0, mines: 50 };
    other.best = { snake: 3, bricks: 7, pacman: 20, tetris: 0, mines: 30 };
    keepBest(mine, other);
    expect(mine.best).toEqual({ snake: 5, bricks: 7, pacman: 20, tetris: 0, mines: 30 });
  });
});
