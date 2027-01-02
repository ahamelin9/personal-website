// The rules of Cups (Alex, 2027-01-01): ten cups each, two balls a turn, and
// whoever clears the other's wins. Both balls in and you have them back. Off the
// table and in takes two. Three in a row and the next ball is on fire, which takes
// one more if it goes in, and then has to be earned again: when it burned until a miss
// it was too easy (Alex, 2027-01-02). Pure: flight.ts throws the ball.
import { CUP, TABLE, type Spot } from './flight';

export type Player = 0 | 1;
/** Balls in a turn, and in a row for it to burn */
export const BALLS = 2, FIRE = 3;
const GAP = CUP.r * 2 + 1.4, DEEP = GAP * 0.87;
/** How many stand in each row, from the back, for as many as there are */
const FORMS: Record<number, readonly number[]> = { 1: [1], 2: [2], 3: [2, 1], 4: [1, 2, 1], 5: [3, 2], 6: [3, 2, 1], 10: [4, 3, 2, 1] };
/** Put back together when there are no more than these, so that the last ones are not all over the table */
const AGAIN = [6, 3, 1];
export const ALL = 10;
/** That many standing close together, as whoever throws at them sees them: the back row at the far end */
export const standing = (many: number): Spot[] => (FORMS[many] ?? []).flatMap((n, row) => Array.from({ length: n }, (_, i) => ({ x: (i - (n - 1) / 2) * GAP, u: TABLE.long - 14 - row * DEEP - (many < ALL ? DEEP * (many > 3 ? 0.5 : 1) : 0) })));

export interface Game {
  /** Whose cups they are. Each as whoever throws at them sees them */
  cups: [Spot[], Spot[]];
  turn: Player;
  /** Balls left of this turn, and how many of it went in */
  balls: number;
  sunk: number;
  /** In a row by each, over their turns */
  row: [number, number];
  /** How many there were when they were last put together */
  put: [number, number];
  winner?: Player;
}
export type Event =
  | { is: 'in'; took: Spot[]; bounced: boolean; fire: boolean }
  | { is: 'miss' }
  /** Two in a row, and three */
  | { is: 'warm' | 'fire' }
  /** Both went in */
  | { is: 'back' }
  | { is: 'turn' }
  /** Whose cups are put together again */
  | { is: 'rack'; of: Player }
  | { is: 'over' };
export const other = (p: Player): Player => (p ? 0 : 1);
export const newGame = (first: Player = 0): Game => ({ cups: [standing(ALL), standing(ALL)], turn: first, balls: BALLS, sunk: 0, row: [0, 0], put: [ALL, ALL] });
/** Those that whoever's turn it is throws at */
export const targets = (game: Game) => game.cups[other(game.turn)];
export const onFire = (game: Game, by = game.turn) => game.row[by] >= FIRE;

/** What a throw that is over means */
export const settle = (was: Game, { into, bounces }: { into?: number; bounces: number }): { game: Game; events: Event[] } => {
  const by = was.turn, of = other(by), events: Event[] = [], game: Game = { ...was, cups: [[...was.cups[0]], [...was.cups[1]]], row: [...was.row], put: [...was.put], balls: was.balls - 1 };
  if (into === undefined) {
    game.row[by] = 0;
    events.push({ is: 'miss' });
  } else {
    const cups = game.cups[of], cup = cups[into], bounced = bounces > 0, fire = onFire(was);
    // And those nearest to it
    const near = cups.filter(c => c !== cup).sort((a, b) => Math.hypot(a.x - cup.x, a.u - cup.u) - Math.hypot(b.x - cup.x, b.u - cup.u));
    const took = [cup, ...near.slice(0, Number(bounced) + Number(fire))];
    game.cups[of] = cups.filter(c => !took.includes(c));
    game.row[by] = fire ? 0 : game.row[by] + 1;
    game.sunk++;
    events.push({ is: 'in', took, bounced, fire });
    if (!game.cups[of].length) {
      game.winner = by;
      return { game, events: [...events, { is: 'over' }] };
    }
    if (game.row[by] === FIRE) events.push({ is: 'fire' });
    else if (game.row[by] === FIRE - 1) events.push({ is: 'warm' });
  }
  if (!game.balls) {
    if (game.sunk === BALLS) events.push({ is: 'back' });
    else {
      game.turn = of;
      events.push({ is: 'turn' });
    }
    game.balls = BALLS;
    game.sunk = 0;
  }
  // Between one turn and the next, never in the middle of one
  if (game.balls === BALLS) for (const whose of [0, 1] as const) {
    const left = game.cups[whose].length, step = AGAIN.find(n => left <= n && game.put[whose] > n);
    if (step === undefined) continue;
    game.cups[whose] = standing(left);
    game.put[whose] = AGAIN.filter(n => left <= n).at(-1)!;
    events.push({ is: 'rack', of: whose });
  }
  return { game, events };
};
