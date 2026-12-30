// Frogger's Market: worlds and characters for the coins found on the way (Alex,
// 2026-12-30). What is sold only looks, sounds or plays different: nothing in it
// earns points, so scores stay fair, and nothing that was ever free is in it.
// frogger.ts opens it in the place of its level select. Pure but for the pen.
import { artOf, COIN_KEY, WIDE } from './coins';
import { WORLDS } from './crossings';
import { textWidth } from './font';
import { drawHopper, HOPPERS, sceneOf } from './hoppers';
import { TICK, type Picker } from './levels';
import type { Pen } from './pen';
import type { Disk } from './program';
import { PICTURE } from './worldlist';

type Kept = Disk['frogger'];
export interface Ware { id: string; price: number; name: string; says: string; world?: number; who?: number }
export const WARES: readonly Ware[] = [
  ...WORLDS.flatMap(({ name, about, sold }, world) => (sold ? [{ ...sold, name, says: about, world }] : [])),
  ...HOPPERS.flatMap(({ name, sold }, who) => (sold ? [{ ...sold, name, who }] : []))
];
/** What is left of all that was ever found. Kept as that and what was bought, so that two tabs can be put together (save.ts): a price that goes up later would take coins away */
export const coinsOf = ({ earned, bought }: Pick<Kept, 'earned' | 'bought'>) => Math.max(0, earned - WARES.reduce((sum, w) => sum + (bought.includes(w.id) ? w.price : 0), 0));
/** Something there that could be bought now */
export const canAfford = (kept: Kept) => WARES.some(w => !kept.bought.includes(w.id) && w.price <= coinsOf(kept));
export const buy = (kept: Kept, ware: Ware) => {
  if (kept.bought.includes(ware.id) || ware.price > coinsOf(kept)) return false;
  kept.bought = [...kept.bought, ware.id];
  return true;
};

/** So many coins, with a coin before the number. Returns how wide it is */
export const drawCoins = (pen: Pen, many: number, x: number, y: number, ink: 'black' | 'slate' | 'white' = 'black') => {
  pen.sprite(artOf(1), x, y, COIN_KEY);
  pen.text(`${many}`, x + WIDE.coin + 3, y, ink);
};
export const coinsWide = (many: number) => WIDE.coin + 3 + textWidth(`${many}`);

const HEAD = 17, FOOT = 21, GAP = 2, ACROSS = 3;
interface Shop {
  wide: number;
  high: number;
  kept: Kept;
  /** A new one is theirs, or one they had is wanted */
  bought: (ware: Ware) => void;
  chosen: (ware: Ware) => void;
}
export const createMarket = ({ wide, high, kept, bought, chosen }: Shop): Picker => {
  let marked = Math.max(0, WARES.findIndex(w => !kept.bought.includes(w.id))), refused = false;
  const w = Math.floor((wide - GAP * (ACROSS + 1)) / ACROSS), rows = Math.ceil(WARES.length / ACROSS), h = Math.floor((high - HEAD - FOOT - GAP * (rows - 1)) / rows), foot = high - FOOT + 2;
  const has = (ware: Ware) => kept.bought.includes(ware.id), isOn = (ware: Ware) => ware.who !== undefined && ware.who === kept.who;
  const boxes = () => [
    ...WARES.map((_, i) => ({ target: i as number | string, x: GAP + (i % ACROSS) * (w + GAP), y: HEAD + Math.floor(i / ACROSS) * (h + GAP), w, h })),
    { target: 'back', x: 3, y: foot, w: 48, h: FOOT - 4 }, { target: 'do', x: wide - 125, y: foot, w: 122, h: FOOT - 4 }
  ];
  /** The one that is marked: bought, or gone to */
  const act = () => {
    const ware = WARES[marked];
    if (has(ware)) {
      chosen(ware);
      return true;
    }
    refused = !buy(kept, ware);
    if (!refused) bought(ware);
    return false;
  };
  return {
    targetAt: (x, y) => boxes().find(b => x >= b.x && y >= b.y && x < b.x + b.w && y < b.y + b.h)?.target,
    choose: target => {
      refused = false;
      if (target === 'back') return true;
      if (target === 'do') return act();
      // Only looked at: buying is a press of its own, so no slip of a thumb spends anything
      marked = Number(target);
      return false;
    },
    refused: () => refused,
    key: key => {
      refused = false;
      if (key === ' ' || key === 'Enter') return act();
      const by = { ArrowLeft: -1, a: -1, ArrowRight: 1, d: 1, ArrowUp: -ACROSS, w: -ACROSS, ArrowDown: ACROSS, s: ACROSS }[key.length === 1 ? key.toLowerCase() : key] ?? 0;
      if (WARES[marked + by]) marked += by;
      return false;
    },
    draw: (pen, pressed) => {
      const mine = coinsOf(kept), ware = WARES[marked], short = ware.price - mine;
      pen.rect(0, 0, wide, high, 'mist');
      pen.text(refused ? `${short} more coin${short === 1 ? '' : 's'} to go` : ware.says, 5, 5, refused ? 'red' : 'black', refused);
      drawCoins(pen, mine, wide - 5 - coinsWide(mine), 5);
      for (const { target, x, y, w, h } of boxes()) {
        if (target === 'back') pen.button('Back', x, y, w, h, pressed === target);
        else if (target === 'do') {
          const said = has(ware) ? (ware.world === undefined ? (isOn(ware) ? 'Hop on' : `Hop as ${ware.name}`) : 'Go there') : `Buy for ${ware.price}`;
          pen.box(x, y, w, h, short > 0 && !has(ware) ? 'silver' : 'yellow', pressed === target);
          pen.middle(said, x + w / 2, y + 5, short > 0 && !has(ware) ? 'slate' : 'black', true);
        } else {
          const one = WARES[Number(target)], owned = has(one), dear = !owned && one.price > mine, middle = x + w / 2;
          pen.box(x, y, w, h, pressed === target ? 'silver' : isOn(one) ? 'lime' : 'white', pressed === target);
          if (marked === target) for (const d of [0, 1]) pen.frame(x + d, y + d, w - d * 2, h - d * 2, 'purple');
          const under = y + h - 20;
          if (one.world !== undefined) pen.within(Math.floor(middle - PICTURE.w / 2), y + 3, PICTURE.w, h - 25, sceneOf(one.world));
          else drawHopper(pen, one.who!, Math.floor(middle) - 14, y + 2 + Math.floor((h - 50) / 2), 'up', { big: true });
          pen.middle(one.name, middle, under, 'black');
          if (owned) pen.sprite(TICK, Math.floor(middle) - 3, under + 10, { x: 'green' });
          else drawCoins(pen, one.price, Math.floor(middle - coinsWide(one.price) / 2), under + 10, dear ? 'slate' : 'black');
        }
      }
    }
  };
};
