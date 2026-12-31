// Games: every game at once, over everything else, like a Mac's Launchpad (Alex).
// It scrolls once there are more than fit, by a finger, the wheel, its bar or
// the keys. Only its Back button leaves it: a press beside the games did too, and
// that is where a finger goes to scroll (Alex, 2026-12-31). What a game looks like is desktop.ts's.
import type { Pen } from './pen';

/** `y`: where the games begin, under the title; `h`: a row of them, so that part of the next shows when there is one */
const GRID = { across: 5, x: 5, y: 41, w: 62, h: 59 };
const BACK = { x: 6, y: 18, w: 50, h: 19 }, BAR = { x: 314, w: 4, grip: 306 };
const WIDE = 320, HIGH = 240, VIEW = HIGH - GRID.y;

export type Target = number | 'back' | 'bar';

export const createLauncher = (count: number) => {
  /** The game marked by the keys, and how far down it is scrolled */
  let marked: number | undefined, down = 0;
  const all = Math.ceil(count / GRID.across) * GRID.h + 4, most = Math.max(0, all - VIEW), thumb = Math.round((VIEW * VIEW) / all);
  const scrollTo = (y: number) => { down = Math.max(0, Math.min(most, y)); };
  return {
    targetAt: (x: number, y: number): Target | undefined => {
      // The whole corner, for a thumb
      if (y < GRID.y) return x < BACK.x + BACK.w + 10 ? 'back' : undefined;
      if (most && x >= BAR.grip) return 'bar';
      const i = Math.floor((x - GRID.x) / GRID.w), at = Math.floor((y - GRID.y + down) / GRID.h) * GRID.across + i;
      return i < 0 || i >= GRID.across || at >= count ? undefined : at;
    },
    scroll: (by: number) => scrollTo(down + by),
    /** The bar held at y */
    slide: (y: number) => scrollTo(((y - GRID.y - thumb / 2) / (VIEW - thumb)) * most),
    marked: () => marked,
    /** True if it moved the mark */
    key: (key: string) => {
      const step = ({ ArrowLeft: -1, ArrowRight: 1, ArrowUp: -GRID.across, ArrowDown: GRID.across } as Record<string, number>)[key];
      const to = marked === undefined ? 0 : marked + (step ?? 0);
      if (!step || to < 0 || to >= count) return false;
      marked = to;
      // No further than it has to
      const top = Math.floor(to / GRID.across) * GRID.h;
      scrollTo(Math.max(top + GRID.h - VIEW, Math.min(down, top)));
      return true;
    },
    draw: (pen: Pen, pressed: Target | undefined, tile: (pen: Pen, i: number, middle: number, y: number, pressed: boolean) => void) => {
      pen.middle('Games', WIDE / 2, 23, 'white', true);
      pen.button('Back', BACK.x, BACK.y, BACK.w, BACK.h, pressed === 'back');
      pen.within(0, GRID.y, WIDE, VIEW, pen => {
        for (let i = 0; i < count; i++) {
          const middle = GRID.x + (i % GRID.across) * GRID.w + GRID.w / 2, y = Math.floor(i / GRID.across) * GRID.h + 3 - Math.round(down);
          if (y > VIEW || y + GRID.h < 0) continue;
          if (marked === i) pen.frame(middle - 19, y - 2, 38, 36, 'yellow');
          tile(pen, i, middle, y, pressed === i);
        }
        if (!most) return;
        pen.rect(BAR.x, 2, BAR.w, VIEW - 4, 'slate');
        pen.rect(BAR.x, 2 + Math.round((down / most) * (VIEW - 4 - thumb)), BAR.w, thumb, pressed === 'bar' ? 'yellow' : 'mist');
      });
    }
  };
};
