// Mini Golf's level select: the list in worldlist.ts, of its worlds and their nine
// holes, with a picture of each world. Every world is open from the start; the
// holes in one open up one after the other (Alex, 2026-12-30).
import { GREEN, holeOf, NINE, numberOf, WORLDS } from './courses';
import { short, type Picker } from './levels';
import type { Ink, Pen } from './pen';
import { DONE, type Disk } from './program';
import { disc, line } from './shapes';
import { createWorldList } from './worldlist';

/** Whether a hole can be picked: the first of a world, one after a hole that is done, or one done already */
export const isOpen = ({ shots }: Pick<Disk, 'shots'>, level: number) => numberOf(level) === 1 || !!shots[level - 1] || !!shots[level - 2];

// ---- A picture of each world, 52 by 34 (worldlist.ts, PICTURE)
const hill = (pen: Pen, x: number, y: number, r: number, ink: Ink) => disc(pen, x, y + r, r, ink);
/** Something that comes to a point */
const peak = (pen: Pen, x: number, top: number, high: number, slant: number, ink: Ink) => {
  for (let i = 0; i < high; i++) pen.rect(Math.round(x - i * slant), top + i, Math.max(1, Math.round(i * slant * 2)), 1, ink);
};
const flag = (pen: Pen, x: number, y: number, pole: Ink = 'white') => {
  pen.rect(x, y - 12, 1, 12, pole);
  pen.sprite(['xx..', 'xxxx', 'xx..'], x + 1, y - 12, { x: 'red' });
};
const SCENES: readonly ((pen: Pen) => void)[] = [
  pen => {
    pen.rect(0, 0, 52, 34, 'sky');
    disc(pen, 44, 7, 4, 'yellow');
    pen.rect(8, 6, 9, 2, 'white');
    pen.rect(10, 4, 5, 2, 'white');
    hill(pen, 12, 16, 22, 'lime');
    hill(pen, 40, 20, 26, 'green');
    pen.rect(11, 15, 2, 7, 'brown');
    disc(pen, 12, 12, 5, 'green');
    flag(pen, 36, 25);
    disc(pen, 28, 28, 2, 'white');
  },
  pen => {
    pen.rect(0, 0, 52, 34, 'sky');
    disc(pen, 40, 8, 5, 'orange');
    pen.rect(0, 15, 52, 8, 'blue');
    for (const [x, y] of [[4, 17], [20, 19], [34, 17], [44, 20]]) pen.rect(x, y, 5, 1, 'white');
    hill(pen, 16, 22, 40, 'yellow');
    for (let i = 0; i < 14; i++) pen.rect(12 + Math.round(i * i * 0.025), 27 - i, 2, 1, 'brown');
    for (const [dx, dy] of [[-8, 3], [-6, -3], [0, -5], [6, -3], [8, 3]]) for (const down of [0, 1]) line(pen, 16, 13 + down, 16 + dx, 13 + dy + down, 'green');
    pen.box(32, 24, 10, 7, 'orange');
    pen.rect(32, 27, 10, 1, 'brown');
    pen.rect(36, 26, 2, 3, 'yellow');
  },
  pen => {
    pen.rect(0, 0, 52, 34, 'blue');
    for (const [x, y] of [[3, 4], [12, 9], [47, 5], [30, 3], [40, 11], [6, 15], [49, 17]]) pen.rect(x, y, 1, 1, 'white');
    peak(pen, 32, 5, 24, 0.8, 'slate');
    peak(pen, 32, 5, 9, 0.8, 'white');
    peak(pen, 14, 12, 18, 0.8, 'silver');
    peak(pen, 14, 12, 6, 0.8, 'white');
    pen.rect(0, 26, 52, 8, 'white');
    for (const x of [7, 45]) {
      pen.rect(x, 27, 1, 3, 'brown');
      peak(pen, x + 0.5, 15, 5, 0.7, 'green');
      peak(pen, x + 0.5, 19, 8, 0.6, 'green');
    }
    disc(pen, 25, 28, 3, 'mist');
    disc(pen, 25, 23, 2, 'mist');
    pen.rect(25, 23, 2, 1, 'orange');
  },
  pen => {
    pen.rect(0, 0, 52, 34, 'purple');
    disc(pen, 22, 4, 4, 'slate');
    disc(pen, 29, 3, 3, 'slate');
    peak(pen, 26, 2, 30, 0.85, 'brown');
    pen.rect(18, 2, 16, 8, 'purple');
    disc(pen, 24, 4, 3, 'slate');
    disc(pen, 31, 3, 2, 'slate');
    pen.rect(19, 10, 14, 2, 'yellow');
    for (const [x, h] of [[21, 9], [26, 17], [30, 6]]) pen.rect(x, 11, 2, h, 'red');
    pen.rect(0, 28, 52, 6, 'red');
    for (const x of [3, 14, 27, 39]) pen.rect(x, 30 + (x % 2), 7, 1, 'yellow');
    for (const [x, y] of [[14, 6], [37, 5], [40, 12], [11, 13]]) pen.rect(x, y, 2, 2, 'orange');
  },
  pen => {
    pen.rect(0, 0, 52, 34, 'black');
    disc(pen, 39, 10, 7, 'yellow');
    for (const [x, y] of [[4, 6], [20, 3], [27, 12], [49, 20]]) pen.rect(x, y, 1, 1, 'white');
    hill(pen, 14, 19, 26, 'purple');
    hill(pen, 44, 24, 24, 'purple');
    // A crooked house on the hill
    pen.rect(6, 12, 12, 12, 'slate');
    peak(pen, 12, 5, 8, 1, 'brown');
    pen.rect(8, 14, 3, 3, 'yellow');
    pen.rect(13, 14, 3, 3, 'yellow');
    pen.rect(11, 19, 3, 5, 'black');
    pen.sprite(['..www..', '.wwwww.', '.wkwkw.', '.wwwww.', 'wwwkwww', '.wwwww.', '.w.w.w.'], 25, 14, { w: 'white', k: 'black' });
    pen.box(37, 24, 5, 8, 'silver');
    disc(pen, 47, 28, 3, 'orange');
    pen.rect(47, 24, 1, 2, 'green');
    pen.rect(45, 27, 1, 1, 'black');
    pen.rect(48, 27, 1, 1, 'black');
  },
  pen => {
    pen.rect(0, 0, 52, 34, 'pink');
    for (let x = 3; x < 52; x += 8) pen.rect(x, 0, 2, 26, 'white');
    pen.rect(0, 26, 52, 8, 'orange');
    pen.box(4, 18, 12, 12, 'yellow');
    pen.middle('A', 10, 21, 'red', true);
    pen.box(16, 18, 12, 12, 'sky');
    pen.middle('B', 22, 21, 'blue', true);
    pen.box(10, 6, 12, 12, 'lime');
    pen.middle('C', 16, 9, 'purple', true);
    disc(pen, 41, 23, 8, 'red');
    pen.rect(33, 22, 16, 3, 'white');
    pen.rect(38, 17, 2, 2, 'white');
  },
  pen => {
    pen.rect(0, 0, 52, 34, 'black');
    for (const [x, y] of [[4, 5], [9, 26], [16, 11], [21, 3], [46, 28], [49, 9], [36, 31], [3, 17], [28, 28], [42, 3]]) pen.rect(x, y, 1, 1, 'white');
    disc(pen, 32, 16, 9, 'orange');
    pen.rect(24, 13, 16, 2, 'yellow');
    pen.rect(24, 19, 15, 1, 'brown');
    line(pen, 17, 22, 47, 10, 'silver');
    line(pen, 17, 23, 47, 11, 'purple');
    disc(pen, 10, 10, 3, 'sky');
    pen.sprite(['...w...', '..www..', '..wbw..', '..www..', '.rwwwr.', '.rwwwr.', '...y...'], 10, 18, { w: 'white', b: 'blue', r: 'red', y: 'yellow' });
  }
];

/** `at`: the hole being played. `start` begins one. `picture` draws one small */
export const createWorlds = (disk: Disk, high: number, at: number, start: (level: number) => void, picture: (pen: Pen, level: number) => void): Picker => createWorldList({
  wide: GREEN.w, high, each: NINE, things: 'holes', at, start, picture,
  worlds: WORLDS.map(({ name, about }, i) => ({ name, about, scene: SCENES[i] })),
  isOpen: level => isOpen(disk, level),
  isDone: level => !!disk.shots[level - 1],
  title: level => `${numberOf(level)}. ${holeOf(level).name}, par ${holeOf(level).par}`,
  asks: level => `Finish hole ${numberOf(level) - 1} first`,
  note: level => {
    const n = disk.shots[level - 1] ?? 0;
    return n && n !== DONE ? `${n} shot${n === 1 ? '' : 's'}` : '';
  },
  best: world => (disk.bests.golf[world] ? `Best round ${short(disk.bests.golf[world])}` : ''),
  // What the nine come to
  beside: (pen, world, x, y) => {
    const mine = disk.shots.slice(world * NINE, (world + 1) * NINE);
    pen.middle(`Par ${WORLDS[world].holes.reduce((all, hole) => all + hole.par, 0)}`, x, y + 12, 'black');
    if (mine.length === NINE && mine.every(n => n && n !== DONE)) pen.middle(`Yours ${mine.reduce((all, n) => all + n, 0)}`, x, y + 25, 'purple');
  }
});
