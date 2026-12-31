// Tunnel Hopper's shop: who hops, and what they wear, for the coins found on
// the way. As in Frogger's Market a press only marks a thing, and buying is a
// press of its own, so that no slip of a thumb spends anything.
import { TICK, type Picker } from '../levels';
import { coinsWide, drawCoins } from '../market';
import type { Disk } from '../program';
import { buy, coinsOf, drawPortrait, figureOf, isTheirs, OUTFITS, PEOPLE, type Ware } from './people';

const TABS = [{ name: 'Characters', of: PEOPLE, across: 4 }, { name: 'Outfits', of: OUTFITS, across: 5 }] as const;
const GAP = 2, TAB = { y: 28, h: 16 }, GRID = 46, FOOT = 21;
interface Shop { wide: number; high: number; kept: Disk['tunnel']; /** Something new is theirs, or put on */ bought: () => void; worn: () => void; /** Off they go */ off: () => void }

export const createShop = ({ wide, high, kept, bought, worn, off }: Shop): Picker => {
  let tab = 0, refused = false;
  const marked = [Math.max(0, PEOPLE.findIndex(p => p.id === kept.who)), Math.max(0, OUTFITS.findIndex(o => o.id === kept.wears))];
  const foot = high - FOOT + 2, ware = (): Ware => TABS[tab].of[marked[tab]], isOn = (one: Ware) => one.id === (tab ? kept.wears : kept.who);
  const boxes = () => {
    const { of, across } = TABS[tab], w = Math.floor((wide - GAP * (across + 1)) / across), rows = Math.ceil(of.length / across), h = Math.floor((high - GRID - FOOT - GAP * (rows - 1)) / rows), half = (wide - GAP * 3) / 2;
    return [
      ...of.map((_, i) => ({ target: i as number | string, x: GAP + (i % across) * (w + GAP), y: GRID + Math.floor(i / across) * (h + GAP), w, h })),
      ...TABS.map((_, i) => ({ target: `tab${i}`, x: GAP + i * (half + GAP), y: TAB.y, w: half, h: TAB.h })),
      { target: 'back', x: 3, y: foot, w: 48, h: FOOT - 4 }, { target: 'do', x: wide - 135, y: foot, w: 132, h: FOOT - 4 }
    ];
  };
  const wear = (one: Ware) => {
    if (tab) kept.wears = isOn(one) ? '' : one.id;
    else kept.who = one.id;
  };
  const act = () => {
    const one = ware();
    if (isTheirs(kept, one)) {
      if (tab || !isOn(one)) {
        wear(one);
        worn();
        return false;
      }
      off();
      return true;
    }
    refused = !buy(kept, one);
    if (!refused) {
      if (!isOn(one)) wear(one);
      bought();
    }
    return false;
  };
  return {
    targetAt: (x, y) => boxes().find(b => x >= b.x && y >= b.y && x < b.x + b.w && y < b.y + b.h)?.target,
    choose: target => {
      refused = false;
      if (target === 'back') return true;
      if (target === 'do') return act();
      if (typeof target === 'string') tab = Number(target.slice(3));
      else marked[tab] = target;
      return false;
    },
    refused: () => refused,
    key: key => {
      refused = false;
      if (key === ' ' || key === 'Enter') return act();
      const { across, of } = TABS[tab], plain = key.length === 1 ? key.toLowerCase() : key;
      const by = { ArrowLeft: -1, a: -1, ArrowRight: 1, d: 1, ArrowUp: -across, w: -across, ArrowDown: across, s: across }[plain] ?? 0;
      if (of[marked[tab] + by]) marked[tab] += by;
      // Off the end of one is the other
      else if (by) tab = 1 - tab;
      return false;
    },
    draw: (pen, pressed) => {
      const mine = coinsOf(kept), one = ware(), theirs = isTheirs(kept, one), short = one.price - mine;
      pen.rect(0, 0, wide, high, 'mist');
      pen.text(refused ? `${short} more coin${short === 1 ? '' : 's'} to go` : one.name, 5, 5, refused ? 'red' : 'black', true);
      pen.text(one.says, 5, 16, 'slate');
      drawCoins(pen, mine, wide - 5 - coinsWide(mine), 5);
      for (const { target, x, y, w, h } of boxes()) {
        const middle = Math.floor(x + w / 2);
        if (target === 'back') pen.button('Back', x, y, w, h, pressed === target);
        else if (target === 'do') {
          pen.box(x, y, w, h, !theirs && short > 0 ? 'silver' : 'yellow', pressed === target);
          pen.middle(theirs ? (tab ? (isOn(one) ? 'Take it off' : 'Wear it') : isOn(one) ? 'Go!' : `Hop as the ${one.name}`) : `Buy for ${one.price}`, middle, y + 5, !theirs && short > 0 ? 'slate' : 'black', true);
        } else if (typeof target === 'string') {
          const i = Number(target.slice(3)), on = i === tab;
          pen.box(x, y, w, h, on ? 'purple' : 'silver', on || pressed === target);
          pen.middle(TABS[i].name, middle, y + 5, on ? 'white' : 'black', on);
        } else {
          const it = TABS[tab].of[target], had = isTheirs(kept, it), dear = !had && it.price > mine;
          pen.box(x, y, w, h, pressed === target ? 'silver' : isOn(it) ? 'lime' : 'white', pressed === target);
          if (marked[tab] === target) for (const d of [0, 1]) pen.frame(x + d, y + d, w - d * 2, h - d * 2, 'purple');
          drawPortrait(pen, tab ? figureOf(kept.who, it.id, 'up') : figureOf(it.id, undefined, 'up'), { x, y, w, h }, 12);
          if (had) pen.sprite(TICK, middle - 3, y + h - 11, { x: 'green' });
          else drawCoins(pen, it.price, Math.floor(middle - coinsWide(it.price) / 2), y + h - 11, dear ? 'slate' : 'black');
        }
      }
    }
  };
};
