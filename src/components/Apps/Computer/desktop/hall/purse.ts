// The money of Pool and Cups, which share it (Alex, 2027-01-01). A game at a
// free place always pays a little, so nobody is ever stuck. Anywhere else you
// bet, whoever you play bets twice as much, and the winner has it all. Pure.
import type { Disk } from '../program';

type Purse = Disk['purse'];
/** Something to buy, by what it is called in the disk: an `id` never changes and a price never goes up, or money goes missing */
export interface Ware { id: string; name: string; says: string; price: number }

/** What everybody begins with */
export const START = 30;
/** They are so sure of themselves that they bet this many times yours: with the same each, playing for more paid less than playing for nothing */
export const DOUBLE = 2;
/** What a free place pays: for each ball or cup, and for winning */
export const FREE = { each: 2, win: 10 };

/** Every ware of both games, told by each as it loads, so that one can work out what the other's cost */
const WARES = new Map<string, number>();
export const sells = <W extends Ware>(wares: readonly W[]): readonly W[] => {
  for (const { id, price } of wares) if (price) WARES.set(id, price);
  return wares;
};
export const isWare = (id: unknown): id is string => typeof id === 'string' && WARES.has(id);
/** What was won, less what was lost and bought. Kept apart, as all three only go up, so that two tabs can be put together (save.ts) */
export const moneyOf = ({ won, lost, bought }: Purse) => Math.max(0, START + won - lost - bought.reduce((sum, id) => sum + (WARES.get(id) ?? 0), 0));
export const isTheirs = ({ bought }: Purse, { id, price }: Ware) => !price || bought.includes(id);
export const buy = (purse: Purse, ware: Ware) => {
  if (isTheirs(purse, ware) || ware.price > moneyOf(purse)) return false;
  purse.bought = [...purse.bought, ware.id];
  return true;
};
/** Something that could be bought now */
export const canAfford = (purse: Purse, wares: readonly Ware[]) => wares.some(w => !isTheirs(purse, w) && w.price <= moneyOf(purse));
/** Down on the table. It is gone from then on, so that walking out is no way to keep it */
export const bet = (purse: Purse, much: number) => {
  if (much > moneyOf(purse)) return false;
  purse.lost += much;
  return true;
};
/** The winner's: their own again, and the other's */
export const potOf = (much: number) => much * (1 + DOUBLE);
export const dollars = (much: number) => `$${much.toLocaleString('en-US')}`;
