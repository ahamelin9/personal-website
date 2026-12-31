// A list in Cooking Alex that is longer than its page: the cookbook's contents,
// and the shop's recipes and kitchens. By a finger, the wheel, its bar or the keys. Pure but for the pen.
import type { Pen } from '../pen';

/** Where a list is: from `y`, `h` high, with a bar at `bar`. `all`: how high it would be */
export interface View { y: number; h: number; all: number; bar: number }
export interface Cell { id: string; /** From the top of the list */ y: number; x: number; w: number; h: number }
export const BAR_WIDE = 3;

export const createScroll = () => {
  let down = 0;
  const to = ({ h, all }: View, y: number) => { down = Math.max(0, Math.min(Math.max(0, all - h), y)); };
  const thumb = ({ h, all }: View) => Math.round((h * h) / all);
  return {
    down: () => Math.round(down),
    to,
    /** The bar held at y */
    slide: (view: View, y: number) => to(view, ((y - view.y - thumb(view) / 2) / (view.h - thumb(view))) * (view.all - view.h)),
    /** No further than it has to go for this to be seen, whole */
    show: (view: View, { y, h }: Cell) => to(view, Math.max(y + h - view.h, Math.min(down, y))),
    /** Where it can be pressed, if any of it is there to press */
    seen: (view: View, { y, h }: Cell) => {
      const top = Math.max(0, y - Math.round(down)), foot = Math.min(view.h, y - Math.round(down) + h);
      return foot - top < 6 ? undefined : { y: view.y + top, h: foot - top };
    },
    draw: (pen: Pen, view: View, held: boolean) => {
      if (view.all <= view.h) return;
      const long = thumb(view);
      pen.rect(view.bar, view.y, BAR_WIDE, view.h, 'silver');
      pen.rect(view.bar, view.y + Math.round((down / (view.all - view.h)) * (view.h - long)), BAR_WIDE, long, held ? 'purple' : 'slate');
    }
  };
};
