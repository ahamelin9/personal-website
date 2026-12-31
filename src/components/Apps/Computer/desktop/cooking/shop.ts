// Cooking Alex's shop: better tools, other kitchens, and paint for the walls
// and the counter (Alex, 2026-12-31). A tap only marks a thing; buying it is a
// press of its own, as in Frogger's Market. Pure but for the pen.
import { TICK } from '../levels';
import type { Pen } from '../pen';
import { faded, scaled } from './art';
import { drawCook, drawCounter, drawTool, drawWall, WALL } from './kitchen';
import { steam } from './setting';
import { FINEST, hasPaint, hasStyle, levelOf, moneyOf, nextOf, PAINT_PRICE, PAINTS, paintOf, STYLES, styleOf, TOOLS, type Kept } from './menu';

export const TABS = ['Tools', 'Kitchens', 'Paint'] as const;
export interface Shelf { tab: number; at: number; of: 'wall' | 'counter' }
export interface Offer { says: string; name: string; /** To buy, by its id */ id?: string; price?: number; use?: () => void; on?: boolean }
interface Cell { x: number; y: number; w: number; h: number }

const TOP = 34, SWATCH = { x: 140, y: 58, w: 23, h: 22 };
export const cellsOf = ({ tab }: Shelf): Cell[] => (tab === 2
  ? PAINTS.map((_, i) => ({ x: SWATCH.x + (i % 4) * (SWATCH.w + 1), y: SWATCH.y + Math.floor(i / 4) * (SWATCH.h + 1), w: SWATCH.w, h: SWATCH.h }))
  : (tab ? STYLES : TOOLS).map((_, i) => ({ x: 2 + (i % 3) * 79, y: TOP + Math.floor(i / 3) * 60, w: 78, h: 59 })));

/** What the marked one is, and what can be done about it */
export const offerOf = (kept: Kept, { tab, at, of }: Shelf): Offer => {
  if (tab === 0) {
    const tool = TOOLS[at], next = nextOf(kept, tool.id);
    return { name: tool.name, says: next ? tool.says : 'As good as they come', id: next?.id, price: next?.price, on: !next };
  }
  if (tab === 1) {
    const { id, name, says, price } = STYLES[at], on = styleOf(kept) === id;
    return hasStyle(kept, id) ? { name, says, on, use: () => { kept.look.style = id; } } : { name, says, id: `style-${id}`, price };
  }
  const ink = PAINTS[at], name = ink[0].toUpperCase() + ink.slice(1), says = `${name}, for the ${of === 'wall' ? 'walls' : 'counter'}`;
  return hasPaint(kept, ink) ? { name, says, on: paintOf(kept, of) === ink, use: () => { kept.look[of] = ink; } } : { name, says, id: `paint-${ink}`, price: PAINT_PRICE };
};

/** A kitchen as it would look, 240 by 136, for a pen that makes it smaller */
export const drawKitchen = (pen: Pen, kept: Kept, look: { style?: typeof STYLES[number]['id']; wall?: typeof PAINTS[number]; counter?: typeof PAINTS[number] } = {}, time = 0) => {
  const style = look.style ?? styleOf(kept);
  drawWall(pen, style, look.wall ?? paintOf(kept, 'wall'), time);
  drawCook(pen, 110, WALL.h - 27 + (Math.floor(time * 2) % 4 === 3 ? 1 : 0));
  TOOLS.forEach(({ id }, i) => drawTool(pen, id, levelOf(kept, id), [8, 40, 74, 136, 170, 204][i], WALL.h - 23));
  steam(pen, 89, WALL.h - 20, time, 14, 2, 20);
  drawCounter(pen, style, look.counter ?? paintOf(kept, 'counter'), WALL.h, 36);
};

export const drawShelf = (pen: Pen, kept: Kept, shelf: Shelf) => {
  const money = moneyOf(kept), { tab, at, of } = shelf;
  cellsOf(shelf).forEach(({ x, y, w, h }, i) => {
    const middle = x + w / 2, on = i === at;
    if (tab === 2) {
      const ink = PAINTS[i], owned = hasPaint(kept, ink);
      pen.box(x, y, w, h, 'mist', on);
      pen.rect(x + 3, y + 3, w - 6, h - 6, 'black');
      pen.rect(x + 4, y + 4, w - 8, h - 8, ink);
      if (paintOf(kept, of) === ink) pen.sprite(TICK, x + 9, y + 8, { x: ink === 'green' || ink === 'teal' ? 'white' : 'black' });
      // Not theirs yet: a corner turned over it
      else if (!owned) for (let j = 0; j < 9; j++) pen.rect(x + w - 4 - (9 - j), y + 4 + j, 9 - j, 1, 'mist');
    } else {
      const { on: using } = offerOf(kept, { ...shelf, at: i });
      pen.box(x, y, w, h, using ? 'lime' : 'white', on);
      if (tab === 0) {
        const { id, name } = TOOLS[i], level = levelOf(kept, id);
        // As it is, and as it would be
        if (level < FINEST) {
          drawTool(pen, id, level, x + 5, y + 7);
          pen.sprite(['x..', 'xx.', 'xxx', 'xx.', 'x..'], x + 38, y + 17, { x: 'slate' });
          drawTool(pen, id, level + 1, x + 44, y + 7);
        } else drawTool(pen, id, level, x + 24, y + 7);
        pen.middle(name, middle, y + 35, 'black', true);
      } else {
        const { id, name } = STYLES[i], owned = hasStyle(kept, id);
        pen.within(x + 3, y + 3, 72, 34, inside => {
          const small = scaled(owned ? inside : faded(inside), 0, 0, 0.3);
          drawWall(small, id, paintOf(kept, 'wall'), 1);
          drawCounter(small, id, paintOf(kept, 'counter'), WALL.h, 14);
        });
        pen.middle(name, middle, y + 39, 'black', true);
      }
      const { price } = offerOf(kept, { ...shelf, at: i });
      if (price) pen.middle(`$${price}`, middle, y + 48, price > money ? 'slate' : 'green', price <= money);
      else pen.sprite(TICK, Math.round(middle) - 3, y + 49, { x: 'green' });
    }
    if (on) for (const d of [0, 1]) pen.frame(x + d, y + d, w - d * 2, h - d * 2, 'purple');
  });
  if (tab !== 2) return;
  // How it would look, before it is paid for
  pen.box(3, TOP + 1, 132, 84, 'white', true);
  pen.within(5, TOP + 3, 128, 80, inside => drawKitchen(scaled(inside, 0, 0, 128 / 240), kept, { [of]: PAINTS[at] }));
};
