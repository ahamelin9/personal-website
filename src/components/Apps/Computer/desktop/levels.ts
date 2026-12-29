// Picking the level a game starts at: any that has been reached before. The
// ones ahead can be looked at too, with a padlock on them (Alex, 2026-12-29).
// It shows on a game's first screen, as ◀ Level 3 ▶. Pure but for the pen.
import type { Pen } from './pen';
import type { Disk, LevelGame } from './program';

/** How big it is, in dots. A press may miss it by a little */
export const PICKER = { w: 84, h: 15 };
const ARROW = 17, SLACK = 3;
/** How many levels show, if no more than that have been reached. A game itself goes on for ever */
const SHOWN = 10;
const BACK = ['...x', '..xx', '.xxx', 'xxxx', '.xxx', '..xx', '...x'];
const ON = BACK.map(row => [...row].reverse().join(''));
const LOCK = ['..xxx..', '.x...x.', '.x...x.', 'xxxxxxx', 'xxx.xxx', 'xxx.xxx', 'xxxxxxx'];

/** `middle` and `top`: where the game draws it */
export const createLevels = (disk: Disk, game: LevelGame, middle: number, top: number) => {
  const kept = disk.levels[game];
  let shown = kept.at;
  const last = () => Math.max(SHOWN, kept.reached + 1);
  const show = (level: number) => {
    shown = Math.min(last(), Math.max(1, level));
    if (shown <= kept.reached) kept.at = shown;
  };
  return {
    /** The one to start at: the last one picked or played. Never a locked one */
    at: () => kept.at,
    /** The one showing hasn't been reached, so the game must not begin */
    locked: () => shown > kept.reached,
    /** A level has begun, so it can be started from after this */
    reach: (level: number) => {
      kept.reached = Math.max(kept.reached, level);
      show(level);
    },
    /** True if the press was on it */
    press: (x: number, y: number) => {
      if (Math.abs(x - middle) > PICKER.w / 2 + SLACK || y < top - SLACK || y > top + PICKER.h + SLACK) return false;
      show(shown + (x < middle ? -1 : 1));
      return true;
    },
    /** A number key shows that level. True if it was one */
    key: (key: string) => {
      if (!/^[1-9]$/.test(key)) return false;
      show(Number(key));
      return true;
    },
    draw: (pen: Pen) => {
      const left = middle - PICKER.w / 2, locked = shown > kept.reached;
      pen.box(left, top, PICKER.w, PICKER.h, 'white', true);
      pen.middle(`Level ${shown}`, middle - (locked ? 5 : 0), top + 4, locked ? 'slate' : 'black');
      if (locked) pen.sprite(LOCK, middle + 15, top + 4, { x: 'slate' });
      for (const [x, rows, end] of [[left, BACK, shown === 1], [left + PICKER.w - ARROW, ON, shown === last()]] as const) {
        pen.box(x, top, ARROW, PICKER.h, 'mist');
        pen.sprite(rows, x + 6, top + 4, { x: end ? 'silver' : 'black' });
      }
    }
  };
};
/** Said instead of how to start, while a locked level shows */
export const LOCKED = 'Not reached yet';
