// The rules of Pool: eight-ball, as it is played at home. Sink your seven and
// then the 8. And the twist (Alex, 2027-01-01): two in a row, or one in the
// golden pocket, wins you a power for one later shot. None of them aims for you:
// a magnet and a ghost ball did, and lining it up is the fun of it (Alex,
// 2027-01-02). Nine-ball (the same day) is the other game: always the lowest
// first, and whoever sinks the 9 has won. Pure: table.ts rolls the balls.
import { FOOT, HEAD, isFree, nearestFree, POCKETS, rack, rackNine, TABLE, type Ball, type Gift, type Roll } from './table';

export type Player = 0 | 1;
export const POWERS = ['heavy', 'again', 'look', 'hand', 'jinx'] as const;
export type Power = (typeof POWERS)[number];
/** In a row for a power, and how many can be held */
export const IN_A_ROW = 2, HELD = 2;

export interface Game {
  /** Nine-ball, where the balls are nobody's */
  nine?: true;
  balls: Ball[];
  turn: Player;
  /** Whose the low ones are, once a ball has gone in */
  low?: Player;
  /** The first shot of it */
  breaking: boolean;
  /** The white ball is theirs to put down anywhere */
  hand: boolean;
  /** Theirs that went in one after another */
  row: number;
  /** The pocket that gives a power, which moves once it has */
  gold: number;
  powers: [Power[], Power[]];
  /** Whose next shot is spoiled: a character is further off, and a person has no line to aim by */
  jinxed?: Player;
  over?: { winner: Player; /** Who did what it says */ by: Player; why: string };
}
export type Event =
  | { is: 'low'; by: Player }
  | { is: 'foul'; by: Player; why: string }
  | { is: 'power'; by: Player; power: Power; gold?: true }
  | { is: 'gold'; by: Player }
  /** They go again, and why: one went in, or the power says so */
  | { is: 'more'; why: 'in' | 'again' }
  | { is: 'over' };

const other = (p: Player): Player => (p ? 0 : 1);
export const newGame = (random: () => number, first: Player = 0, nine = false): Game => ({ ...(nine && { nine }), balls: (nine ? rackNine : rack)(random), turn: first, breaking: true, hand: false, row: 0, gold: Math.floor(random() * POCKETS.length), powers: [[], []] });
/** 0 for the low ones, 1 for the high ones */
export const kindOf = (n: number) => (n > 8 ? 1 : 0);
/** Which kind somebody has */
export const kindFor = ({ low }: Pick<Game, 'low'>, by: Player) => (low === undefined ? undefined : low === by ? 0 : 1);
const isWhole = (n: number) => n > 0 && n !== 8;
/** The lowest ball on the table, which has to be hit first at nine-ball */
export const lowestOf = (balls: readonly Ball[]) => balls.find(b => b.n && !b.in)?.n;
type Seen = Pick<Game, 'low' | 'balls' | 'nine'>;
export const leftFor = (game: Seen, by: Player) => {
  if (game.nine) return game.balls.filter(b => b.n && !b.in);
  const kind = kindFor(game, by);
  return game.balls.filter(b => !b.in && isWhole(b.n) && kindOf(b.n) === kind);
};
/** What they may hit first: any but the 8 to begin with, their own, and then the 8 */
export const mayHit = (game: Seen, by: Player, n: number) => {
  if (game.nine) return n === lowestOf(game.balls);
  const kind = kindFor(game, by);
  if (kind === undefined) return isWhole(n);
  return leftFor(game, by).length ? isWhole(n) && kindOf(n) === kind : n === 8;
};
export const giftOf = (power?: Power): Gift => (power === 'heavy' ? { weight: 3.2 } : {});

/** What a shot that has come to rest means */
export const settle = (was: Game, { balls, first, potted, into }: Pick<Roll, 'balls' | 'first' | 'potted' | 'into'>, random: () => number, power?: Power): { game: Game; events: Event[] } => {
  const by = was.turn, events: Event[] = [], game: Game = { ...was, balls: balls.map(b => ({ ...b })), breaking: false, hand: false, powers: [[...was.powers[0]], [...was.powers[1]]] };
  if (power) game.powers[by].splice(game.powers[by].indexOf(power), 1);
  if (was.jinxed === by) delete game.jinxed;
  if (power === 'jinx') game.jinxed = other(by);
  const white = potted.includes(0), wasOn8 = !was.nine && kindFor(was, by) !== undefined && !leftFor(was, by).length;
  const foul = white ? 'The white ball went in' : first === undefined ? 'It hit nothing' : !mayHit(was, by, first) ? (was.nine ? `The ${lowestOf(was.balls)} comes first` : first === 8 ? 'The 8 comes last' : 'That was theirs') : undefined;
  /** Back on its spot, or as near as there is room */
  const back = (n: number) => {
    const one = game.balls[n], spot = [0, 12, 24, 36, -12, -24].map(dx => ({ x: FOOT.x + dx, y: FOOT.y })).find(p => isFree(game.balls.filter(b => b.n), p.x, p.y)) ?? { x: TABLE.w / 2, y: TABLE.h / 2 };
    delete one.in;
    Object.assign(one, spot);
  };
  if (was.nine && potted.includes(9)) {
    if (!foul) {
      game.over = { winner: by, by, why: 'sank the 9' };
      return { game, events: [{ is: 'over' }] };
    }
    back(9);
  }
  if (!was.nine && potted.includes(8)) {
    if (!was.breaking) {
      const won = wasOn8 && !foul;
      game.over = { winner: won ? by : other(by), by, why: won ? 'sank the 8' : white ? 'sank the white ball too' : wasOn8 ? 'hit the wrong ball first' : 'sank the 8 too soon' };
      return { game, events: [{ is: 'over' }] };
    }
    // Off the break it only goes back
    back(8);
  }
  const sunk = was.nine ? potted.filter(n => n && n !== 9) : potted.filter(isWhole);
  // The kind more went in of, and if it is as many of each, the first
  if (!was.nine && was.low === undefined && sunk.length) {
    const lows = sunk.filter(n => !kindOf(n)).length, low = lows * 2 === sunk.length ? !kindOf(sunk[0]) : lows * 2 > sunk.length;
    game.low = low ? by : other(by);
    events.push({ is: 'low', by: game.low });
  }
  const isMine = (n: number) => sunk.includes(n) && (was.nine || kindOf(n) === kindFor(game, by));
  const mine = sunk.filter(isMine).length, goes = !foul && mine > 0;
  if (foul) events.push({ is: 'foul', by, why: foul });
  game.row = goes ? was.row + mine : 0;
  const win = (gold?: true) => {
    if (game.powers[by].length >= HELD) return;
    const fresh = POWERS.filter(p => !game.powers[by].includes(p)), won = fresh[Math.floor(random() * fresh.length)];
    game.powers[by].push(won);
    events.push({ is: 'power', by, power: won, ...(gold && { gold }) });
  };
  if (goes && game.row >= IN_A_ROW) win();
  if (goes && potted.some((n, i) => isMine(n) && into[i] === was.gold)) {
    events.push({ is: 'gold', by });
    win(true);
    game.gold = (was.gold + 1 + Math.floor(random() * (POCKETS.length - 1))) % POCKETS.length;
  }
  if (white) {
    delete game.balls[0].in;
    Object.assign(game.balls[0], nearestFree(game.balls, HEAD.x, HEAD.y));
  }
  if (goes || power === 'again') {
    events.push({ is: 'more', why: goes ? 'in' : 'again' });
    // A second try begins where it lies, or from the hand if it went in
    game.hand = white;
  } else {
    game.turn = other(by);
    game.hand = !!foul;
  }
  return { game, events };
};
