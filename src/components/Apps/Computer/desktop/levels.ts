// Levels: which one a game starts at, and the level select, a grid of them
// all, with those not reached yet in grey beside a padlock: a look at what is
// ahead, to play towards (Alex, 2026-12-29). A game has a
// button for it on its first screen; desktop.ts opens it, over the game. Pure
// but for the pen.
import { textWidth } from './font';
import type { Ink, Pen } from './pen';
import type { SoundName } from './sounds';
import type { Disk, LevelGame, Levels, Stepped } from './program';

const SQUARES = ['xxx.xxx', 'xxx.xxx', 'xxx.xxx', '.......', 'xxx.xxx', 'xxx.xxx', 'xxx.xxx'];
export const LOCK = ['..xxx..', '.x...x.', '.x...x.', 'xxxxxxx', 'xxx.xxx', 'xxx.xxx', 'xxxxxxx'];
const BACK = ['...x', '..xx', '.xxx', 'xxxx', '.xxx', '..xx', '...x'];
const ON = BACK.map(row => [...row].reverse().join(''));

/** A level that has been passed */
export const TICK = ['......x', '.....xx', 'x...xx.', 'xx.xx..', '.xxx...', '..x....'];

/** The button on a first screen, in dots. A press may miss it by a little */
const BUTTON = { w: 84, h: 17 }, SLACK = 3;

/** `middle` and `top`: where the game draws its button. `pick` opens the level select */
export const createLevels = (disk: Disk, game: LevelGame, middle: number, top: number, pick: () => void, named = (level: number) => `Level ${level}`) => {
  const kept = disk.levels[game], best = disk.bests[game];
  // Level 1 each time the game is opened, so that anyone handed the phone gets the easy one (Alex)
  let from = 1, now = 1;
  /** The score as this level began. What a level keeps is the points earned on it, not the whole game's (Alex) */
  let before = 0;
  /** The best there was as this game began */
  let toBeat = 0;
  const isBest = () => toBeat > 0 && disk.best[game] > toBeat;
  const score = (points: number) => {
    disk.best[game] = Math.max(disk.best[game], points);
    keep(now, points - before);
  };
  const keep = (level: number, points: number) => {
    while (best.length < level) best.push(0);
    best[level - 1] = Math.max(best[level - 1], points);
  };
  return {
    at: () => now,
    reached: () => kept.reached,
    bestOn: (level: number) => best[level - 1] ?? 0,
    best: () => disk.best[game],
    /** The level for a new game: the one last picked, not the one last lost on */
    begin: () => {
      before = 0;
      toBeat = disk.best[game];
      return (now = from);
    },
    /** The game's score so far */
    score,
    /** The game is over, with that score: what it sounds like. A first game has nothing to beat */
    ended: (points: number): SoundName => {
      score(points);
      return isBest() ? 'best' : 'over';
    },
    /** What the end of one says */
    overText: () => (isBest() ? 'New best!' : 'Game over'),
    /** Beat the one it began against: what counts there is how many times */
    won: () => {
      keep(from, (best[from - 1] ?? 0) + 1);
      disk.best[game]++;
    },
    /** Picked in the level select: new games start there until this one is closed */
    startAt: (level: number) => { from = level; },
    /** A level has begun, so it can be picked after this. `points`: the score so far, the end of the last level's */
    reach: (level: number, points?: number) => {
      if (points !== undefined && level !== now) {
        keep(now, points - before);
        before = points;
      }
      now = level;
      kept.reached = Math.max(kept.reached, level);
    },
    /** True if the press was on the button */
    press: (x: number, y: number) => {
      if (Math.abs(x - middle) > BUTTON.w / 2 + SLACK || y < top - SLACK || y > top + BUTTON.h + SLACK) return false;
      pick();
      return true;
    },
    draw: (pen: Pen) => {
      const left = Math.round(middle - BUTTON.w / 2);
      pen.box(left, top, BUTTON.w, BUTTON.h, 'mist');
      pen.sprite(SQUARES, left + 7, top + 5, { x: 'purple' });
      pen.middle(named(now), left + BUTTON.w / 2 + 8, top + 5, 'black', true);
    }
  };
};

/** How much more anything is worth on a level than on the first: a fifth for each, as they get harder (Alex, 2026-12-31). Tetris multiplies its lines by the whole level, as it always did */
export const pays = (level: number) => (level + 4) / 5;
export const worth = (points: number, level: number) => Math.round(points * pays(level));

/** What is left of a level, shown while it is played in place of the best score (Alex) */
export const toGo = (left: number, thing?: string) => `${left} ${thing ? `${thing}${left === 1 ? '' : 's'} ` : ''}to go`;

// ---- The level select
const ACROSS = 5, DOWN = 2;
/** Levels to a page */
export const PAGE = ACROSS * DOWN;
const GAP = 2, HEAD = 28, FOOT = 21;

/** The level select while it is open: the page it shows, the level marked, and a locked one that was just pressed */
export interface Select { page: number; marked: number; refused?: boolean }
/** What there is to press in it: a level, or a button */
export type Target = number | 'back' | 'before' | 'after';
export const openSelect = (levels: Levels): Select => ({ page: Math.floor((levels.at() - 1) / PAGE), marked: levels.at() });

/** The next one to reach always shows, so there is always something ahead */
const pages = (levels: Levels) => (levels.last ? Math.ceil(levels.last / PAGE) : Math.floor(levels.reached() / PAGE) + 1);
/** The last level it shows on any page */
const end = (levels: Levels) => levels.last ?? pages(levels) * PAGE;
/** The boxes in a window of that size */
const boxes = (levels: Levels, { page }: Select, width: number, height: number) => {
  const w = Math.floor((width - 6 + GAP) / ACROSS) - GAP, down = end(levels) <= ACROSS ? 1 : DOWN, h = Math.min(58, Math.floor((height - HEAD - FOOT + GAP) / down) - GAP);
  const left = Math.floor((width - ACROSS * (w + GAP) + GAP) / 2), top = HEAD + Math.floor((height - HEAD - FOOT - down * (h + GAP) + GAP) / 2);
  const list: { target: Target; x: number; y: number; w: number; h: number }[] = Array.from({ length: PAGE }, (_, i) => (
    { target: page * PAGE + i + 1, x: left + (i % ACROSS) * (w + GAP), y: top + Math.floor(i / ACROSS) * (h + GAP), w, h })).filter(({ target }) => target <= end(levels));
  const foot = { y: height - FOOT + 2, h: FOOT - 4 };
  list.push({ target: 'back', x: left, w: 48, ...foot });
  if (page + 1 < pages(levels)) list.push({ target: 'after', x: width - left - 30, w: 30, ...foot });
  if (page) list.push({ target: 'before', x: width - left - 62, w: 30, ...foot });
  return list;
};
export const targetAt = (levels: Levels, select: Select, width: number, height: number, x: number, y: number) =>
  boxes(levels, select, width, height).find(b => x >= b.x && y >= b.y && x < b.x + b.w && y < b.y + b.h)?.target;

/** Presses something in it. True if it is to close: it was sent back, or a level was picked, which starts */
export const choose = (levels: Levels, select: Select, target: Target): boolean => {
  select.refused = false;
  if (target === 'back') return true;
  if (target === 'before' || target === 'after') {
    select.page += target === 'after' ? 1 : -1;
    select.marked = select.page * PAGE + 1;
    return false;
  }
  select.marked = target;
  if (target > levels.reached()) {
    select.refused = true;
    return false;
  }
  levels.start(target);
  return true;
};
const STEPS: Record<string, number> = { ArrowLeft: -1, a: -1, ArrowRight: 1, d: 1, ArrowUp: -ACROSS, w: -ACROSS, ArrowDown: ACROSS, s: ACROSS };
/** The same by keyboard, or by the buttons on a phone */
export const chooseByKey = (levels: Levels, select: Select, key: string): boolean => {
  if (key === ' ' || key === 'Enter') return choose(levels, select, select.marked);
  const to = select.marked + (STEPS[key] ?? 0);
  if (to < 1 || to > end(levels)) return false;
  Object.assign(select, { marked: to, page: Math.floor((to - 1) / PAGE), refused: false });
  return false;
};

/** A level still ahead, in greys: its ground pale, and what stands on it lighter or darker */
const GREYS: Partial<Record<Ink, Ink>> = { black: 'silver', blue: 'slate', purple: 'slate', orange: 'slate', teal: 'slate', brown: 'slate', green: 'slate', red: 'slate', silver: 'white', yellow: 'white', white: 'white', lime: 'white', sky: 'white' };
const grey = (ink: Ink): Ink => GREYS[ink] ?? 'mist';
export const greyed = (pen: Pen): Pen => {
  const rect: Pen['rect'] = (x, y, w, h, ink) => pen.rect(x, y, w, h, grey(ink));
  // Without the bright edge a box has in colour
  return { ...pen, rect, box: (x, y, w, h, face) => {
    rect(x, y, w, h, 'black');
    rect(x, y, w - 1, h - 1, face);
  } };
};

/** A score in the width of a tile */
export const short = (points: number) => (points < 100000 ? `${points}` : points < 1e6 ? `${Math.floor(points / 1000)}k` : `${Math.floor(points / 1e6)}M`);

/** Without it nobody could tell when a level would end (Alex) */
export const goalLine = (levels: Levels, level: number) => `To pass level ${level}: ${levels.goal(level)}`;

/** One level, with a small picture of it. `done`: passed, which has a tick */
export const drawTile = (pen: Pen, { x, y, w, h }: { x: number; y: number; w: number; h: number }, { label, open, marked, pressed, done, note, picture, draw }: {
  label: string; open: boolean; marked: boolean; pressed: boolean; done: boolean; note: string; picture: { w: number; h: number }; draw: (pen: Pen) => void;
}) => {
  pen.box(x, y, w, h, open ? 'white' : 'mist', pressed || !open);
  if (marked) {
    pen.frame(x, y, w, h, 'purple');
    pen.frame(x + 1, y + 1, w - 2, h - 2, 'purple');
  }
  const under = y + h - 21, beside = !open || done, left = Math.round(x + (w - (beside ? 10 : 0) - textWidth(label, open)) / 2);
  pen.within(Math.floor(x + (w - picture.w) / 2), Math.floor(y + 3 + (h - 24 - picture.h) / 2), picture.w, picture.h, small => draw(open ? small : greyed(small)));
  if (beside) pen.sprite(open ? TICK : LOCK, left, under, { x: open ? 'green' : 'slate' });
  pen.text(label, left + (beside ? 10 : 0), under, open ? 'black' : 'slate', open);
  pen.middle(note, x + w / 2, y + h - 10, 'purple');
};

export const drawSelect = (pen: Pen, levels: Levels, select: Select, width: number, height: number, pressed?: Target) => {
  pen.rect(0, 0, width, height, 'mist');
  const more = levels.pays?.(select.marked) ?? 1;
  pen.middle(select.refused ? 'Not reached yet' : more > 1 ? `Level ${select.marked}: points ×${more}` : 'Pick a level', width / 2, 5, select.refused ? 'red' : 'black', true);
  pen.middle(goalLine(levels, select.marked), width / 2, 16, 'slate');
  for (const { target, x, y, w, h } of boxes(levels, select, width, height)) {
    if (target === 'back') {
      pen.button('Back', x, y, w, h, pressed === target);
      const said = levels.tally ? (Array.from({ length: levels.reached() }, (_, i) => levels.bestOn(i + 1)).some(Boolean) ? levels.tally : '') : levels.best() ? `Best game ${short(levels.best())}` : '';
      pen.text(said, x + w + 5, y + 5, 'purple');
    } else if (typeof target === 'string') {
      pen.box(x, y, w, h, 'mist', pressed === target);
      pen.sprite(target === 'after' ? ON : BACK, x + 13, y + 5, { x: 'black' });
    } else {
      const open = target <= levels.reached(), best = open ? levels.bestOn(target) : 0;
      drawTile(pen, { x, y, w, h }, { label: `${target}`, open, marked: target === select.marked, pressed: pressed === target, done: !levels.tally && target < levels.reached(), note: best ? short(best) : '', picture: levels.picture, draw: small => levels.picture.draw(small, target) });
    }
  }
};

/** A level select, open over its game: this one, or golf's worlds (worlds.ts) */
export interface Picker {
  targetAt: (x: number, y: number) => string | number | undefined;
  /** Presses it. True if the select is to close */
  choose: (target: string | number) => boolean;
  key: (key: string) => boolean;
  draw: (pen: Pen, pressed?: string | number) => void;
  /** A finger that moved so far down, for one that scrolls */
  drag?: (by: number) => void;
  step?: (dt: number) => Stepped;
  /** What was just pressed is locked */
  refused: () => boolean;
}
export const gridPicker = (levels: Levels, width: number, height: number): Picker => {
  const select = openSelect(levels);
  return {
    targetAt: (x, y) => targetAt(levels, select, width, height, x, y),
    choose: target => choose(levels, select, target as Target),
    key: key => chooseByKey(levels, select, key),
    refused: () => !!select.refused,
    draw: (pen, pressed) => drawSelect(pen, levels, select, width, height, pressed as Target)
  };
};
