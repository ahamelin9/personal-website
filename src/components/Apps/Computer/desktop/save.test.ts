import { describe, expect, it } from 'vitest';
import { PAPER, blankPaper } from './paint';
import { createDisk, DONE } from './program';
import { keepBest, packDisk, unpackDisk } from './save';

describe('what the computer keeps', () => {
  it('comes back as it was', () => {
    const disk = createDisk();
    disk.note = 'Milk\n"eggs"';
    disk.muted = true;
    disk.best = { ...disk.best, snake: 4, bricks: 90, pacman: 1200, tetris: 1766, mines: 41, solitaire: 305 };
    disk.wins = 3;
    disk.levels.snake = { reached: 5 };
    disk.bests.snake = [12, 0, 7];
    disk.shots = [2, 0, 99];
    disk.recent = ['chess', 'golf', 'mines'];
    disk.boards.chess = { two: true, level: 2, moves: [3364, 796] };
    disk.painting = blankPaper();
    disk.painting.forEach((_, i) => { disk.painting![i] = i % 16; });
    expect(unpackDisk(packDisk(disk))).toEqual(disk);
  });

  it('leaves out a painting with nothing on it', () => {
    const disk = createDisk();
    disk.painting = blankPaper();
    expect(packDisk(disk)).not.toContain('painting');
  });

  it('starts afresh from nothing, and drops whatever is damaged', () => {
    for (const text of [null, '', '{', 'null', '7', '[]', '{}']) expect(unpackDisk(text), String(text)).toEqual(createDisk());
    const odd = unpackDisk(JSON.stringify({ note: 5, muted: 'yes', best: { snake: -1, bricks: 'x', tetris: 9.7, mines: null }, painting: 'z'.repeat(PAPER.w * PAPER.h) }));
    expect(odd).toEqual({ ...createDisk(), best: { ...createDisk().best, tetris: 9 } });
    expect(unpackDisk(JSON.stringify({ bests: { snake: [3, 'x', -1, null], bricks: 7, tetris: null } })).bests).toEqual({ ...createDisk().bests, snake: [3, 0, 0, 0] });
    expect(unpackDisk(JSON.stringify({ note: 'a'.repeat(9000) })).note).toHaveLength(4000);
  });

  it('keeps the furthest level reached, not the level a game was at as it once did, and the further of two tabs', () => {
    const read = (levels: unknown) => unpackDisk(JSON.stringify({ levels })).levels;
    expect(read({ snake: { at: 9, reached: 4 }, bricks: { at: 0, reached: -2 }, pacman: null, tetris: 'x' })).toEqual({ ...createDisk().levels, snake: { reached: 4 } });
    const mine = createDisk(), other = createDisk();
    mine.levels.tetris = { reached: 2 };
    other.levels.tetris = { reached: 6 };
    keepBest(mine, other);
    expect(mine.levels.tetris).toEqual({ reached: 6 });
  });

  it('carries over what was kept when golf had nine holes, and scores were a whole game\'s', () => {
    const old = (reached: number) => unpackDisk(JSON.stringify({ best: { golf: 1250, snake: 90 }, levels: { golf: { reached } }, bestFrom: { golf: [1250], snake: [90], pong: [2, 1] } }));
    expect(old(9)).toMatchObject({ shots: Array(9).fill(DONE), best: { golf: 1250, snake: 90 }, bests: { golf: [1250], snake: [], pong: [2, 1] } });
    expect(old(4).shots).toEqual([DONE, DONE, DONE]);
    // And only once
    expect(unpackDisk(packDisk(old(4)))).toEqual(old(4));
    expect(unpackDisk('{}').shots).toEqual([]);
  });
  it('takes the better of two tabs: more points, but fewer seconds', () => {
    const mine = createDisk(), other = createDisk();
    mine.best = { ...mine.best, snake: 5, bricks: 0, pacman: 10, tetris: 0, mines: 50 };
    other.best = { ...other.best, snake: 3, bricks: 7, pacman: 20, tetris: 0, mines: 30, solitaire: 200 };
    mine.bests.bricks = [5, 9];
    other.bests.bricks = [7, 2, 4];
    mine.shots = [2, 5];
    other.shots = [3, 3, 4];
    keepBest(mine, other);
    expect(mine.bests.bricks).toEqual([7, 9, 4]);
    expect(mine.shots).toEqual([2, 3, 4]);
    expect(mine.best).toMatchObject({ snake: 5, bricks: 7, pacman: 20, tetris: 0, mines: 30, solitaire: 200 });
  });

  it('keeps how far anyone got at Frogger, and starts it afresh for a disk from before it had worlds', () => {
    const disk = createDisk();
    Object.assign(disk.frogger, { done: [true, false, true], far: 42, who: 2, earned: 130, bought: ['castle', 'fox'] });
    disk.bests.frogger = [900];
    expect(unpackDisk(packDisk(disk))).toMatchObject({ frogger: disk.frogger, bests: { frogger: [900] } });
    const before = JSON.parse(packDisk(disk));
    delete before.frogger;
    before.best.frogger = 5400;
    expect(unpackDisk(JSON.stringify(before))).toMatchObject({ frogger: { done: [], far: 0, who: 0, earned: 0, bought: [] }, best: { frogger: 0 }, bests: { frogger: [] } });
    const other = createDisk();
    Object.assign(other.frogger, { done: [false, true], far: 50, earned: 140, bought: ['cat', 'fox'] });
    keepBest(disk, other);
    expect(disk.frogger).toEqual({ done: [true, true, true], far: 50, who: 2, earned: 140, bought: ['castle', 'fox', 'cat'] });
    // From before there were coins, some for what was done; and nothing that was never for sale
    const old = JSON.parse(packDisk(disk));
    Object.assign(old.frogger, { earned: undefined, bought: ['castle', 'the moon'] });
    expect(unpackDisk(JSON.stringify(old)).frogger).toMatchObject({ earned: 9, bought: ['castle'] });
  });
});
