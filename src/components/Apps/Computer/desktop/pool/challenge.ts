// Pool's challenge of the day (Alex, 2027-01-02): another one for each day of the
// week, with the balls somewhere new, the same for everybody. Each of a year's
// was worked out ahead, so that it can be done (days.ts, which
// .claude/skills/know-how/pool-days.mjs writes). Pure.
import { DAYS } from './days';
import { isFree, POCKETS, TABLE, type Ball, type Roll, type Shot } from './table';

/** From Sunday */
export const GOALS = ['tiptoe', 'sweep', 'gold', 'order', 'two', 'wall', 'park'] as const;
export type Goal = (typeof GOALS)[number];
export const SAYS: Record<Goal, { name: string; says: string; shots: number }> = {
  tiptoe: { name: 'Tiptoe', says: 'Sink the 8 and move nothing else', shots: 1 },
  sweep: { name: 'Clean Sweep', says: 'Sink all three in four shots', shots: 4 },
  gold: { name: 'Gold Rush', says: 'Two in the gold pocket, in three', shots: 3 },
  order: { name: 'In Order', says: 'Yellow, then blue, then red, in four', shots: 4 },
  two: { name: 'Double Up', says: 'Sink two with one shot', shots: 1 },
  wall: { name: 'Off the Wall', says: 'Hit a cushion first, and sink one', shots: 1 },
  park: { name: 'Park It', says: 'Sink it, and stop in the ring', shots: 1 }
};
export const RING = 17;
/** What a day's pays, for one star to three, and up to how many tries two and three are given for */
export const PRIZES = [25, 40, 60] as const, TRIES = { three: 3, two: 7 } as const, HINT = 3;
export const starsFor = (tries: number) => (tries <= TRIES.three ? 3 : tries <= TRIES.two ? 2 : 1);

export interface Challenge { goal: Goal; balls: Ball[]; /** The pocket that counts */ pocket?: number; ring?: { x: number; y: number }; /** One way to do it */ way: Shot[] }
/** One try at it: where they lie, how many shots it took so far, and how many went in where they should */
export interface Try { balls: Ball[]; used: number; golds: number }

const dice = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
/** Where everything is, from a number. Whole dots and no more than adding up, so that it is the same on every machine */
export const layOut = (goal: Goal, seed: number): Omit<Challenge, 'way'> => {
  const random = dice(seed * 7 + GOALS.indexOf(goal)), balls: Ball[] = Array.from({ length: 16 }, (_, n) => ({ n, x: 0, y: 0, vx: 0, vy: 0, rolled: 0, in: true }));
  const spot = (edge: number) => ({ x: edge + Math.floor(random() * (TABLE.w - edge * 2)), y: edge + Math.floor(random() * (TABLE.h - edge * 2)) });
  const put = (n: number, edge: number, apart: number) => {
    for (let i = 0; i < 200; i++) {
      const at = spot(edge);
      if (!isFree(balls, at.x, at.y) || balls.some(b => !b.in && (b.x - at.x) ** 2 + (b.y - at.y) ** 2 < apart ** 2) || POCKETS.some(p => (p.x - at.x) ** 2 + (p.y - at.y) ** 2 < 20 ** 2)) continue;
      Object.assign(balls[n], at);
      delete balls[n].in;
      return;
    }
  };
  const some = (from: number, many: number) => {
    const list = Array.from({ length: 7 }, (_, i) => from + i);
    for (let i = 6; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list.slice(0, many);
  };
  const those = goal === 'tiptoe' ? [8, ...some(9, 6)] : goal === 'order' ? [1, 2, 3] : some(1, goal === 'park' ? 1 : goal === 'wall' ? 2 : 3);
  for (const n of those) put(n, 12, goal === 'two' ? 11 : 16);
  put(0, 14, 30);
  return { goal, balls, ...(goal === 'gold' && { pocket: Math.floor(random() * POCKETS.length) }), ...(goal === 'park' && { ring: spot(RING + 2) }) };
};
/** `day`: words/rules.ts, dayOf. They come round again after 53 weeks */
export const challengeOf = (day: number): Challenge => {
  const weekday = (day + 4) % 7, goal = GOALS[weekday], list = DAYS[weekday].split('|'), [seed, ...numbers] = list[Math.floor((day + 4) / 7) % list.length].split(' ').map(Number);
  return { ...layOut(goal, seed), way: Array.from({ length: numbers.length / 3 }, (_, i) => ({ angle: numbers[i * 3] / 1000, hard: numbers[i * 3 + 1] / 100, spin: numbers[i * 3 + 2] })) };
};
export const begin = ({ balls }: Pick<Challenge, 'balls'>): Try => ({ balls: balls.map(b => ({ ...b })), used: 0, golds: 0 });

/** What a shot that has come to rest did for it */
export const judge = ({ goal, pocket, ring }: Omit<Challenge, 'way'>, was: Try, { balls, potted, into, cushion }: Pick<Roll, 'balls' | 'potted' | 'into' | 'cushion'>): { now: Try; won?: true; lost?: string } => {
  const now: Try = { balls: balls.map(b => ({ ...b })), used: was.used + 1, golds: was.golds + into.filter((p, i) => p === pocket && potted[i]).length };
  const left = balls.filter(b => b.n && !b.in), out = now.used >= SAYS[goal].shots, won = { now, won: true } as const, lost = (why: string) => ({ now, lost: why });
  if (potted.includes(0)) return lost('The white ball went in');
  if (goal === 'sweep') return !left.length ? won : out ? lost(`${left.length} left over`) : { now };
  if (goal === 'order') {
    let next = was.balls.filter(b => b.n && !b.in).map(b => b.n);
    for (const n of potted) {
      if (n !== next[0]) return lost('Out of order');
      next = next.slice(1);
    }
    return !next.length ? won : out ? lost(`${next.length} left over`) : { now };
  }
  if (goal === 'gold') return now.golds >= 2 ? won : now.golds + left.length < 2 ? lost('Too many went elsewhere') : out ? lost('Out of shots') : { now };
  if (goal === 'two') return potted.length > 1 ? won : lost(potted.length ? 'Only the one' : 'Neither went in');
  if (goal === 'wall') return !potted.length ? lost('It didn\'t go in') : cushion ? won : lost('No cushion first');
  if (goal === 'park') return !potted.length ? lost('It didn\'t go in') : Math.hypot(balls[0].x - ring!.x, balls[0].y - ring!.y) <= RING ? won : lost('Not in the ring');
  if (balls.some(b => b.n && b.n !== 8 && Math.hypot(b.x - was.balls[b.n].x, b.y - was.balls[b.n].y) > 0.3)) return lost('Another one moved');
  return potted.includes(8) ? won : lost('It didn\'t go in');
};
/** What may be hit first without it being a mistake */
export const isWanted = ({ goal }: Pick<Challenge, 'goal'>, balls: readonly Ball[], n: number) => (goal === 'tiptoe' ? n === 8 : goal === 'order' ? true : n > 0) && !balls[n].in;
