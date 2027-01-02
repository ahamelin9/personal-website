// Chain Reaction's rules: a board of playing cards, each there twice. Play one
// from your hand, put a chip on its spot, and get five in a row, twice. Ten
// spots hide a surprise, and look like any other (Alex, 2027-01-02). A game comes out of one
// number, its seed, so one left part way is only that and its moves. Pure.

export const SIDE = 10, SPOTS = SIDE * SIDE, HAND = 7;
/** Chains to win, and chips in one */
export const GOAL = 2, LONG = 5;
/** Free for both: they count as anybody's chip */
export const CORNERS: readonly number[] = [0, SIDE - 1, SPOTS - SIDE, SPOTS - 1];
export const isCorner = (at: number) => CORNERS.includes(at);

/** A card is a number from 0 to 51, as Solitaire's are (cards.ts). The jacks aren't on the board: those with two eyes go anywhere, and those with one take a chip off */
const JACK = 10;
export const isJack = (card: number) => card % 13 === JACK;
export const isWild = (card: number) => isJack(card) && card >= 26;
export const isTake = (card: number) => isJack(card) && card < 26;
/** The wild card that a spot can hide */
export const WILD = 26 + JACK;

/** From the top left round the outside, and on round to the middle */
const WAY: readonly number[] = (() => {
  const way: number[] = [];
  for (let at = 0, by = 1; way.length < SPOTS; at += by) {
    way.push(at);
    const on = at + by, off = on < 0 || on >= SPOTS || (Math.abs(by) === 1 && Math.floor(on / SIDE) !== Math.floor(at / SIDE));
    if (off || way.includes(on)) by = by === 1 ? SIDE : by === SIDE ? -1 : by === -1 ? -SIDE : 1;
  }
  return way;
})();
/**
 * Ace to six (small) or seven to king (big) of a suit, one after another along the way: one pack round the outside, the other in the middle.
 * Picked by trying thousands for the least bunched up, and no card twice in a line of five. Whole suits in rows made lumps
 * that were hard to play round (Alex, 2027-01-02). Changing it ends every kept game.
 */
const RUNS = 'cDHSsdhCdCSshHcD', LOW = [0, 1, 2, 3, 4, 5], HIGH = [6, 7, 8, 9, 11, 12];
/** The card printed on each spot, -1 in the corners */
export const CARD_ON: readonly number[] = (() => {
  const on = Array<number>(SPOTS).fill(-1), cards = [...RUNS].flatMap(run => (run < 'a' ? HIGH : LOW).map(c => 'CDHS'.indexOf(run.toUpperCase()) * 13 + c));
  WAY.filter(at => !isCorner(at)).forEach((at, i) => { on[at] = cards[i]; });
  return on;
})();
const SPOTS_OF = Array.from({ length: 52 }, (_, card) => CARD_ON.flatMap((c, at) => (c === card ? [at] : [])));
export const spotsOf = (card: number): readonly number[] => SPOTS_OF[card];
/** The other spot with the same card on it */
export const twinOf = (at: number) => spotsOf(CARD_ON[at]).find(i => i !== at)!;

/** Every five in a row there could be, and those each spot is part of */
export const LINES: readonly (readonly number[])[] = Array.from({ length: SPOTS }, (_, i) => i).flatMap(at => [[1, 0], [0, 1], [1, 1], [-1, 1]].flatMap(([dx, dy]) => {
  const ex = (at % SIDE) + dx * (LONG - 1), ey = Math.floor(at / SIDE) + dy * (LONG - 1);
  return ex < 0 || ex >= SIDE || ey >= SIDE ? [] : [Array.from({ length: LONG }, (_, n) => at + n * (dx + dy * SIDE))];
}));
export const THROUGH = Array.from({ length: SPOTS }, (_, at) => LINES.filter(line => line.includes(at)));
export const TOUCHING = Array.from({ length: SPOTS }, (_, at) => Array.from({ length: SPOTS }, (_, i) => i).filter(i => i !== at && Math.abs((i % SIDE) - (at % SIDE)) < 2 && Math.abs(Math.floor(i / SIDE) - Math.floor(at / SIDE)) < 2));

/** What a spot can hide */
export const POWERS = ['again', 'twin', 'blast', 'flip', 'wild'] as const;
export type Power = (typeof POWERS)[number];
/** Two of each. About four of them are found in a game; with six, when nobody knew where they were, some games had none */
export const SURPRISED = POWERS.length * 2;

/**
 * What each opponent can do once a game, in their order, and you too with the one you bring once its owner has been beaten (Alex, 2027-01-02).
 * `cheeks`: new cards for all but the jacks. `copycat`: a chip on the twin of the spot they last put one on. `pocket`: a chip of theirs
 * off (a card out of their hand, even a jack, was worth nothing). Those three come on top of a turn. `bite`, one of their chips turned
 * over, and `wish`, a chip on any free spot, are the turn.
 */
export const SPECIALS = ['cheeks', 'copycat', 'pocket', 'bite', 'wish'] as const;
export type Special = (typeof SPECIALS)[number];
export type Brings = readonly [Special | undefined, Special | undefined];

/** 0 is the one who begins */
export type Player = 0 | 1;
export interface Table {
  /** Whose chip is on each spot: 1 for the first player's, -1 for the other's, 0 for none */
  chips: Int8Array;
  /** The same, for those that are part of a chain: they stay */
  chained: Int8Array;
  /** Where the surprises are, each as its place in POWERS and one more; 0 for none. It is gone once somebody lands there */
  hidden: Uint8Array;
  hands: [number[], number[]];
  /** What each can still do once */
  specials: [Special | undefined, Special | undefined];
  /** Where each last put a chip with a card, or -1 */
  lately: [number, number];
  pack: number[];
  spent: number[];
  turn: Player;
  /** A chip of theirs to turn over before the turn goes on */
  flipping: boolean;
  chains: [number[][], number[][]];
  /** For shuffling what was spent */
  seed: number;
}
export type Move =
  | { is: 'put'; card: number; at: number }
  | { is: 'take'; card: number; at: number }
  /** A card with both its spots covered, for another one. It isn't a turn */
  | { is: 'swap'; card: number }
  | { is: 'flip'; at: number }
  | { is: 'pass' }
  /** `at`: the chip of theirs it is done to, or where one goes */
  | { is: 'special'; at?: number };

/** What came of a move, one thing after another, to show */
export type Happening =
  | { is: 'played'; by: Player; card: number; slot: number; at?: number }
  | { is: 'chip'; by: Player; at: number; from?: number }
  | { is: 'off'; by: Player; at: number }
  /** `instead`: what was hidden would have done nothing, so it is another turn */
  | { is: 'power'; by: Player; at: number; power: Power; instead?: boolean }
  | { is: 'blast'; by: Player; at: number; off: number[] }
  | { is: 'flipped'; by: Player; at: number }
  | { is: 'chain'; by: Player; line: readonly number[] }
  | { is: 'special'; by: Player; special: Special }
  | { is: 'drew'; by: Player; card: number; slot: number; wild?: boolean };

/** Mixed-up numbers from 0 to 1, the same ones for the same seed */
export const dice = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const shuffled = <T>(list: readonly T[], chance: () => number) => {
  const left = [...list], order: T[] = [];
  while (left.length) order.push(left.splice(Math.floor(chance() * left.length), 1)[0]);
  return order;
};

const hide = (chance: () => number) => {
  const hidden = new Uint8Array(SPOTS), powers = shuffled([...POWERS, ...POWERS], chance);
  for (let i = 0; i < SURPRISED; i++) {
    // As many in either half, and no two side by side while there is room
    const free = Array.from({ length: SPOTS / 2 }, (_, n) => n + (i % 2) * (SPOTS / 2)).filter(at => !isCorner(at) && !hidden[at]), apart = free.filter(at => !TOUCHING[at].some(n => hidden[n])), can = apart.length ? apart : free;
    hidden[can[Math.floor(chance() * can.length)]] = POWERS.indexOf(powers[i]) + 1;
  }
  return hidden;
};
export const deal = (seed: number, brings: Brings = [undefined, undefined]): Table => {
  const chance = dice(seed), pack = shuffled(Array.from({ length: 104 }, (_, i) => i % 52), chance), hands: [number[], number[]] = [pack.splice(0, HAND), pack.splice(0, HAND)];
  return { chips: new Int8Array(SPOTS), chained: new Int8Array(SPOTS), hidden: hide(chance), hands, specials: [...brings], lately: [-1, -1], pack, spent: [], turn: 0, flipping: false, chains: [[], []], seed };
};

export const signOf = (player: Player) => (player ? -1 : 1);
export const isFree = ({ chips }: Table, at: number) => !chips[at] && !isCorner(at);
/** A chip of the other side's that isn't in a chain */
export const isLoose = ({ chips, chained }: Table, at: number, by: Player) => chips[at] === -signOf(by) && !chained[at];
/** Both its spots are covered, so it can only be swapped */
export const isDead = (table: Table, card: number) => !isJack(card) && !spotsOf(card).some(at => isFree(table, at));
/** Every chip of theirs that could be taken, or turned over */
export const looseOf = (table: Table) => CARD_ON.flatMap((_, at) => (isLoose(table, at, table.turn) ? [at] : []));
/** Where a card could go: a free spot, or for a jack with one eye a chip to take off */
export const targetsOf = (table: Table, card: number): number[] => {
  if (isTake(card)) return looseOf(table);
  return (isJack(card) ? CARD_ON.map((_, at) => at) : spotsOf(card)).filter(at => isFree(table, at));
};

export interface Ended { winner?: Player; why: string }
export const ended = (table: Table): Ended | undefined => {
  const winner = table.chains.findIndex(c => c.length >= GOAL);
  if (winner >= 0) return { winner: winner as Player, why: 'Two chains of five' };
  return table.chips.every((chip, at) => chip || isCorner(at)) ? { why: 'The board is full' } : undefined;
};

/** Every way to do what they can do once */
const specialsOf = (table: Table): Move[] => {
  const { turn, specials, lately } = table, all = (spots: readonly number[]) => spots.map((at): Move => ({ is: 'special', at })), other = lately[turn ? 0 : 1];
  switch (specials[turn]) {
    case 'cheeks': return [{ is: 'special' }];
    case 'copycat': return other >= 0 && isFree(table, twinOf(other)) ? all([twinOf(other)]) : [];
    case 'pocket':
    case 'bite': return all(looseOf(table));
    case 'wish': return all(targetsOf(table, WILD));
    default: return [];
  }
};
export const movesOf = (table: Table): Move[] => {
  if (ended(table)) return [];
  if (table.flipping) return looseOf(table).map(at => ({ is: 'flip', at }));
  const moves = [...new Set(table.hands[table.turn])].flatMap((card): Move[] => {
    const at = targetsOf(table, card);
    return isDead(table, card) ? [{ is: 'swap', card }] : at.map(at => ({ is: isTake(card) ? 'take' : 'put', card, at }));
  });
  return [...(moves.length ? moves : [{ is: 'pass' } as const]), ...specialsOf(table)];
};

/** Where one more chip would give the one whose turn it isn't a chain */
export const threats = (table: Table) => {
  const sign = -signOf(table.turn);
  return [...new Set(LINES.flatMap(line => {
    const open = line.filter(i => !isCorner(i) && table.chips[i] !== sign);
    return open.length === 1 && !table.chips[open[0]] && line.filter(i => table.chained[i] === sign).length < 2 ? open : [];
  }))];
};

/** The chains a chip at `at` makes. One may cross or carry on from another by a single chip, no more */
const linked = (table: Table, at: number, by: Player) => {
  const sign = signOf(by), found: (readonly number[])[] = [];
  const old = (line: readonly number[]) => line.filter(i => table.chained[i] === sign && !isCorner(i)).length;
  for (;;) {
    const best = THROUGH[at].filter(line => line.every(i => isCorner(i) || table.chips[i] === sign) && old(line) < 2).sort((a, b) => old(a) - old(b))[0];
    if (!best) return found;
    for (const i of best) if (!isCorner(i)) table.chained[i] = sign;
    table.chains[by].push([...best]);
    found.push(best);
  }
};

/** A new table with that move made on it, and what came of it. The move has to be one of `movesOf` */
export const play = (before: Table, move: Move): { table: Table; happened: Happening[] } => {
  const by = before.turn, sign = signOf(by), happened: Happening[] = [];
  const table: Table = {
    ...before, chips: before.chips.slice(), chained: before.chained.slice(), hidden: before.hidden.slice(), hands: [[...before.hands[0]], [...before.hands[1]]],
    specials: [...before.specials], lately: [...before.lately],
    pack: [...before.pack], spent: [...before.spent], chains: [[...before.chains[0]], [...before.chains[1]]]
  };
  const hand = table.hands[by];
  const link = (at: number) => happened.push(...linked(table, at, by).map((line): Happening => ({ is: 'chain', by, line })));
  const put = (at: number, from?: number) => {
    table.chips[at] = sign;
    happened.push({ is: 'chip', by, at, from });
    link(at);
  };
  const flip = (at: number) => {
    table.chips[at] = sign;
    happened.push({ is: 'flipped', by, at });
    link(at);
  };
  const draw = (slot: number, wild?: boolean) => {
    if (!wild && !table.pack.length) {
      table.seed = (table.seed * 31 + 7) | 0;
      table.pack = shuffled(table.spent, dice(table.seed));
      table.spent = [];
    }
    const card = wild ? WILD : table.pack.pop();
    if (card === undefined) {
      hand.splice(slot, 1);
      return;
    }
    hand[slot] = card;
    happened.push({ is: 'drew', by, card, slot, wild });
  };
  const over = () => table.chains[by].length >= GOAL;
  const pass = () => { table.turn = by ? 0 : 1; };

  if (move.is === 'pass') {
    pass();
    return { table, happened };
  }
  if (move.is === 'flip') {
    table.flipping = false;
    flip(move.at);
    if (!over()) pass();
    return { table, happened };
  }
  if (move.is === 'special') {
    const special = table.specials[by]!, { at } = move;
    table.specials[by] = undefined;
    happened.push({ is: 'special', by, special });
    if (special === 'cheeks') hand.forEach((card, slot) => {
      if (isJack(card)) return;
      table.spent.push(card);
      draw(slot);
    });
    else if (special === 'pocket') {
      table.chips[at!] = 0;
      happened.push({ is: 'off', by, at: at! });
    } else if (special === 'copycat') put(at!, table.lately[by ? 0 : 1]);
    else if (special === 'bite') flip(at!);
    else put(at!);
    if ((special === 'bite' || special === 'wish') && !over()) pass();
    return { table, happened };
  }
  const { card } = move, slot = hand.indexOf(card), at = move.is === 'swap' ? undefined : move.at;
  table.spent.push(card);
  happened.push({ is: 'played', by, card, slot, at });
  if (at === undefined) {
    draw(slot);
    return { table, happened };
  }
  let again = false, wild = false;
  if (move.is === 'take') {
    table.chips[at] = 0;
    happened.push({ is: 'off', by, at });
  } else {
    const power = table.hidden[at] ? POWERS[table.hidden[at] - 1] : undefined;
    table.hidden[at] = 0;
    table.lately[by] = at;
    put(at);
    if (power && !over()) {
      const near = TOUCHING[at].filter(i => isLoose(table, i, by)), loose = looseOf(table), twin = twinOf(at);
      const nothing = (power === 'twin' && !isFree(table, twin)) || (power === 'blast' && !near.length) || (power === 'flip' && !loose.length);
      happened.push({ is: 'power', by, at, power, instead: nothing || undefined });
      if (nothing || power === 'again') again = true;
      else if (power === 'wild') wild = true;
      else if (power === 'blast') {
        for (const i of near) table.chips[i] = 0;
        happened.push({ is: 'blast', by, at, off: near });
      } else if (power === 'twin') {
        // Its own surprise, if it hides one too, is still there for whoever gets the spot back
        put(twin, at);
      } else if (loose.length === 1) flip(loose[0]);
      else table.flipping = true;
    }
  }
  if (!over()) draw(slot, wild);
  if (!over() && !again && !table.flipping) pass();
  return { table, happened };
};

const KINDS = ['put', 'take', 'swap', 'flip', 'pass', 'special'] as const;
/** A move as a number, to keep it */
export const codeOf = (move: Move) => KINDS.indexOf(move.is) * 10000 + ('card' in move ? move.card * 100 : 0) + (('at' in move && move.at) || 0);
/** Plays the moves of a kept game again. Undefined if any of them couldn't be made */
export const replay = (seed: number, codes: readonly number[], brings?: Brings) => {
  let table = deal(seed, brings);
  for (const code of codes) {
    const move = movesOf(table).find(m => codeOf(m) === code);
    if (!move) return undefined;
    ({ table } = play(table, move));
  }
  return table;
};
