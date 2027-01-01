// How the characters of Cups throw: at a cup, and not quite as they meant to.
// The better ones are off by less, and now and then go for two off the table. Pure.
import { bounceAt, finish, fly, throwAt, type Spot, type Throw } from './flight';
import { targets, type Game } from './rules';

export interface Wits {
  /** How far off they are, give or take, across and along */
  off: number;
  /** How often they bounce it, if there are two to take */
  bounces: number;
}
/** The five of them (cast.ts) */
export const WITS: readonly Wits[] = [{ off: 22, bounces: 0.05 }, { off: 18, bounces: 0.1 }, { off: 15, bounces: 0.15 }, { off: 12.5, bounces: 0.2 }, { off: 10, bounces: 0.25 }];

const gauss = (random: () => number) => (random() + random() + random() - 1.5) * 2;
/** The one with the most round it, so that a miss may still be one */
const pick = (cups: readonly Spot[], random: () => number) => [...cups].map(c => ({ c, worth: cups.filter(o => Math.hypot(o.x - c.x, o.u - c.u) < 22).length + random() * 2.5 })).sort((a, b) => b.worth - a.worth)[0].c;
/** Those that can be reached off the table: the front ones stand in the way of the others */
const bouncy = (cups: readonly Spot[]) => cups.filter((c, i) => finish(fly(bounceAt(c)), cups).into === i);
export const think = (game: Game, { off, bounces }: Wits, random: () => number = Math.random): Throw => {
  const cups = targets(game), low = cups.length > 1 && random() < bounces ? bouncy(cups) : [], { x, u } = pick(low.length ? low : cups, random);
  const at = { x: x + gauss(random) * off * 0.7, u: u + gauss(random) * off };
  return low.length ? bounceAt(at) : throwAt(at);
};
