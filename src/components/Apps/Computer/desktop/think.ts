// How the computer picks its move in a game on a board: it looks some moves
// ahead, and the easier opponents misjudge what they see. It works a little at
// a time, so the page never waits for it. Pure.

/** The rules of a game on a board, for two: 0, who begins, and 1. A state is never changed: a move makes a new one */
export interface Rules<S, M> {
  start: () => S;
  turn: (s: S) => 0 | 1;
  /** Every move the rules allow */
  moves: (s: S) => M[];
  play: (s: S, move: M) => S;
  /** Whether it is over for the one to move, who has then lost or drawn */
  ended: (s: S, moves: M[]) => Ended | undefined;
  /** How good it looks for the one to move: a man is worth about 100 */
  worth: (s: S) => number;
  /** Takes something, so what comes back has to be looked at too */
  takes: (s: S, move: M) => number;
  /** Two alike are the same position */
  same?: (s: S) => string;
}
/** `stuck`: a draw as the one to move can't, though its king is safe */
export interface Ended { lost: boolean; why: string; stuck?: boolean }

/** `deep`: moves looked ahead. `slip`: how far it can misjudge a move, a man being 100. `wild`: how often it just plays anything. `miss`: the share of moves it overlooks, its own and the answers to them, as anyone new to a game does. `most`: positions to look at before it settles for what it has */
export interface Skill { deep: number; slip: number; wild: number; miss?: number; most?: number }
export const WON = 100000;
/** The usual `most`: about a third of a second's work, in Chess */
export const MOST = 18000;
/** As well as it can in that time, for a hint: better than any of the opponents, and it overlooks nothing */
export const BEST: Skill = { deep: 9, slip: 0, wild: 0 };

/**
 * Yields now and then, and returns its move. `seen` says how often a position
 * has been there already, so it won't go round and round when it is winning.
 */
export function* think<S, M>(rules: Rules<S, M>, from: S, skill: Skill, chance: () => number = Math.random, seen: (s: S) => number = () => 0): Generator<void, M> {
  const me = rules.turn(from), first = rules.moves(from);
  if (first.length === 1 || chance() < skill.wild) return first[Math.floor(chance() * first.length)];
  const { miss = 0, most = MOST } = skill;
  let looked = 0;

  function* worthOf(s: S, deep: number, low: number, high: number, far: number): Generator<void, number> {
    if (++looked % 64 === 0) yield;
    if (looked > most) return 0;
    let moves = rules.moves(s);
    const end = rules.ended(s, moves);
    if (end) return end.lost ? far - WON : 0;
    const taking = moves.map(m => rules.takes(s, m));
    let best = -Infinity;
    if (deep <= 0) {
      const all = taking.every(Boolean);
      // Never stops half way through an exchange, unless it can be left alone
      if (!all || deep < -5) {
        best = rules.worth(s);
        if (best >= high || deep < -5) return best;
        low = Math.max(low, best);
      }
      if (!taking.some(Boolean)) return best;
      moves = moves.filter((_, i) => taking[i]);
      for (let i = taking.length - 1; i >= 0; i--) if (!taking[i]) taking.splice(i, 1);
    }
    // The biggest catches first: it finds the best sooner, and can skip more
    const order = moves.map((_, i) => i).sort((a, b) => taking[b] - taking[a]), turn = rules.turn(s);
    for (const i of order) {
      if (far === 1 && miss && chance() < miss) continue;
      const next = rules.play(s, moves[i]);
      const worth = rules.turn(next) === turn ? yield* worthOf(next, deep, low, high, far) : -(yield* worthOf(next, deep - 1, -high, -low, far + 1));
      if (worth > best) best = worth;
      if (best > low) low = best;
      if (low >= high) break;
    }
    // It overlooked every answer
    return best === -Infinity ? rules.worth(s) : best;
  }

  const noticed = miss ? first.filter(() => chance() >= miss) : first;
  let order = noticed.length ? noticed : [...first], scores: number[] = [];
  for (let deep = 1; deep <= skill.deep; deep++) {
    const now: number[] = [];
    let best = -Infinity;
    for (const move of order) {
      const next = rules.play(from, move), low = best - skill.slip - 1;
      let worth = rules.turn(next) === me ? yield* worthOf(next, deep, low, Infinity, 0) : -(yield* worthOf(next, deep - 1, -Infinity, -low, 1));
      // Going back to where it has been gets it nowhere
      if (worth > 0 && worth < WON / 2 && seen(next)) worth /= 4;
      now.push(worth);
      best = Math.max(best, worth);
    }
    if (looked > most && scores.length) break;
    // Its best so far first, for the next look
    const by = order.map((_, i) => i).sort((a, b) => now[b] - now[a]);
    order = by.map(i => order[i]);
    scores = by.map(i => now[i]);
    if (scores[0] > WON / 2) break;
  }
  const judged = scores.map(worth => worth + (Math.abs(worth) > WON / 2 ? 0 : chance() * skill.slip));
  return order[judged.indexOf(Math.max(...judged))];
}
