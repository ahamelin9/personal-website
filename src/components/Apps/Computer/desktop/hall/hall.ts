// Where Pool and Cups are chosen and paid for: the places to play on one page,
// and what the money buys on the others. As in Frogger's Market a press only
// marks a thing, and buying is a press of its own, so that no slip of a thumb
// spends anything. Pure but for the pen.
import { textWidth } from '../font';
import { greyed, LOCK, TICK, type Picker } from '../levels';
import type { Pen } from '../pen';
import type { Disk } from '../program';
import { buy, dollars, isTheirs, moneyOf, type Ware } from './purse';

type Box = { x: number; y: number; w: number; h: number };
export interface Place { name: string; bet: number; who: string; draw: (pen: Pen, box: Box) => void }
export interface Shelf { name: string; wares: readonly Ware[]; across: number; /** The one in use, and another */ using: () => string; use: (id: string) => void; draw: (pen: Pen, ware: Ware, box: Box) => void }
interface Hall {
  wide: number;
  high: number;
  purse: Disk['purse'];
  /** What the places are called together */
  title: string;
  places: readonly Place[];
  /** The one it is at, from 1, and how many are open */
  at: () => number;
  open: () => number;
  /** What ends up opening the next */
  shelves: readonly Shelf[];
  /** Off to a place */
  go: (level: number) => void;
  /** Begins at what is sold, not at the places */
  shop?: boolean;
  bought: () => void;
}
const GAP = 2, TAB = { y: 28, h: 16 }, GRID = 46, FOOT = 21, ACROSS = 3;

export const createHall = ({ wide, high, purse, title, places, at, open, shelves, go, shop, bought }: Hall): Picker => {
  let tab = shop ? 1 : 0, refused = '';
  const marked = [at() - 1, ...shelves.map(s => Math.max(0, s.wares.findIndex(w => w.id === s.using())))], foot = high - FOOT + 2;
  const names = [title, ...shelves.map(s => s.name)], shelf = () => shelves[tab - 1] as Shelf | undefined, ware = () => shelf()!.wares[marked[tab]];
  const many = () => shelf()?.wares.length ?? places.length, across = () => shelf()?.across ?? ACROSS;
  const boxes = () => {
    const n = across(), w = Math.floor((wide - GAP * (n + 1)) / n), rows = Math.ceil(many() / n), h = Math.floor((high - GRID - FOOT - GAP * (rows - 1)) / rows), part = (wide - GAP * (names.length + 1)) / names.length;
    return [
      ...Array.from({ length: many() }, (_, i) => ({ target: i as number | string, x: GAP + (i % n) * (w + GAP), y: GRID + Math.floor(i / n) * (h + GAP), w, h })),
      ...names.map((_, i) => ({ target: `tab${i}`, x: Math.round(GAP + i * (part + GAP)), y: TAB.y, w: Math.floor(part), h: TAB.h })),
      { target: 'back', x: 3, y: foot, w: 48, h: FOOT - 4 }, { target: 'do', x: wide - 135, y: foot, w: 132, h: FOOT - 4 }
    ];
  };
  const isOpen = (i: number) => i < open(), canPay = (i: number) => places[i].bet <= moneyOf(purse);
  const act = () => {
    const on = shelf(), i = marked[tab];
    if (!on) {
      if (!isOpen(i)) refused = `Beat the ${places[i - 1].who} first`;
      else if (!canPay(i)) refused = `${dollars(places[i].bet - moneyOf(purse))} more for that bet`;
      else {
        go(i + 1);
        return true;
      }
      return false;
    }
    const one = ware();
    if (isTheirs(purse, one)) {
      on.use(one.id);
      return false;
    }
    if (buy(purse, one)) {
      on.use(one.id);
      bought();
    } else refused = `${dollars(one.price - moneyOf(purse))} more to go`;
    return false;
  };
  return {
    targetAt: (x, y) => boxes().find(b => x >= b.x && y >= b.y && x < b.x + b.w && y < b.y + b.h)?.target,
    choose: target => {
      refused = '';
      if (target === 'back') return true;
      if (target === 'do') return act();
      if (typeof target === 'string') tab = Number(target.slice(3));
      else marked[tab] = target;
      return false;
    },
    refused: () => !!refused,
    key: key => {
      refused = '';
      if (key === ' ' || key === 'Enter') return act();
      const n = across(), plain = key.length === 1 ? key.toLowerCase() : key;
      const by = { ArrowLeft: -1, a: -1, ArrowRight: 1, d: 1, ArrowUp: -n, w: -n, ArrowDown: n, s: n }[plain] ?? 0, next = marked[tab] + by;
      if (next >= 0 && next < many()) marked[tab] = next;
      // Off the end of one page is the next
      else if (by) tab = (tab + Math.sign(by) + names.length) % names.length;
      return false;
    },
    draw: (pen, pressed) => {
      const mine = moneyOf(purse), on = shelf(), i = marked[tab], money = dollars(mine), one = on && ware(), theirs = one && isTheirs(purse, one), using = one && on.using() === one.id;
      const place = places[i] as Place | undefined, short = one ? !theirs && one.price > mine : !isOpen(i) || !canPay(i);
      pen.rect(0, 0, wide, high, 'mist');
      pen.text(refused || (one ? one.name : place!.name), 5, 5, refused ? 'red' : 'black', true);
      pen.text(one ? one.says : !isOpen(i) ? `Beat the ${places[i - 1].who} to get in` : `Play the ${place!.who}${place!.bet ? `, who bets ${dollars(place!.bet * 2)}` : ': free, and it pays a little'}`, 5, 16, 'slate');
      pen.text(money, wide - 6 - textWidth(money, true), 5, 'green', true);
      for (const { target, x, y, w, h } of boxes()) {
        const middle = Math.floor(x + w / 2);
        if (target === 'back') pen.button('Back', x, y, w, h, pressed === target);
        else if (target === 'do') {
          pen.box(x, y, w, h, short ? 'silver' : 'yellow', pressed === target);
          pen.middle(one ? (using ? 'In use' : theirs ? 'Use it' : `Buy for ${dollars(one.price)}`) : !isOpen(i) ? 'Not open yet' : place!.bet ? `Bet ${dollars(place!.bet)}` : 'Play for free', middle, y + 5, short ? 'slate' : 'black', true);
        } else if (typeof target === 'string') {
          const t = Number(target.slice(3)), up = t === tab;
          pen.box(x, y, w, h, up ? 'purple' : 'silver', up || pressed === target);
          pen.middle(names[t], middle, y + 5, up ? 'white' : 'black', up);
        } else if (on) {
          const it = on.wares[target], had = isTheirs(purse, it);
          pen.box(x, y, w, h, pressed === target ? 'silver' : on.using() === it.id ? 'lime' : 'white', pressed === target);
          pen.within(x + 2, y + 2, w - 4, h - 4, pen => on.draw(pen, it, { x: 0, y: 0, w: w - 4, h: h - 15 }));
          if (had) pen.sprite(TICK, middle - 3, y + h - 11, { x: 'green' });
          else pen.middle(dollars(it.price), middle, y + h - 11, it.price > mine ? 'slate' : 'black');
          if (marked[tab] === target) for (const d of [0, 1]) pen.frame(x + d, y + d, w - d * 2, h - d * 2, 'purple');
        } else {
          const it = places[target], in_ = isOpen(target), tall = h - 27;
          pen.box(x, y, w, h, in_ ? 'white' : 'mist', !in_ || pressed === target);
          pen.within(x + 3, y + 3, w - 6, tall, inner => it.draw(in_ ? inner : greyed(inner), { x: 0, y: 0, w: w - 6, h: tall }));
          pen.middle(it.name, middle, y + h - 22, in_ ? 'black' : 'slate', true);
          pen.middle(it.bet ? `Bet ${dollars(it.bet)}` : 'Free', middle, y + h - 11, in_ && canPay(target) ? 'black' : 'slate');
          if (!in_) {
            pen.rect(x + w - 15, y + 4, 11, 11, 'mist');
            pen.sprite(LOCK, x + w - 13, y + 6, { x: 'slate' });
          }
          if (marked[tab] === target) for (const d of [0, 1]) pen.frame(x + d, y + d, w - d * 2, h - d * 2, 'purple');
        }
      }
    }
  };
};
