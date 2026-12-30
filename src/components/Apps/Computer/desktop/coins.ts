// Frogger's coins: a few on every crossing, always a little out of the way, so
// that they are worth a risk (Alex, 2026-12-30). One may ride along on a log, and
// a gem lies where a creature lives. market.ts is what they are for. Pure.
import { leftOf, POND, type Chance, type Row } from './crossings';

export interface Coin {
  n: number;
  /** Its square; or for one that rides, how far along what it is on */
  x: number;
  rides?: { index: number; long: number };
  worth: number;
}
export const GEM = 5;
/** How likely a row is to have one, and the fewest on a crossing */
const SHARE = 0.4, LEAST = 4;
const MIDDLE = 8;

export const xOf = ({ x, rides }: Coin, row: Row, time: number) => (rides ? leftOf(row, rides.index, rides.long, time) + x : x);

const pick = <T>(list: readonly T[], chance: Chance): T | undefined => list[Math.floor(chance() * list.length)];
/** Dry squares at least that far from the middle, where most people go up */
const aside = (row: Row, far: number) => [...row.squares].map((s, x) => (s === '.' && Math.abs(x - MIDDLE) >= far ? x : -1)).filter(x => x >= 0);
const oneOn = (row: Row, n: number, chance: Chance): Coin | undefined => {
  if (row.kind === 'river') {
    // Never on turtles that dive
    const on = pick([...row.row.matchAll(/L+|t+/g)], chance);
    return on && { n, x: chance() < 0.5 ? 0 : on[0].length - 1, rides: { index: on.index, long: on[0].length }, worth: 1 };
  }
  if (row.kind === 'goal' || row.kind === 'gate') return undefined;
  const x = pick(aside(row, row.kind === 'safe' ? 4 : 3), chance);
  return x === undefined ? undefined : { n, x, worth: 1 };
};
/** Coins for some rows, the first of them the nth. From a chance of its own, so that the rows are the same as without */
export const strewCoins = (rows: readonly Row[], from: number, chance: Chance, least = 0): Coin[] => {
  const coins: Coin[] = [];
  rows.forEach((row, i) => {
    const n = from + i;
    if (row.den) {
      if (n !== row.den[0]) return;
      const at = from + i + Math.floor(chance() * (row.den[1] - row.den[0] + 1)), x = pick(aside(rows[at - from], 4), chance);
      if (x !== undefined) coins.push({ n: at, x, worth: GEM });
    } else if (n > 1 && chance() < SHARE) {
      const coin = oneOn(row, n, chance);
      if (coin) coins.push(coin);
    }
  });
  for (let tries = 0; coins.length < least && tries < 60; tries++) {
    const i = 1 + Math.floor(chance() * (rows.length - 2)), coin = rows[i].den ? undefined : oneOn(rows[i], from + i, chance);
    if (coin && !coins.some(c => c.n === coin.n)) coins.push(coin);
  }
  return coins;
};
export const coinsOn = (rows: readonly Row[], chance: Chance) => strewCoins(rows, 0, chance, LEAST);
export const worthOf = (coins: readonly Coin[]) => coins.reduce((sum, c) => sum + c.worth, 0);

const COIN = ['.kkkk.', 'kyyyyk', 'kywoyk', 'kywoyk', 'kywoyk', 'kyyyyk', '.kkkk.'], TURNED = ['..kk..', '.kyyk.', '.kwok.', '.kwok.', '.kwok.', '.kyyk.', '..kk..'];
const JEWEL = ['..kkkkk..', '.kwsssbk.', 'kwsssbbbk', 'kssssbbbk', '.kssbbbk.', '..ksbbk..', '...kbk...', '....k....'];
/** Its picture for that moment: a coin turns round, now and then */
export const artOf = (worth: number, time = 0) => (worth === GEM ? JEWEL : time % 1.6 > 1.35 ? TURNED : COIN);
export const COIN_KEY = { k: 'black', y: 'yellow', w: 'white', o: 'orange', s: 'sky', b: 'blue' } as const;
export const WIDE = { coin: COIN[0].length, high: COIN.length };
export const inSight = (x: number) => x > -1 && x < POND.w;
