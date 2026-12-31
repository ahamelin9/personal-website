// Cooking Alex's shop: recipes, better tools, other kitchens, paint for the walls
// and the counter, and extras for the rush (Alex, 2026-12-31). A tap only marks a thing; buying it is a
// press of its own, as in Frogger's Market. Recipes are sold in the cookbook too. Pure but for the pen.
import { TICK } from '../levels';
import type { Pen } from '../pen';
import { faded, scaled } from './art';
import { DISH_CELL, drawDishCell } from './book';
import { drawExtra } from './extras';
import { drawCook, drawCounter, drawTool, drawWall, WALL } from './kitchen';
import { PERKS } from './perks';
import type { Cell, View } from './scroll';
import { steam } from './setting';
import { canCook, DISHES, EXTRAS, FINEST, hasExtra, hasPaint, hasStyle, levelOf, moneyOf, nextOf, PAINT_PRICE, PAINTS, paintOf, STYLES, styleOf, TOOLS, type DishId, type Kept } from './menu';

export const TABS = [{ name: 'Recipes', x: 2, w: 45 }, { name: 'Tools', x: 47, w: 33 }, { name: 'Kitchens', x: 80, w: 50 }, { name: 'Paint', x: 130, w: 33 }, { name: 'Extras', x: 163, w: 39 }] as const;
type Tab = (typeof TABS)[number]['name'];
export interface Shelf { tab: number; at: number; of: 'wall' | 'counter' }
export interface Offer { says: string; /** To buy, by its id */ id?: string; price?: number; use?: () => void; on?: boolean; /** A recipe that is theirs, to turn to in the book */ page?: DishId; /** What the button says, if there is nothing to press it for */ done?: string }

/** The cheapest first */
const RECIPES = DISHES.filter(d => d.price).sort((a, b) => a.price - b.price);
const SWATCH = { x: 140, y: 24, w: 23, h: 22 };
const grid = (count: number, across: number, w: number, h: number) => Array.from({ length: count }, (_, i) => ({ x: 2 + (i % across) * w, y: Math.floor(i / across) * h, w, h }));
const CELLS: Record<Tab, Omit<Cell, 'id'>[]> = {
  Recipes: grid(RECIPES.length, 5, DISH_CELL.w, DISH_CELL.h),
  Tools: grid(TOOLS.length, 3, 79, 60),
  Kitchens: grid(STYLES.length, 3, 78, 60).map(c => ({ ...c, x: c.x - 1 })),
  Paint: PAINTS.map((_, i) => ({ x: SWATCH.x + (i % 4) * (SWATCH.w + 1), y: SWATCH.y + Math.floor(i / 4) * (SWATCH.h + 1), w: SWATCH.w, h: SWATCH.h })),
  Extras: grid(EXTRAS.length, 3, 79, 60)
};
export const cellsOf = ({ tab }: Shelf): Cell[] => CELLS[TABS[tab].name].map((c, i) => ({ ...c, id: `cell-${i}` }));
export const viewOf = (shelf: Shelf): View => ({ y: 34, h: 120, bar: 236, all: Math.max(...cellsOf(shelf).map(c => c.y + c.h)) });
/** The first that isn't theirs, to begin at */
export const firstOf = (kept: Kept, shelf: Shelf) => (TABS[shelf.tab].name === 'Recipes' ? Math.max(0, RECIPES.findIndex(d => !canCook(kept, d.id))) : 0);

/** What the marked one is, and what can be done about it */
export const offerOf = (kept: Kept, { tab, at, of }: Shelf): Offer => {
  switch (TABS[tab].name) {
    case 'Recipes': {
      const { id, name, price, pays } = RECIPES[at];
      return canCook(kept, id) ? { says: `${name}: it is in your cookbook`, page: id, done: 'Open its page' } : { says: `${name}: earns $${pays} a plate`, id: `dish-${id}`, price };
    }
    case 'Tools': {
      const { id, says, best, boasts } = TOOLS[at], next = nextOf(kept, id);
      return next ? { says: levelOf(kept, id) === FINEST - 1 ? `The ${best}: ${boasts[0].toLowerCase()}${boasts.slice(1)}` : says, id: next.id, price: next.price } : { says: boasts, on: true, done: 'The finest' };
    }
    case 'Kitchens': {
      const { id, price } = STYLES[at], { says } = PERKS[id], on = styleOf(kept) === id;
      return hasStyle(kept, id) ? { says, on, done: 'In use', use: () => { kept.look.style = id; } } : { says, id: `style-${id}`, price };
    }
    case 'Extras': {
      const { id, says, price } = EXTRAS[at];
      return hasExtra(kept, id) ? { says, on: true, done: 'On show' } : { says, id: `extra-${id}`, price };
    }
    case 'Paint': {
      const ink = PAINTS[at], says = `${ink[0].toUpperCase()}${ink.slice(1)}, for the ${of === 'wall' ? 'walls' : 'counter'}`;
      return hasPaint(kept, ink) ? { says, on: paintOf(kept, of) === ink, done: 'In use', use: () => { kept.look[of] = ink; } } : { says, id: `paint-${ink}`, price: PAINT_PRICE };
    }
  }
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

/** Within its view, scrolled so far `down` */
export const drawShelf = (pen: Pen, kept: Kept, shelf: Shelf, down = 0) => {
  const money = moneyOf(kept), { at, of } = shelf, tab = TABS[shelf.tab].name, view = viewOf(shelf);
  // How it would look, before it is paid for
  if (tab === 'Paint') {
    pen.box(3, 1, 132, 84, 'white', true);
    pen.within(5, 3, 128, 80, inside => drawKitchen(scaled(inside, 0, 0, 128 / 240), kept, { [of]: PAINTS[at] }));
  }
  // Grey until it is theirs, but for the marked one
  cellsOf(shelf).forEach(({ x, y: from, w: wide, h: high }, i) => {
    const y = from - down, on = i === at;
    if (y > view.h || y + high < 0) return;
    if (tab === 'Recipes') {
      drawDishCell(pen, kept, RECIPES[i].id, x, y, on);
      return;
    }
    if (tab === 'Paint') {
      const ink = PAINTS[i], owned = hasPaint(kept, ink);
      pen.box(x, y, wide, high, 'mist', on);
      pen.rect(x + 3, y + 3, wide - 6, high - 6, 'black');
      pen.rect(x + 4, y + 4, wide - 8, high - 8, ink);
      if (paintOf(kept, of) === ink) pen.sprite(TICK, x + 9, y + 8, { x: ink === 'green' || ink === 'teal' ? 'white' : 'black' });
      // Not theirs yet: a corner turned over it
      else if (!owned) for (let j = 0; j < 9; j++) pen.rect(x + wide - 4 - (9 - j), y + 4 + j, 9 - j, 1, 'mist');
    } else {
      const w = wide - 1, h = high - 1, middle = x + w / 2, { on: using, price } = offerOf(kept, { ...shelf, at: i });
      pen.box(x, y, w, h, using ? 'lime' : 'white', on);
      if (tab === 'Tools') {
        const { id, name, best } = TOOLS[i], level = levelOf(kept, id);
        // As it is, and as it would be
        if (level < FINEST) {
          drawTool(pen, id, level, x + 5, y + 7);
          pen.sprite(['x..', 'xx.', 'xxx', 'xx.', 'x..'], x + 38, y + 17, { x: 'slate' });
          drawTool(pen, id, level + 1, x + 44, y + 7);
        } else drawTool(pen, id, level, x + 24, y + 7);
        pen.middle(level < FINEST - 1 ? name : best, middle, y + 35, 'black', true);
      } else if (tab === 'Extras') {
        const { id, name } = EXTRAS[i];
        drawExtra(price && !on ? faded(pen) : pen, id, x + 24, y + 8);
        pen.middle(name, middle, y + 36, 'black', true);
      } else {
        const { id, name } = STYLES[i], owned = hasStyle(kept, id);
        pen.within(x + 3, y + 3, 70, 34, inside => {
          const small = scaled(owned || on ? inside : faded(inside), 0, 0, 0.3);
          drawWall(small, id, paintOf(kept, 'wall'), 1);
          drawCounter(small, id, paintOf(kept, 'counter'), WALL.h, 14);
        });
        pen.middle(name, middle, y + 39, 'black', true);
      }
      if (price) pen.middle(`$${price}`, middle, y + 48, price > money ? 'slate' : 'green', price <= money);
      else pen.sprite(TICK, Math.round(middle) - 3, y + 49, { x: 'green' });
      if (on) for (const d of [0, 1]) pen.frame(x + d, y + d, w - d * 2, h - d * 2, 'purple');
      return;
    }
    if (on) for (const d of [0, 1]) pen.frame(x + d, y + d, wide - d * 2, high - d * 2, 'purple');
  });
};
