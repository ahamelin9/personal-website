import { describe, expect, it } from 'vitest';
import { DAILIES, drawDaily } from './daily';
import { isFair } from './fair';
import { BOARD, createMines, newMines, openToday, startOf } from './mines';
import type { Pen } from './pen';
import { createDisk, type Host } from './program';
import { keepBest, packDisk, unpackDisk } from './save';
import { dayOf, record, TRIES } from './words/rules';

const NOW = new Date(2027, 2, 4, 12), DAY = dayOf(NOW), CELL = 14, BAR = 22;
const around = (at: number) => [-1, 0, 1].flatMap(dy => [-1, 0, 1].map(dx => ({ x: (at % BOARD.w) + dx, y: Math.floor(at / BOARD.w) + dy })))
  .filter(s => s.x >= 0 && s.y >= 0 && s.x < BOARD.w && s.y < BOARD.h).map(s => s.y * BOARD.w + s.x).filter(i => i !== at);
const boardOf = (day: number) => {
  const game = newMines();
  openToday(game, day);
  return game;
};

describe('Today in Mines', () => {
  it('is the same board for everyone, another each day, and never needs a guess', () => {
    const seen = new Set<string>();
    for (let day = DAY; day < DAY + 120; day++) {
      const { squares, state } = boardOf(day), mines = squares.map(s => s.mine);
      expect(state).toBe('playing');
      expect(boardOf(day).squares).toEqual(squares);
      expect(mines.filter(Boolean)).toHaveLength(BOARD.mines);
      expect(isFair(mines, startOf(day), around), `${day}`).toBe(true);
      seen.add(mines.map(Number).join(''));
    }
    expect(seen.size).toBe(120);
  });

  const open = (disk = createDisk()) => {
    let now = NOW;
    const heard: string[] = [], game = createMines({ disk, held: new Set(), play: name => heard.push(name), finger: true, pick: () => {} } as Host, () => now);
    const tap = (x: number, y: number) => { for (const kind of ['down', 'up'] as const) game.pointer!(kind, x, y, false); };
    const at = (i: number) => tap(4 + (i % BOARD.w) * CELL + 7, BAR + Math.floor(i / BOARD.w) * CELL + 7);
    const win = (day = DAY) => {
      at(0);
      boardOf(day).squares.forEach((s, i) => { if (!s.mine && !s.open) at(i); });
    };
    return { disk, heard, game, tap, at, win, later: (days: number) => { now = new Date(2027, 2, 4 + days, 12); } };
  };
  it('opens at today\'s until it is won, keeps its time apart, and is new tomorrow', () => {
    const { disk, game, heard, win, tap, later } = open();
    // The clock waits for the first press
    expect(game.step!(5)).toBe('rest');
    win();
    expect(heard.at(-1)).toBe('level');
    expect(disk.daily.mines).toEqual({ day: DAY, best: 0 });
    expect(disk.best.mines).toBeUndefined();
    expect(DAILIES.mines!(disk, DAY)).toBe('got');
    expect(DAILIES.mines!(disk, DAY + 1)).toBeUndefined();
    later(1);
    tap(74, 10);
    win(DAY + 1);
    expect(disk.daily.mines!.day).toBe(DAY + 1);
  });
  it('is Free play once it has been won, and changes by its buttons or T', () => {
    const { at, game, heard, tap } = open(Object.assign(createDisk(), { daily: { mines: { day: DAY, best: 40 } } }));
    // Free play opens where it is pressed: by itself, that is a clear patch
    at(44);
    expect(game.step!(0.1)).toBe('busy');
    tap(20, 160);
    expect(heard.at(-1)).toBe('shuffle');
    expect(game.step!(0.1)).toBe('rest');
    heard.length = 0;
    tap(20, 160);
    expect(heard).toEqual([]);
    game.key!('t');
    expect(heard).toEqual(['shuffle']);
  });
  it('can be tried again after a mine, and keeps the better of two times', () => {
    const { disk, at, heard, game, tap, win } = open();
    at(3);
    at(boardOf(DAY).squares.findIndex(s => s.mine));
    expect(heard.at(-1)).toBe('boom');
    expect(disk.daily.mines).toBeUndefined();
    disk.daily.mines = { day: DAY, best: 30 };
    tap(74, 10);
    at(3);
    for (let i = 0; i < 50; i++) game.step!(1);
    win();
    expect(disk.daily.mines).toEqual({ day: DAY, best: 30 });
  });
});

describe('the ribbon', () => {
  it('knows today\'s word was got, or missed, or is still to do', () => {
    const disk = createDisk(), went = () => DAILIES.words!(disk, DAY);
    expect(went()).toBeUndefined();
    disk.words.today = { day: DAY, guesses: ['apple'] };
    expect(went()).toBeUndefined();
    disk.words.today.guesses = Array(TRIES).fill('apple');
    expect(went()).toBe('missed');
    record(disk.words, 'grape', 3, DAY, true);
    expect(went()).toBe('got');
    expect(DAILIES.words!(disk, DAY + 1)).toBeUndefined();
  });
  it('is drawn as a ribbon, and then a star', () => {
    const said: string[] = [], pen = { rect: () => {}, middle: (t: string) => said.push(t), sprite: () => said.push('star') } as unknown as Pen;
    drawDaily(pen, 0, 0, undefined);
    drawDaily(pen, 0, 0, 'got');
    expect(said).toEqual(['Daily', 'star']);
  });
  it('is kept, whatever is read back, and the later day or the better time wins between two tabs', () => {
    const disk = createDisk();
    disk.daily = { cooking: { day: DAY }, mines: { day: DAY, best: 41 } };
    expect(unpackDisk(packDisk(disk)).daily).toEqual(disk.daily);
    expect(unpackDisk('{}').daily).toEqual({});
    expect(unpackDisk('{"daily":{"mines":{"day":"x","best":3},"cooking":7,"chess":{"day":5}}}').daily).toEqual({});
    const other = createDisk();
    other.daily = { cooking: { day: DAY - 1 }, mines: { day: DAY, best: 30 } };
    keepBest(disk, other);
    expect(disk.daily).toEqual({ cooking: { day: DAY }, mines: { day: DAY, best: 30 } });
  });
});
