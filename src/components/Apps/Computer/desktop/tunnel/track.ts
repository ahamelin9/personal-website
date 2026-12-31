// Lays Tunnel Hopper's rows as they are needed, for ever. One lane winds along
// the whole way and always holds, so there is always a way through however
// wild the rest is; everything else is laid round it. Another theme every
// LONG rows, and none again until all have been seen (Alex). Pure.
import { seeded, type Chance } from '../crossings';
import { around, THEMES, type Theme } from './themes';

/** What a tile is: nothing at all, one that holds, one that throws you high, and one that breaks under you */
export const HOLE = 0, TILE = 1, SPRING = 2, CRACKED = 3;
export interface Row {
  cells: Uint8Array;
  /** The tiles with something standing on them, and those with a coin over them */
  posts: readonly number[];
  coins: number[];
  /** Somebody who shoots comes in here */
  foe?: true;
  /** The lane that always holds, for the tests and the bots */
  path: number;
}
/** The rows from one up to another, all with one theme */
export interface Tunnel { theme: Theme; from: number; to: number }

/** Feet to a row, and rows to a theme: another every 5,000 feet */
export const FEET = 20, LONG = 250;
/** Rows of nothing but tiles at each end of a tunnel, and as a game begins */
const CALM = 7, START = 16;
/** From 0 to nearly 1, how hard it is so many rows in */
export const hardAt = (n: number) => 1 - Math.exp(-n / 900);
/** Rows a second */
export const paceAt = (n: number) => 5.2 + 5 * hardAt(n);
/** Seconds a foe stays at most (a test), and how far into a game the first may come */
export const STAYS = 6.6;
const FIRST = { posts: 45, foe: 110 };

type Kind = 'holes' | 'lanes' | 'islands' | 'posts' | 'springs' | 'foe';

/** The same dice always lay the same way, whoever looks how far ahead: the order of the themes has dice of its own. `first`: the theme it begins with */
export const createTrack = (chance: Chance, themes: readonly Theme[] = THEMES, first?: Theme) => {
  const order = seeded(Math.floor(chance() * 2 ** 31));
  const rows: Row[] = [], tunnels: Tunnel[] = [];
  let bag: Theme[] = [], path = 0, turn = 1, last: Kind | undefined, foeAt = 0, coinsIn = 14;
  const any = (n: number) => Math.floor(chance() * n);
  const addTunnel = () => {
    const before = tunnels.at(-1);
    if (!bag.length) bag = [...themes];
    // Never the same twice running, as a new bag is begun
    const open = bag.filter(t => t !== before?.theme || bag.length === 1), theme = (!before && first) || open[Math.floor(order() * open.length)], from = before?.to ?? 0;
    bag = bag.filter(t => t !== theme);
    tunnels.push({ theme, from, to: from + LONG });
  };
  const tunnelAt = (n: number) => {
    while (!tunnels.length || n >= tunnels[tunnels.length - 1].to) addTunnel();
    // The last few are the only ones ever asked for
    for (let i = tunnels.length - 1; ; i--) if (n >= tunnels[i].from) return tunnels[i];
  };

  const lay = () => {
    const from = rows.length, tunnel = tunnelAt(from), { springs = 1, cracks = 1 } = tunnel.theme.twist ?? {}, all = around(tunnel.theme), hard = hardAt(from), left = tunnel.to - CALM - from;
    // On from the same side as in the last
    if (from === tunnel.from) path = from ? Math.floor((path / around(tunnelAt(from - 1).theme)) * all) : Math.floor(tunnel.theme.per / 2);
    const wrap = (u: number) => ((u % all) + all) % all;
    const calm = from < START ? START - from : from - tunnel.from < CALM ? CALM - (from - tunnel.from) : left <= 0 ? tunnel.to - from : 0;
    const stay = Math.ceil(STAYS * paceAt(from)) + 10;
    const kinds: Kind[] = ['holes', 'holes', 'lanes', 'islands', 'springs'];
    if (from > FIRST.posts) kinds.push('posts', 'posts');
    const kind = calm ? undefined : from > FIRST.foe && from > foeAt && left > stay ? 'foe' : kinds.filter(k => k !== last)[any(kinds.filter(k => k !== last).length)];
    const long = calm || Math.min(left, kind === 'foe' ? stay : 14 + any(14));
    if (kind === 'foe') foeAt = from + stay + 70 + any(90);
    last = kind;
    // Which lanes of a stretch of lanes there are
    const lanes = Array.from({ length: all }, () => chance() < 0.7 - hard * 0.36), chunks = new Map<string, number>();
    const chunk = (key: string) => chunks.get(key) ?? (chunks.set(key, chance()), chunks.get(key)!);
    for (let i = 0; i < long; i++) {
      const cells = new Uint8Array(all).fill(TILE), posts: number[] = [];
      for (let u = 0; u < all && kind; u++) {
        // Holes are two rows long and more, or a hop would hardly ever meet one
        const odds = kind === 'islands' ? chunk(`${Math.floor((i + (Math.floor(u / 3) % 2) * 2) / 4)},${Math.floor(u / 3)}`) : chunk(`${i >> 1},${u}`);
        const gone = kind === 'holes' ? 0.12 + hard * 0.48 : kind === 'springs' ? 0.26 + hard * 0.4 : kind === 'islands' ? 0.26 + hard * 0.34 : kind === 'lanes' ? (lanes[u] ? 0.05 : 0.97) : 0.08 + hard * 0.22;
        if (odds < gone) cells[u] = HOLE;
        else if (chance() < (kind === 'springs' ? 0.12 : 0) * Math.min(2, springs) + 0.03 * (springs - 1)) cells[u] = SPRING;
        else if (kind !== 'foe' && chance() < Math.min(0.45, 0.02 + hard * 0.12 + 0.05 * (cracks - 1))) cells[u] = CRACKED;
      }
      // The lane that holds, two wide at first. It mostly goes on the way it was going, so it winds round
      const was = path;
      if (kind && chance() < 0.16 + hard * 0.24) {
        if (chance() < 0.12) turn = -turn;
        path = wrap(path + turn);
      }
      const safe = new Set([was, path, ...(hard < 0.45 ? [wrap(path + 1)] : [])]);
      for (const u of safe) if (cells[u] !== SPRING) cells[u] = TILE;
      if (kind === 'posts' && i % 5 === 3 && i < long - 2) for (let u = 0; u < all; u++) {
        if (!safe.has(u) && !safe.has(wrap(u + 1)) && !safe.has(wrap(u - 1)) && chance() < 0.3 + hard * 0.3) {
          posts.push(u);
          cells[u] = TILE;
        }
      }
      rows.push({ cells, posts, coins: [], path, ...(kind === 'foe' && i === 0 && { foe: true as const }) });
    }
    // Coins in lines, a little off the lane that holds: worth a risk, and not to be had just by staying on it
    for (coinsIn -= long; coinsIn <= 0; coinsIn += 15 + any(12)) {
      const first = rows.length - 1 + coinsIn, off = (chance() < 0.5 ? -1 : 1) * (1 + any(3)), many = 4 + any(3);
      for (let n = Math.max(from, first - many + 1); n <= first; n++) {
        const u = wrap(rows[n].path + off);
        if (!rows[n].posts.includes(u) && tunnelAt(n) === tunnel) rows[n].coins.push(u);
      }
    }
  };
  return {
    tunnelAt,
    rowAt: (n: number): Row => {
      while (rows.length <= n) lay();
      return rows[n];
    }
  };
};
export type Track = ReturnType<typeof createTrack>;
