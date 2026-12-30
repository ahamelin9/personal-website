// Mini Golf's level select: a list of its worlds, each with a picture, what is
// new there and the best round, and one of them open at a time to show its nine
// holes (Alex, 2026-12-30). Every world is open from the start; the holes in one
// open up one after the other. It scrolls by a finger, by its arrows or by keys.
import { GREEN, HOLES, holeOf, NINE, numberOf, WORLDS, worldAt } from './courses';
import { textWidth } from './font';
import { drawTile, short, TICK, type Picker } from './levels';
import type { Ink, Pen } from './pen';
import { DONE, type Disk } from './program';
import { disc, line } from './shapes';

/** Whether a hole can be picked: the first of a world, one after a hole that is done, or one done already */
export const isOpen = ({ shots }: Pick<Disk, 'shots'>, level: number) => numberOf(level) === 1 || !!shots[level - 1] || !!shots[level - 2];

// ---- A picture of each world, 52 by 34
const PICTURE = { w: 52, h: 34 };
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

// ---- The list
const HEAD = 17, FOOT = 21, WIDE = GREEN.w;
const ROW = 40, TILE = { w: 44, h: 49 }, GAP = 2, NINES = (TILE.h + GAP) * 2 + GAP;
/** A hole's small picture */
export const SMALL = { w: 36, h: 25 };
const UP = ['...x...', '..xxx..', '.xxxxx.', 'xxxxxxx'], DOWN = [...UP].reverse();
/** Seconds for a world to open */
const OPENS = 0.16;
const ACROSS = 5;

/** `at`: the hole being played. `start` begins one. `picture` draws one small */
export const createWorlds = (disk: Disk, high: number, at: number, start: (level: number) => void, picture: (pen: Pen, level: number) => void): Picker => {
  const view = high - HEAD - FOOT;
  let open: number | undefined = worldAt(at), grown = 1;
  /** What the keys are on: a world, or a hole of the open one; 0 for the world itself */
  let marked = { world: worldAt(at), hole: numberOf(at) }, refused = false;
  let down = 0, to: number | undefined;
  const topOf = (world: number, part = grown) => world * ROW + (open !== undefined && world > open ? NINES * part : 0);
  const limit = (y: number, part = grown) => Math.min(topOf(WORLDS.length, part), Math.max(0, y)) && Math.max(0, Math.min(topOf(WORLDS.length, part) - view, y));
  down = limit(topOf(worldAt(at)));
  const doneIn = (world: number) => Array.from({ length: NINE }, (_, i) => disk.shots[world * NINE + i] ?? 0).filter(Boolean).length;
  const toggle = (world: number) => {
    const before = topOf(world) - down;
    open = open === world ? undefined : world;
    marked = { world, hole: 0 };
    grown = open === undefined ? 1 : 0;
    // The one pressed stays under the finger, and then goes up to the top as it opens
    down = topOf(world) - before;
    to = open === undefined ? limit(down) : limit(topOf(world), 1);
  };
  /** Scrolls no further than it has to for what is marked */
  const show = () => {
    const { world, hole } = marked, y = topOf(world, 1) + (hole ? ROW + GAP + Math.floor((hole - 1) / ACROSS) * (TILE.h + GAP) : 0), h = hole ? TILE.h + GAP : ROW;
    const from = to ?? down;
    to = limit(Math.max(y + h - view, Math.min(from, y)), 1);
  };
  /** What there is to press, by its place in the window */
  const boxes = () => {
    const y = high - FOOT + 2, h = FOOT - 4, list: { target: string | number; x: number; y: number; w: number; h: number }[] = [{ target: 'back', x: 3, y, w: 48, h }];
    const range = topOf(WORLDS.length) - view;
    if (range > 0) list.push({ target: 'before', x: WIDE - 65, y, w: 30, h }, { target: 'after', x: WIDE - 33, y, w: 30, h });
    return list;
  };
  const inList = () => {
    const list: { target: string | number; x: number; y: number; w: number; h: number }[] = [], shift = HEAD - Math.round(down);
    WORLDS.forEach((_, world) => {
      const y = Math.round(topOf(world)) + shift;
      list.push({ target: `world ${world}`, x: 2, y, w: WIDE - 9, h: ROW - 1 });
      if (world === open && grown === 1) for (let i = 0; i < NINE; i++) {
        list.push({ target: world * NINE + i + 1, x: 3 + (i % ACROSS) * (TILE.w + GAP), y: y + ROW + Math.floor(i / ACROSS) * (TILE.h + GAP), ...TILE });
      }
    });
    return list;
  };
  const scroll = (by: number) => { to = limit((to ?? down) + by); };
  const choose = (target: string | number): boolean => {
    refused = false;
    if (target === 'back') return true;
    if (target === 'before' || target === 'after') scroll(target === 'after' ? view - ROW : ROW - view);
    else if (typeof target === 'string') toggle(Number(target.slice(6)));
    else {
      marked = { world: worldAt(target), hole: numberOf(target) };
      refused = !isOpen(disk, target);
      if (!refused) start(target);
      return !refused;
    }
    return false;
  };
  const drawWorld = (pen: Pen, world: number, y: number, pressed: boolean) => {
    const { name, about } = WORLDS[world], done = doneIn(world), best = disk.bests.golf[world] ?? 0;
    pen.box(2, y, WIDE - 9, ROW - 1, pressed ? 'silver' : 'mist', pressed);
    if (marked.world === world && !marked.hole) pen.frame(2, y, WIDE - 9, ROW - 1, 'purple');
    pen.frame(4, y + 2, PICTURE.w + 2, PICTURE.h + 1, 'black');
    pen.within(5, y + 3, PICTURE.w, PICTURE.h - 1, SCENES[world]);
    pen.text(name, 64, y + 5, 'black', true);
    pen.text(about, 64, y + 16, 'slate');
    if (done === NINE) pen.sprite(TICK, 64, y + 28, { x: 'green' });
    const said = done === NINE ? 'All 9 holes' : `${done} of ${NINE} holes`, left = done === NINE ? 74 : 64;
    pen.text(said, left, y + 27, 'black');
    if (best) pen.text(`Best round ${short(best)}`, left + textWidth(said) + 8, y + 27, 'purple');
    pen.sprite(open === world ? UP : DOWN, WIDE - 20, y + 8, { x: 'black' });
  };
  return {
    targetAt: (x, y) => (y >= HEAD && y < high - FOOT ? inList() : boxes()).find(b => x >= b.x && y >= b.y && x < b.x + b.w && y < b.y + b.h)?.target,
    choose,
    refused: () => refused,
    drag: by => {
      to = undefined;
      down = limit(down - by);
    },
    step: dt => {
      if (grown === 1 && to === undefined) return 'rest';
      grown = Math.min(1, grown + dt / OPENS);
      if (to !== undefined) {
        down += (to - down) * Math.min(1, dt * 16);
        if (grown === 1 && Math.abs(to - down) < 0.6) {
          down = to;
          to = undefined;
        }
      }
      return 'changed';
    },
    key: key => {
      const { world, hole } = marked, plain = key.length === 1 ? key.toLowerCase() : key;
      if (key === ' ' || key === 'Enter') return choose(hole ? world * NINE + hole : `world ${world}`);
      const on = (next: Partial<typeof marked>) => {
        marked = { ...marked, ...next };
        refused = false;
        show();
        return false;
      };
      if (plain === 'ArrowDown' || plain === 's') {
        if (open === world && !hole) return on({ hole: 1 });
        if (hole && hole <= ACROSS) return on({ hole: Math.min(NINE, hole + ACROSS) });
        return world + 1 < WORLDS.length ? on({ world: world + 1, hole: 0 }) : false;
      }
      if (plain === 'ArrowUp' || plain === 'w') {
        if (hole) return on({ hole: hole > ACROSS ? hole - ACROSS : 0 });
        if (!world) return false;
        return on({ world: world - 1, hole: world - 1 === open ? ACROSS + 1 : 0 });
      }
      if (hole && (plain === 'ArrowLeft' || plain === 'a') && hole > 1) return on({ hole: hole - 1 });
      if (hole && (plain === 'ArrowRight' || plain === 'd') && hole < NINE) return on({ hole: hole + 1 });
      return false;
    },
    draw: (pen, pressed) => {
      pen.rect(0, 0, WIDE, high, 'mist');
      const level = marked.world * NINE + marked.hole;
      if (refused) pen.middle(`Finish hole ${marked.hole - 1} first`, WIDE / 2, 5, 'red', true);
      else if (marked.hole) pen.middle(`${marked.hole}. ${holeOf(level).name}, par ${holeOf(level).par}`, WIDE / 2, 5, 'black', true);
      else pen.middle('Pick a world', WIDE / 2, 5, 'black', true);
      pen.within(0, HEAD, WIDE, view, pen => {
        pen.rect(0, 0, WIDE, view, 'silver');
        for (const { target, ...box } of inList()) {
          const y = box.y - HEAD;
          if (y > view || y + box.h < 0) continue;
          if (typeof target === 'string') {
            drawWorld(pen, Number(target.slice(6)), y, pressed === target);
            continue;
          }
          const n = disk.shots[target - 1] ?? 0;
          drawTile(pen, { ...box, y }, { label: `${numberOf(target)}`, open: isOpen(disk, target), marked: level === target, pressed: pressed === target, done: !!n, note: n && n !== DONE ? `${n} shot${n === 1 ? '' : 's'}` : '', picture: SMALL, draw: small => picture(small, target) });
        }
        // Beside the ninth: what the nine come to
        if (open !== undefined && grown === 1) {
          const x = 3 + 4 * (TILE.w + GAP) + TILE.w / 2, y = Math.round(topOf(open)) - Math.round(down) + ROW + TILE.h + GAP, mine = disk.shots.slice(open * NINE, (open + 1) * NINE);
          pen.middle(`Par ${WORLDS[open].holes.reduce((all, hole) => all + hole.par, 0)}`, x, y + 12, 'black');
          if (mine.length === NINE && mine.every(n => n && n !== DONE)) pen.middle(`Yours ${mine.reduce((all, n) => all + n, 0)}`, x, y + 25, 'purple');
        }
        const all = topOf(WORLDS.length), thumb = Math.round((view * view) / all);
        pen.rect(WIDE - 5, 0, 3, view, 'mist');
        pen.rect(WIDE - 5, Math.round((down / all) * view), 3, thumb, 'slate');
      });
      for (const { target, x, y, w, h } of boxes()) {
        if (target === 'back') {
          pen.button('Back', x, y, w, h, pressed === target);
          pen.text(`${disk.shots.filter(Boolean).length} of ${HOLES.length} holes done`, x + w + 6, y + 5, 'purple');
        } else {
          pen.box(x, y, w, h, 'mist', pressed === target);
          pen.sprite(target === 'after' ? DOWN : UP, x + 11, y + 6, { x: (target === 'after' ? limit(down + 1) > down : down > 0) ? 'black' : 'silver' });
        }
      }
    }
  };
};
