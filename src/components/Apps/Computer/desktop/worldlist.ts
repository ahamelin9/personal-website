// A level select for a game with worlds: a list of them, each with a picture,
// what is new there and the best score, and one of them open at a time to show
// its levels (Alex, 2026-12-30). Mini Golf's is worlds.ts, Frogger's in
// frogger.ts. It scrolls by a finger, by its arrows or by keys.
import { textWidth } from './font';
import { drawTile, LOCK, TICK, type Picker } from './levels';
import type { Pen } from './pen';

/** A picture of a world */
export const PICTURE = { w: 52, h: 34 };
const HEAD = 17, FOOT = 21;
const ROW = 40, TILE = { w: 44, h: 49 }, GAP = 2;
/** A level's small picture */
export const SMALL = { w: 36, h: 25 };
const UP = ['...x...', '..xxx..', '.xxxxx.', 'xxxxxxx'], DOWN = [...UP].reverse();
/** Seconds for a world to open */
const OPENS = 0.16;
const ACROSS = 5;

/** Levels count from 1, on through the worlds */
export interface WorldList {
  wide: number;
  high: number;
  /** `locked`: all of it is still to be bought */
  worlds: readonly { name: string; about: string; scene: (pen: Pen) => void; locked?: boolean }[];
  /** How many levels to a world */
  each: number;
  /** What they are called: "holes" */
  things: string;
  /** The level being played */
  at: number;
  isOpen: (level: number) => boolean;
  isDone: (level: number) => boolean;
  /** Along the top, for the level that is marked; and what a locked one asks for */
  title: (level: number) => string;
  asks: (level: number) => string;
  /** Under a level's picture */
  note: (level: number) => string;
  /** Beside how many are done */
  best: (world: number) => string;
  picture: (pen: Pen, level: number) => void;
  /** In the room after the last tile, its middle at x */
  beside?: (pen: Pen, world: number, x: number, y: number) => void;
  start: (level: number) => void;
}

export const createWorldList = ({ wide, high, worlds, each, things, at, isOpen, isDone, title, asks, note, best, picture, beside, start }: WorldList): Picker => {
  const view = high - HEAD - FOOT, TILES = Math.ceil(each / ACROSS) * (TILE.h + GAP) + GAP;
  const worldAt = (level: number) => Math.floor((level - 1) / each), numberOf = (level: number) => ((level - 1) % each) + 1;
  let open: number | undefined = worldAt(at), grown = 1;
  /** What the keys are on: a world, or a level of the open one; 0 for the world itself */
  let marked = { world: worldAt(at), hole: numberOf(at) }, refused = false;
  let down = 0, to: number | undefined;
  const topOf = (world: number, part = grown) => world * ROW + (open !== undefined && world > open ? TILES * part : 0);
  const limit = (y: number, part = grown) => Math.max(0, Math.min(topOf(worlds.length, part) - view, y));
  down = limit(topOf(worldAt(at)));
  const doneIn = (world: number) => Array.from({ length: each }, (_, i) => isDone(world * each + i + 1)).filter(Boolean).length;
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
  type Press = { target: string | number; x: number; y: number; w: number; h: number };
  /** What there is to press, by its place in the window */
  const boxes = () => {
    const y = high - FOOT + 2, h = FOOT - 4, list: Press[] = [{ target: 'back', x: 3, y, w: 48, h }];
    if (topOf(worlds.length) > view) list.push({ target: 'before', x: wide - 65, y, w: 30, h }, { target: 'after', x: wide - 33, y, w: 30, h });
    return list;
  };
  const inList = () => {
    const list: Press[] = [], shift = HEAD - Math.round(down);
    worlds.forEach((_, world) => {
      const y = Math.round(topOf(world)) + shift;
      list.push({ target: `world ${world}`, x: 2, y, w: wide - 9, h: ROW - 1 });
      if (world === open && grown === 1) for (let i = 0; i < each; i++) {
        list.push({ target: world * each + i + 1, x: 3 + (i % ACROSS) * (TILE.w + GAP), y: y + ROW + Math.floor(i / ACROSS) * (TILE.h + GAP), ...TILE });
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
      refused = !isOpen(target);
      if (!refused) start(target);
      return !refused;
    }
    return false;
  };
  const drawWorld = (pen: Pen, world: number, y: number, pressed: boolean) => {
    const { name, about, scene, locked } = worlds[world], done = doneIn(world);
    pen.box(2, y, wide - 9, ROW - 1, pressed ? 'silver' : 'mist', pressed);
    if (marked.world === world && !marked.hole) pen.frame(2, y, wide - 9, ROW - 1, 'purple');
    pen.frame(4, y + 2, PICTURE.w + 2, PICTURE.h + 1, 'black');
    pen.within(5, y + 3, PICTURE.w, PICTURE.h - 1, scene);
    pen.text(name, 64, y + 5, 'black', true);
    if (locked) pen.sprite(LOCK, 64 + textWidth(name, true) + 6, y + 5, { x: 'slate' });
    pen.text(about, 64, y + 16, 'slate');
    if (done === each) pen.sprite(TICK, 64, y + 28, { x: 'green' });
    const said = done === each ? `All ${each} ${things}` : `${done} of ${each} ${things}`, left = done === each ? 74 : 64;
    pen.text(said, left, y + 27, 'black');
    pen.text(best(world), left + textWidth(said) + 8, y + 27, 'purple');
    pen.sprite(open === world ? UP : DOWN, wide - 20, y + 8, { x: 'black' });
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
      if (key === ' ' || key === 'Enter') return choose(hole ? world * each + hole : `world ${world}`);
      const on = (next: Partial<typeof marked>) => {
        marked = { ...marked, ...next };
        refused = false;
        show();
        return false;
      };
      if (plain === 'ArrowDown' || plain === 's') {
        if (open === world && !hole) return on({ hole: 1 });
        if (hole && hole + ACROSS <= Math.ceil(each / ACROSS) * ACROSS) return on({ hole: Math.min(each, hole + ACROSS) });
        return world + 1 < worlds.length ? on({ world: world + 1, hole: 0 }) : false;
      }
      if (plain === 'ArrowUp' || plain === 'w') {
        if (hole) return on({ hole: hole > ACROSS ? hole - ACROSS : 0 });
        if (!world) return false;
        return on({ world: world - 1, hole: world - 1 === open ? Math.floor((each - 1) / ACROSS) * ACROSS + 1 : 0 });
      }
      if (hole && (plain === 'ArrowLeft' || plain === 'a') && hole > 1) return on({ hole: hole - 1 });
      if (hole && (plain === 'ArrowRight' || plain === 'd') && hole < each) return on({ hole: hole + 1 });
      return false;
    },
    draw: (pen, pressed) => {
      pen.rect(0, 0, wide, high, 'mist');
      const level = marked.world * each + marked.hole;
      if (refused) pen.middle(asks(level), wide / 2, 5, 'red', true);
      else pen.middle(marked.hole ? title(level) : 'Pick a world', wide / 2, 5, 'black', true);
      pen.within(0, HEAD, wide, view, pen => {
        pen.rect(0, 0, wide, view, 'silver');
        for (const { target, ...box } of inList()) {
          const y = box.y - HEAD;
          if (y > view || y + box.h < 0) continue;
          if (typeof target === 'string') {
            drawWorld(pen, Number(target.slice(6)), y, pressed === target);
            continue;
          }
          drawTile(pen, { ...box, y }, { label: `${numberOf(target)}`, open: isOpen(target), marked: level === target, pressed: pressed === target, done: isDone(target), note: note(target), picture: SMALL, draw: small => picture(small, target) });
        }
        if (open !== undefined && grown === 1) beside?.(pen, open, 3 + 4 * (TILE.w + GAP) + TILE.w / 2, Math.round(topOf(open)) - Math.round(down) + ROW + TILE.h + GAP);
        const all = topOf(worlds.length), thumb = Math.round((view * view) / all);
        pen.rect(wide - 5, 0, 3, view, 'mist');
        pen.rect(wide - 5, Math.round((down / all) * view), 3, thumb, 'slate');
      });
      for (const { target, x, y, w, h } of boxes()) {
        if (target === 'back') {
          pen.button('Back', x, y, w, h, pressed === target);
          const all = worlds.length * each;
          pen.text(`${Array.from({ length: all }, (_, i) => isDone(i + 1)).filter(Boolean).length} of ${all} ${things} done`, x + w + 6, y + 5, 'purple');
        } else {
          pen.box(x, y, w, h, 'mist', pressed === target);
          pen.sprite(target === 'after' ? DOWN : UP, x + 11, y + 6, { x: (target === 'after' ? limit(down + 1) > down : down > 0) ? 'black' : 'silver' });
        }
      }
    }
  };
};
