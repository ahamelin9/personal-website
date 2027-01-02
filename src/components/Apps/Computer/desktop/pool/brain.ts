// How the characters of Pool play. Each looks for a ball it can sink, sees in
// its head where the white one would end, and then doesn't hit it quite as it
// meant to: the better ones are off by less, and think of the shot after. Pure.
import { giftOf, leftFor, mayHit, type Game, type Power } from './rules';
import { finish, HARD, isFree, POCKETS, R, roll, TABLE, type Ball, type Shot } from './table';

export interface Wits {
  /** How far off it is, in degrees and as a part of how hard: give or take */
  off: number;
  hard: number;
  /** How many of the shots it sees it tries out in its head */
  tries: number;
  /** How much it thinks of where the white ball is left, up to 1 */
  after: number;
  /** How often it takes the second best */
  slips: number;
  /** How likely it uses a power when it has one */
  uses: number;
}
/** The five of them (cast.ts) */
export const WITS: readonly Wits[] = [
  { off: 3.5, hard: 0.2, tries: 2, after: 0, slips: 0.4, uses: 0.3 },
  { off: 2.7, hard: 0.17, tries: 3, after: 0, slips: 0.3, uses: 0.5 },
  { off: 2.1, hard: 0.14, tries: 4, after: 0.15, slips: 0.2, uses: 0.7 },
  { off: 1.7, hard: 0.11, tries: 5, after: 0.35, slips: 0.1, uses: 0.85 },
  { off: 1.45, hard: 0.09, tries: 6, after: 0.5, slips: 0.05, uses: 1 }
];
/** How much further off a shot is that has been jinxed */
const JINXED = 2.4;
export interface Plan extends Shot { power?: Power; /** Where it puts the white ball, if that is its to put */ from?: { x: number; y: number } }

interface Chance { ball: Ball; angle: number; hard: number; good: number; pocket: number }
const clear = (balls: readonly Ball[], ax: number, ay: number, bx: number, by: number, but: readonly number[]) => {
  const dx = bx - ax, dy = by - ay, long = dx * dx + dy * dy;
  return balls.every(b => {
    if (b.in || but.includes(b.n)) return true;
    const part = Math.min(1, Math.max(0, ((b.x - ax) * dx + (b.y - ay) * dy) / long));
    return Math.hypot(b.x - ax - dx * part, b.y - ay - dy * part) > 2 * R - 0.4;
  });
};
/** Every ball that could go straight in, the easiest first */
export const chances = (game: Game): Chance[] => {
  const { balls, turn } = game, white = balls[0], list: Chance[] = [];
  for (const ball of balls) {
    if (ball.in || !mayHit(game, turn, ball.n)) continue;
    for (const [i, { aim, side }] of POCKETS.entries()) {
      const dx = aim.x - ball.x, dy = aim.y - ball.y, far = Math.hypot(dx, dy), ux = dx / far, uy = dy / far;
      // Too flat to go in at the side
      if (side && Math.abs(uy) < 0.55) continue;
      const gx = ball.x - ux * 2 * R, gy = ball.y - uy * 2 * R, wx = gx - white.x, wy = gy - white.y, run = Math.hypot(wx, wy) || 1, full = (wx * ux + wy * uy) / run;
      if (full < 0.26 || gx < R || gy < R || gx > TABLE.w - R || gy > TABLE.h - R) continue;
      if (!clear(balls, ball.x, ball.y, aim.x, aim.y, [0, ball.n]) || !clear(balls, white.x, white.y, gx, gy, [0, ball.n])) continue;
      // Fast enough to get there with something left
      const into = Math.sqrt(2 * 70 * far) * 1.25 + 55, needs = Math.sqrt((into / full) ** 2 + 2 * 70 * run * 1.2);
      list.push({ ball, angle: Math.atan2(wy, wx), hard: Math.min(1, needs / HARD), good: (full ** 1.3 * 100) / (1 + (run * far) / 1800 + far / 160) + (i === game.gold && (game.nine || game.low !== undefined) ? 10 : 0), pocket: i });
    }
  }
  return list.sort((a, b) => b.good - a.good);
};
/** Where to put the white ball for the easiest shot there is */
const placed = (game: Game) => {
  let best: { x: number; y: number; good: number } | undefined;
  for (const ball of game.balls) {
    if (ball.in || !mayHit(game, game.turn, ball.n)) continue;
    for (const { aim } of POCKETS) for (const back of [26, 44]) for (const turn of [0, 0.35, -0.35]) {
      const way = Math.atan2(ball.y - aim.y, ball.x - aim.x) + turn, x = ball.x + Math.cos(way) * back, y = ball.y + Math.sin(way) * back;
      if (!isFree(game.balls, x, y)) continue;
      const good = chances({ ...game, balls: [{ ...game.balls[0], x, y }, ...game.balls.slice(1)] })[0]?.good ?? 0;
      if (good > (best?.good ?? 0)) best = { x, y, good };
    }
  }
  return best;
};
const gauss = (random: () => number) => (random() + random() + random() - 1.5) * 2;

/** Thinks a little at a time, so that a phone goes on drawing: the plan is what it returns in the end */
export function* ponder(game: Game, wits: Wits, random: () => number = Math.random): Generator<undefined, Plan> {
  const missed = ({ angle, hard, ...rest }: Plan): Plan => ({ ...rest, angle: angle + ((gauss(random) * wits.off * (rest.power === 'look' ? 0.4 : 1) * (game.jinxed === game.turn ? JINXED : 1)) / 180) * Math.PI, hard: Math.min(1, Math.max(0.08, hard * (1 + gauss(random) * wits.hard))) });
  if (game.breaking) return missed({ angle: 0, hard: 0.96 });
  const held = game.powers[game.turn], willing = random() < wits.uses, easy = (list: Chance[]) => list[0]?.good ?? 0;
  let now = game, from: Plan['from'], power: Power | undefined;
  // Where the white ball goes, if that is its to say, or if it has a hand for it and nothing better to do
  const lifts = !game.hand && willing && held.includes('hand') && easy(chances(game)) < 30;
  if (game.hand || lifts) {
    const spot = placed(game);
    if (spot) {
      if (lifts) power = 'hand';
      from = { x: spot.x, y: spot.y };
      now = { ...game, balls: [{ ...game.balls[0], ...from }, ...game.balls.slice(1)] };
    }
  }
  yield;
  const list = chances(now);
  // The rest when it isn't sure
  if (willing && !power) power = (['look', 'again', 'jinx'] as const).find(p => held.includes(p) && (easy(list) < 55 || leftFor(game, game.turn).length < 3)) ?? (held.includes('heavy') && !list.length ? 'heavy' : undefined);
  const gift = giftOf(power), marked: { plan: Plan; worth: number }[] = [];
  for (const { angle, hard, good, ball } of list.slice(0, wits.tries)) for (const spin of wits.after > 0.5 ? [0, -1, 1] : [0]) {
    const end = finish(roll(now.balls, { angle, hard, spin }, gift));
    yield;
    const white = end.potted.includes(0), went = end.potted.includes(ball.n), lost = !now.nine && end.potted.includes(8) && ball.n !== 8, wins = now.nine && !white && end.potted.includes(9);
    const next = white || lost ? 0 : easy(chances({ ...now, balls: end.balls.map(b => ({ ...b })) }));
    marked.push({ plan: { angle, hard, spin, power, from }, worth: lost ? -99 : wins ? 200 : (went ? good : good * 0.3) - (white ? 60 : 0) + next * wits.after * 0.5 });
  }
  marked.sort((a, b) => b.worth - a.worth);
  const second = marked.length > 1 && random() < wits.slips;
  if (marked.length && marked[0].worth > 2) return missed(marked[second ? 1 : 0].plan);
  // Nothing to sink: something that at least hits one of its own, and leaves the other side little
  let best: { plan: Plan; worth: number } = { plan: { angle: random() * Math.PI * 2, hard: 0.5, power, from }, worth: -Infinity };
  for (let i = 0; i < 10 + wits.tries * 3; i++) {
    const own = now.balls.filter(b => !b.in && mayHit(now, now.turn, b.n)), at = own[Math.floor(random() * own.length)], direct = Math.atan2(at.y - now.balls[0].y, at.x - now.balls[0].x) + (random() - 0.5) * 0.12;
    const angle = i % 3 ? direct : random() * Math.PI * 2, hard = 0.2 + random() * 0.5, end = finish(roll(now.balls, { angle, hard }, gift));
    yield;
    const fine = end.first !== undefined && mayHit(now, now.turn, end.first) && !end.potted.includes(0) && (now.nine || !end.potted.includes(8));
    const worth = (fine ? 50 : 0) + (!now.nine && end.potted.includes(8) ? -200 : 0) + (now.nine && fine && end.potted.includes(9) ? 300 : 0) + end.potted.filter(n => (now.nine ? fine && n : mayHit(now, now.turn, n))).length * 30 - easy(chances({ ...now, turn: now.turn ? 0 : 1, balls: end.balls })) * wits.after * 0.4;
    if (worth > best.worth) best = { plan: { angle, hard, power, from }, worth };
  }
  return missed(best.plan);
}
/** All of it at once, for the tests and the bots */
export const think = (game: Game, wits: Wits, random: () => number = Math.random): Plan => {
  const thought = ponder(game, wits, random);
  for (;;) {
    const { done, value } = thought.next();
    if (done) return value;
  }
};
