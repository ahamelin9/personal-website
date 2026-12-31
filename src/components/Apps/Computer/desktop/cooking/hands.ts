// What every step in Cooking Alex is built from (steps.ts and moves.ts): what
// it is given, what it has to answer to, how a thing done is marked, and the
// word over it that says so. Pure but for the pen.
import type { Pen } from '../pen';
import { isGivenUp } from '../program';
import type { SoundName } from '../sounds';
import * as art from './art';
import { gradeOf, PERFECT, SAYS, wholeOf, type Task } from './menu';

/** Where it is done: the counter, under a strip of wall */
export const AREA = { w: 240, h: 162, wall: 24 };
export const MID = { x: 120, y: 95 };

export interface Kitchen {
  play: (sound: SoundName) => void;
  held: ReadonlySet<string>;
  /** How good the tool is, from 0: how it looks, and by HELPS how much easier it is */
  level: number;
  /** In Dinner Rush: fewer of everything */
  quick: boolean;
  random: () => number;
}
export type Way = 'Left' | 'Right' | 'Up' | 'Down';
/** What a perfect cook would do now, for the tests and for computer-bots.mjs */
export type Want = { press: [x: number, y: number] } | { hold: boolean } | { drag: [x: number, y: number]; /** By keys: only now and then, where it matters */ way?: Way } | { swipe: Way } | undefined;
export interface Step {
  step: (dt: number) => void;
  down?: (x: number, y: number) => void;
  move?: (x: number, y: number) => void;
  up?: (x: number, y: number) => void;
  key?: (key: string) => void;
  done: () => boolean;
  score: () => number;
  draw: (pen: Pen) => void;
  want: () => Want;
}

export const clamp = (n: number, min = 0, max = 1) => Math.min(max, Math.max(min, n));
/** All right up to `full` away, and worth nothing from `none` */
export const near = (off: number, full: number, none: number) => clamp(1 - (off - full) / (none - full));
/** Whatever wasn't got to is worth nothing */
export const outOf = (many: number, scores: readonly number[]) => wholeOf([...scores, ...Array<number>(Math.max(0, many - scores.length)).fill(0)]);
export const ARROW: Record<string, Way> = { ArrowLeft: 'Left', a: 'Left', ArrowRight: 'Right', d: 'Right', ArrowUp: 'Up', w: 'Up', ArrowDown: 'Down', s: 'Down' };
export const isPress = (key: string) => key === ' ' || key === 'Enter';

/** A word over each thing done, that floats up and goes */
export const createWords = ({ play }: Kitchen) => {
  let list: { x: number; y: number; grade: number; age: number }[] = [];
  return {
    say: (x: number, y: number, score: number) => {
      const grade = gradeOf(score);
      // In place of one still there
      list = list.filter(w => Math.abs(w.x - x) > 30 || Math.abs(w.y - w.age * 16 - y) > 14);
      list.push({ x: clamp(x, 30, AREA.w - 30), y, grade, age: 0 });
      play((['nope', 'soso', 'nice', 'nice', 'spotOn'] as const)[grade]);
    },
    step: (dt: number) => {
      list.forEach(w => { w.age += dt; });
      list = list.filter(w => w.age < 0.8);
    },
    draw: (pen: Pen) => list.forEach(({ x, y, grade, age }) => {
      if (grade === PERFECT) art.rainbow(pen, SAYS[grade], x, y - age * 16, age);
      else art.word(pen, SAYS[grade], x, y - age * 16, (['red', 'white', 'yellow', 'lime'] as const)[grade]);
    })
  };
};
/** Held down, by the pointer or the space bar. A space bar still down from the step before doesn't count */
export const createGrip = ({ held }: Kitchen) => {
  let pointer = false, bar = false, lost = false;
  return {
    down: () => { pointer = true; },
    /** Given up, it is only let go of: the pour can go on where it was */
    up: (x: number, y: number) => {
      pointer = false;
      lost = isGivenUp(x, y);
    },
    key: (key: string) => { if (isPress(key)) bar = held.has(key); },
    on: () => {
      if (bar && !held.has(' ') && !held.has('Enter')) bar = false;
      return pointer || bar;
    },
    isLost: () => lost,
    find: () => { lost = false; }
  };
};
/** A step that is only work: all right if it is done in time, less if it was slow */
export const forTime = (part: number, time: number, par: number, limit: number) => (part < 1 ? part * 0.55 : clamp(1 - Math.max(0, time - par) / (limit - par) * 0.6));

export type Make = (kitchen: Kitchen, task: Task) => Step;
