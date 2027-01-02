// How the five opponents at Chain Reaction choose: they look at every line a
// spot is part of, for what it does for them and what it spoils for you. They
// see only their own cards, and don't know where a surprise is either. Pure.
import { isCorner, isJack, isWild, movesOf, signOf, spotsOf, THROUGH, type Move, type Table } from './rules';

/** `miss`: the share of moves they overlook. `slip`: how far off they judge the rest, 1 being wildly. `guard`: how much they care what you are building. `plan`: how much they look at the rest of their hand. `save`: what a jack is worth keeping for */
export interface Wits { miss: number; slip: number; guard: number; plan: number; save: number }
/**
 * Measured with computer-bots.mjs against people who don't see every line (`newcomer`). Against a bot that
 * did see them all they looked easy, and Alex had almost no chance in three games (2027-01-02)
 */
export const WITS: readonly Wits[] = [
  { miss: 0.89, slip: 1.2, guard: 0, plan: 0, save: 0 },
  { miss: 0.81, slip: 1.1, guard: 0, plan: 0, save: 0 },
  { miss: 0.72, slip: 1, guard: 0.1, plan: 0, save: 0 },
  { miss: 0.6, slip: 0.8, guard: 0.2, plan: 0, save: 5 },
  { miss: 0.4, slip: 0.5, guard: 0.35, plan: 0.1, save: 20 }
];
/** Overlooks nothing: for a hint */
export const SHARP: Wits = { miss: 0, slip: 0, guard: 0.5, plan: 0.2, save: 40 };

/** What a chip more is worth in a line with so many already, and what it is to stop one of theirs */
const MAKES = [1, 5, 22, 110, 2000], STOPS = [0, 3, 15, 95, 900];

export const choose = (table: Table, { miss, slip, guard, plan, save }: Wits, chance: () => number = Math.random): Move => {
  const moves = movesOf(table), sign = signOf(table.turn), hand = table.hands[table.turn];
  const reach = new Set(hand.flatMap(card => (isJack(card) ? [] : spotsOf(card))));
  const wilds = hand.filter(isWild).length;
  /** How a line stands for one side, or nothing if it can't be finished */
  const count = (line: readonly number[], side: number, but: number) => {
    let has = 0, old = 0;
    for (const i of line) if (i !== but) {
      if (isCorner(i) || table.chips[i] === side) has++;
      else if (table.chips[i]) return undefined;
      if (table.chained[i] === side) old++;
    }
    return old > 1 ? undefined : has;
  };
  const putting = (at: number) => {
    let worth = 0;
    for (const line of THROUGH[at]) {
      const mine = count(line, sign, at), theirs = count(line, -sign, at);
      if (mine !== undefined) {
        // What they can't fill from their hand is a hope
        const hoped = line.filter(i => i !== at && !isCorner(i) && table.chips[i] !== sign && !reach.has(i)).length;
        worth += MAKES[mine] * (1 - plan) ** Math.max(0, hoped - wilds);
      }
      if (theirs !== undefined) worth += STOPS[theirs] * guard;
    }
    return worth;
  };
  /** What it spoils of theirs, and opens of our own, to have their chip off that spot */
  const taking = (at: number) => THROUGH[at].reduce((worth, line) => {
    const theirs = count(line, -sign, at), mine = count(line, sign, at);
    return worth + (theirs === undefined ? 0 : STOPS[theirs] * 0.8 * guard) + (mine === undefined ? 0 : MAKES[Math.min(3, mine)] * 0.5);
  }, 0);
  const judge = (move: Move) => {
    if (move.is === 'swap') return 1e6;
    if (move.is === 'pass') return 0;
    if (move.is === 'flip') return taking(move.at) + putting(move.at);
    return move.is === 'take' ? taking(move.at) - save : putting(move.at) - (isWild(move.card) ? save : 0);
  };
  const noticed = moves.filter(() => chance() >= miss);
  let best = moves[Math.floor(chance() * moves.length)], most = -Infinity;
  for (const move of noticed) {
    const worth = judge(move) * (1 + slip * (chance() - 0.5)) + chance() * slip * 20;
    if (worth > most) [best, most] = [move, worth];
  }
  return best;
};
