import { afterEach, describe, expect, it, vi } from 'vitest';
import { RUNGS } from '../cast';
import type { Pen } from '../pen';
import { createDisk, GONE } from '../program';
import { packDisk, unpackDisk } from '../save';
import type { SoundName } from '../sounds';
import { choose, SHARP, WITS } from './brain';
import { createChain } from './chain';
import { broughtOf, cardDots, CHIPS, DECKS, DOTS, isWon, theirChip } from './looks';
import { CARD_ON, codeOf, CORNERS, deal, dice, ended, SURPRISED, HAND, isCorner, isDead, isJack, LINES, movesOf, play, POWERS, replay, SPECIALS, SPOTS, spotsOf, targetsOf, threats, TOUCHING, twinOf, WILD, type Brings, type Happening, type Move, type Power, type Special, type Table } from './rules';

const bare = (more: Partial<Table> = {}): Table => ({ ...deal(1), hidden: new Uint8Array(SPOTS), ...more });
/** Chips by where they are: 1 the first player's, -1 the other's */
const chips = (mine: number[], theirs: number[] = []) => {
  const all = new Int8Array(SPOTS);
  for (const at of mine) all[at] = 1;
  for (const at of theirs) all[at] = -1;
  return all;
};
/** Plays whatever card is printed there, whether or not it was in the hand */
const putOn = (table: Table, at: number) => {
  const hands: Table['hands'] = [[...table.hands[0]], [...table.hands[1]]];
  hands[table.turn][0] = CARD_ON[at];
  return play({ ...table, hands }, { is: 'put', card: CARD_ON[at], at });
};
const kinds = (happened: Happening[]) => happened.map(h => h.is);
const hiding = (power: Power, at: number) => {
  const hidden = new Uint8Array(SPOTS);
  hidden[at] = POWERS.indexOf(power) + 1;
  return hidden;
};

describe('the board and the deal', () => {
  it('has every card but the jacks twice, and free corners', () => {
    expect(CORNERS.map(at => CARD_ON[at])).toEqual([-1, -1, -1, -1]);
    for (let card = 0; card < 52; card++) {
      expect(spotsOf(card).length, `${card}`).toBe(isJack(card) ? 0 : 2);
      if (!isJack(card)) expect(spotsOf(card).map(twinOf)).toEqual([...spotsOf(card)].reverse());
    }
    expect(LINES).toHaveLength(192);
  });
  it('is not bunched up: no card twice in a line of five, and few neighbours of its own suit', () => {
    for (const line of LINES) {
      const cards = line.map(at => CARD_ON[at]).filter(card => card >= 0);
      expect(new Set(cards).size, `${line}`).toBe(cards.length);
    }
    const suit = (at: number) => Math.floor(CARD_ON[at] / 13), beside = CARD_ON.map((_, at) => (isCorner(at) ? 0 : TOUCHING[at].filter(n => !isCorner(n) && suit(n) === suit(at)).length));
    // Whole suits in rows had four
    expect(beside.reduce((a, b) => a + b, 0) / 96).toBeLessThan(2.1);
    for (let card = 0; card < 52; card++) if (!isJack(card)) expect(TOUCHING[spotsOf(card)[0]]).not.toContain(spotsOf(card)[1]);
  });
  it('deals seven each from two packs, the same for the same seed, with every surprise hidden', () => {
    for (let seed = 1; seed < 40; seed++) {
      const table = deal(seed), all = [...table.hands.flat(), ...table.pack], where = [...table.hidden].flatMap((h, at) => (h ? [at] : []));
      expect(table.hands.map(h => h.length)).toEqual([HAND, HAND]);
      expect(Array.from({ length: 52 }, (_, c) => all.filter(card => card === c).length)).toEqual(Array(52).fill(2));
      expect(where).toHaveLength(SURPRISED);
      expect(new Set(where.map(at => table.hidden[at])).size).toBe(POWERS.length);
      for (const at of where) expect(isCorner(at) || TOUCHING[at].some(n => table.hidden[n])).toBe(false);
      expect(deal(seed)).toEqual(table);
    }
    expect(deal(1).hands).not.toEqual(deal(2).hands);
  });
});

describe('a chain', () => {
  it('is five in a row any way, or four and a corner', () => {
    for (const [line, last] of [[[11, 12, 13, 14], 15], [[11, 21, 31, 41], 51], [[22, 33, 44, 55], 66], [[28, 37, 46, 55], 64], [[1, 2, 3], 4]] as const) {
      const { table, happened } = putOn(bare({ chips: chips([...line]) }), last);
      expect(table.chains[0], `${line}`).toHaveLength(1);
      expect(kinds(happened)).toEqual(['played', 'chip', 'chain', 'drew']);
    }
    expect(putOn(bare({ chips: chips([11, 12, 13]) }), 14).table.chains[0]).toHaveLength(0);
    expect(putOn(bare({ chips: chips([11, 12, 13, 14]) }), 16).table.chains[0]).toHaveLength(0);
  });
  it('shares one chip with another at the most', () => {
    const one = putOn(bare({ chips: chips([21, 22, 23, 24]) }), 25).table;
    // A sixth on the end isn't another
    const six = putOn({ ...one, turn: 0 }, 26).table;
    expect(six.chains[0]).toHaveLength(1);
    // But a ninth is, from the fifth on, and so is one that crosses it
    const nine = putOn({ ...one, turn: 0, chips: chips([21, 22, 23, 24, 25, 26, 27, 28]) }, 29).table;
    expect(nine.chains[0]).toHaveLength(2);
    const cross = putOn({ ...one, turn: 0, chips: chips([21, 22, 23, 24, 25, 33, 43, 53]) }, 63).table;
    expect(ended(cross)).toEqual({ winner: 0, why: 'Two chains of five' });
    expect(movesOf(cross)).toEqual([]);
  });
  it('can come twice from one chip, which wins', () => {
    const { table, happened } = putOn(bare({ chips: chips([41, 42, 43, 44, 15, 25, 35, 55]) }), 45);
    expect(kinds(happened)).toEqual(['played', 'chip', 'chain', 'chain']);
    expect(ended(table)?.winner).toBe(0);
  });
  it('stays: no jack takes from it', () => {
    const { table } = putOn(bare({ chips: chips([21, 22, 23, 24, 71]) }), 25);
    const hands: Table['hands'] = [table.hands[0], [10, ...table.hands[1].slice(1)]];
    expect(targetsOf({ ...table, hands }, 10)).toEqual([71]);
  });
});

describe('the cards', () => {
  it('go on their own spots, and the jacks anywhere or on a chip of theirs', () => {
    const table = bare({ chips: chips([11], [12, 13]) });
    expect(targetsOf(table, CARD_ON[11])).toEqual([twinOf(11)]);
    expect(targetsOf(table, WILD)).toHaveLength(SPOTS - 4 - 3);
    expect(targetsOf(table, 10)).toEqual([12, 13]);
    const taken = play({ ...table, hands: [[10, 1, 2, 3, 4, 5, 6], table.hands[1]] }, { is: 'take', card: 10, at: 12 });
    expect(kinds(taken.happened)).toEqual(['played', 'off', 'drew']);
    expect(taken.table.chips[12]).toBe(0);
  });
  it('are swapped when both spots are covered, which is no turn', () => {
    const card = CARD_ON[11], table = bare({ chips: chips([11], [twinOf(11)]) });
    table.hands[0] = [card, 1, 2, 3, 4, 5, 6];
    expect(isDead(table, card)).toBe(true);
    expect(movesOf(table).filter(m => 'card' in m && m.card === card)).toEqual([{ is: 'swap', card }]);
    const { table: after } = play(table, { is: 'swap', card });
    expect([after.turn, after.hands[0].length, after.hands[0][0] === table.pack.at(-1)]).toEqual([0, HAND, true]);
  });
  it('are shuffled again when they run out', () => {
    const { table } = putOn(bare({ pack: [], spent: [1, 2, 3, 4] }), 11);
    expect(table.pack).toHaveLength(4);
    expect(table.hands[0]).toHaveLength(HAND);
    expect(table.spent).toEqual([]);
  });
});

describe('what a spot can hide', () => {
  const land = (power: Power, theirs: number[], mine: number[] = []) => putOn(bare({ hidden: hiding(power, 44), chips: chips(mine, theirs) }), 44);
  it('gives another turn', () => {
    const { table } = land('again', []);
    expect([table.turn, table.hidden[44], table.hands[0].length]).toEqual([0, 0, HAND]);
  });
  it('puts a chip on the other spot of that card', () => {
    const { table } = land('twin', []);
    expect([table.chips[44], table.chips[twinOf(44)], table.turn]).toEqual([1, 1, 1]);
  });
  it('knocks off every chip of theirs beside it, and no others', () => {
    const { table, happened } = land('blast', [43, 54, 46], [34]);
    expect([43, 54, 46, 34].map(at => table.chips[at])).toEqual([0, 0, -1, 1]);
    expect(happened.find(h => h.is === 'blast')).toMatchObject({ off: [43, 54] });
  });
  it('turns one of theirs over: the one chosen, if there are more', () => {
    expect(land('flip', [12]).table).toMatchObject({ turn: 1, flipping: false });
    expect(land('flip', [12]).table.chips[12]).toBe(1);
    const { table } = land('flip', [12, 13]);
    expect([table.turn, movesOf(table)]).toEqual([0, [{ is: 'flip', at: 12 }, { is: 'flip', at: 13 }]]);
    const { table: after } = play(table, { is: 'flip', at: 13 });
    expect([after.turn, after.chips[13], after.flipping]).toEqual([1, 1, false]);
  });
  it('gives a wild card', () => { expect(land('wild', []).table.hands[0][0]).toBe(WILD); });
  it('is another turn when it would do nothing', () => {
    for (const power of ['blast', 'flip'] as const) {
      const { table, happened } = land(power, []);
      expect([table.turn, table.flipping]).toEqual([0, false]);
      expect(happened.find(h => h.is === 'power')).toMatchObject({ power, instead: true });
    }
    expect(land('twin', [twinOf(44)]).table.turn).toBe(0);
  });
});

describe('what can be done once a game', () => {
  const having = (special: Special, more: Partial<Table> = {}) => bare({ specials: [special, undefined], ...more });
  const ways = (table: Table) => movesOf(table).filter(m => m.is === 'special');
  const once = (table: Table, at?: number) => {
    const { table: after, happened } = play(table, ways(table).find(m => m.is === 'special' && m.at === at)!);
    expect([after.specials[0], ways({ ...after, turn: 0 })]).toEqual([undefined, []]);
    expect(happened[0].is).toBe('special');
    return after;
  };
  it('cheeks: new cards for all but the jacks, and then a turn', () => {
    const before = having('cheeks');
    before.hands[0] = [WILD, 1, 2, 3, 4, 5, 6];
    const after = once(before);
    expect([after.hands[0].length, after.hands[0][0], after.turn, after.pack.length]).toEqual([HAND, WILD, 0, before.pack.length - 6]);
    expect(after.spent.sort()).toEqual([1, 2, 3, 4, 5, 6]);
  });
  it('copycat: a chip on the twin of their last, and then a turn', () => {
    const table = having('copycat', { chips: chips([], [44]), lately: [-1, 44] }), after = once(table, twinOf(44));
    expect([after.chips[twinOf(44)], after.turn]).toEqual([1, 0]);
    expect(ways(having('copycat'))).toEqual([]);
    expect(ways({ ...table, chips: chips([twinOf(44)], [44]) })).toEqual([]);
  });
  it('pocket: a chip of theirs off, but none of a chain, and then a turn', () => {
    const after = once(having('pocket', { chips: chips([1], [44, 50]), chained: chips([], [50]) }), 44);
    expect([after.chips[44], after.chips[50], after.turn]).toEqual([0, -1, 0]);
  });
  it('bite and wish: a chip turned over, or one anywhere, as the turn', () => {
    const bitten = once(having('bite', { chips: chips([], [44]) }), 44), wished = once(having('wish', { chips: chips([40, 41, 42, 43], [45]) }), 39);
    expect([bitten.chips[44], bitten.turn]).toEqual([1, 1]);
    expect([wished.chips[39], wished.turn]).toEqual([1, 1]);
    expect(ways(having('wish', { chips: chips([44]) }))).toHaveLength(SPOTS - 4 - 1);
  });
  it('can finish the game, and is kept with it', () => {
    const last = having('wish', { chips: chips([40, 41, 42, 43]), chains: [[[0]], []] });
    expect(ended(once(last, 44))).toMatchObject({ winner: 0 });
    for (const [i, special] of SPECIALS.entries()) for (let seed = 1; seed < 9; seed++) {
      const brings: Brings = [special, SPECIALS[(i + 2) % 5]], chance = dice(seed), codes: number[] = [];
      let table = deal(seed, brings);
      while (!ended(table) && codes.length < 400) {
        const move = choose(table, { ...WITS[4], keen: 1 }, chance);
        expect(movesOf(table)).toContainEqual(move);
        codes.push(codeOf(move));
        ({ table } = play(table, move));
      }
      expect(replay(seed, codes, brings)).toEqual(table);
    }
  });
  it('is never told by a hint', () => {
    for (let seed = 1; seed < 20; seed++) expect(choose(deal(seed, ['wish', 'wish']), SHARP).is).not.toBe('special');
  });
});

describe('the opponents', () => {
  const game = (seed: number, wits: readonly [typeof SHARP, typeof SHARP]) => {
    const chance = dice(seed * 7919), codes: number[] = [];
    let table = deal(seed);
    while (!ended(table) && codes.length < 400) {
      const move = choose(table, wits[table.turn], chance);
      expect(movesOf(table)).toContainEqual(move);
      codes.push(codeOf(move));
      ({ table } = play(table, move));
      // Nobody is ever short of a card, and no chip is on a corner
      expect(table.hands.map(h => h.length)).toEqual([HAND, HAND]);
      expect(CORNERS.every(at => !table.chips[at])).toBe(true);
    }
    return { table, codes };
  };
  it('play only what the rules allow, to an end, and it plays again the same from its moves', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const { table, codes } = game(seed, [WITS[seed % 5], WITS[(seed * 3) % 5]]);
      expect(ended(table), `${seed}`).toBeDefined();
      expect(replay(seed, codes)).toEqual(table);
    }
    expect(replay(1, [99999])).toBeUndefined();
  });
  it('finish a chain, or stop one of yours, when they see it', () => {
    const at = (move: Move) => ('at' in move ? move.at : -1), hand = [CARD_ON[25], 1, 2, 3, 4, 5, 6];
    const make = bare({ chips: chips([21, 22, 23, 24], [71, 72, 73]), hands: [hand, hand] });
    expect(at(choose(make, SHARP))).toBe(25);
    expect(at(choose(bare({ chips: chips([], [21, 22, 23, 24]), hands: [hand, hand] }), SHARP))).toBe(25);
  });
  it("don't know where a surprise is, and nor does a hint", () => {
    for (let seed = 1; seed < 30; seed++) {
      const table = deal(seed);
      for (const wits of WITS) expect(choose(table, wits, dice(seed))).toEqual(choose({ ...table, hidden: new Uint8Array(SPOTS) }, wits, dice(seed)));
    }
  });
  it('warns where one more would give the other side a chain, and nowhere else', () => {
    const at = (mine: number[], theirs: number[], more: Partial<Table> = {}) => threats(bare({ chips: chips(mine, theirs), ...more }));
    expect(at([], [21, 22, 23, 24]).sort()).toEqual([20, 25]);
    expect(at([20], [21, 22, 23, 24])).toEqual([25]);
    expect(at([], [1, 2, 3])).toEqual([4]);
    expect([...at([21, 22, 23, 24], []), ...at([], [21, 22, 23])]).toEqual([]);
    // A chain already: only one chip of it may be in another
    expect(at([], [20, 21, 22, 23, 24], { chained: chips([], [20, 21, 22, 23, 24]) })).toEqual([]);
  });
  it('get better one by one', () => {
    // Far enough apart for luck not to decide it
    const wins = (low: number, high: number) => Array.from({ length: 60 }, (_, i) => {
      // Each begins as often
      const first = i % 2, { table } = game(i + 1, first ? [WITS[low], WITS[high]] : [WITS[high], WITS[low]]), { winner } = ended(table)!;
      return winner === undefined ? 0.5 : Number(winner === (first ? 1 : 0));
    }).reduce<number>((a, b) => a + b, 0);
    expect(wins(0, 2)).toBeGreaterThan(35);
    expect(wins(2, 4)).toBeGreaterThan(30);
    expect(wins(0, 4)).toBeGreaterThan(40);
  });
});


describe('at the table', () => {
  const open = (disk = createDisk(), finger = false) => {
    const heard: SoundName[] = [], written: string[] = [], faces: Uint8Array[] = [];
    const game = createChain({ disk, held: new Set(), play: s => heard.push(s), finger, pick: () => {} });
    const tap = (x: number, y: number) => { for (const kind of ['down', 'up'] as const) game.pointer!(kind, x, y, false); };
    const run = (seconds: number) => { for (let t = 0; t < seconds; t += 1 / 30) game.step!(1 / 30); };
    const look = () => {
      written.length = faces.length = 0;
      const pen: Pen = {
        rect: () => {}, frame: () => {}, box: () => {}, sprite: () => {}, text: t => written.push(t), middle: t => written.push(t), button: t => written.push(t),
        picture: dots => faces.push(dots), within: (_x, _y, _w, _h, draw) => draw(pen)
      };
      game.draw(pen);
      return written;
    };
    /** Plays a whole game against somebody, by the hints */
    const through = () => {
      for (let n = 0; n < 400 && !look().includes('Game over'); n++) {
        game.key!('h');
        game.key!('Enter');
        run(6);
      }
      run(3);
    };
    return { disk, game, heard, tap, run, look, faces, through };
  };
  const on = (at: number): [number, number] => [2 + (at % 10) * 19 + 9, 2 + Math.floor(at / 10) * 16 + 7];
  const table = (disk: ReturnType<typeof createDisk>) => replay(disk.chain.left!.seed, disk.chain.left!.moves, [0, 1].map(i => disk.chain.left!.brings?.[i] ?? undefined) as unknown as Brings)!;
  /** One whose first card isn't a jack */
  const dealt = (first = (card: number) => !isJack(card)) => Array.from({ length: 999 }, (_, n) => n).find(n => first(deal(n).hands[0][0]))!;
  const seat = (seed: number, two = false) => {
    vi.spyOn(Math, 'random').mockReturnValue((seed + 0.5) / 1e9);
    const all = open();
    if (two) {
      all.game.key!('2');
      all.game.key!('Enter');
    } else all.game.levels!.start(1);
    vi.restoreAllMocks();
    all.run(6);
    return all;
  };
  afterEach(() => { vi.restoreAllMocks(); });

  it('explains itself before the first game, and not again', () => {
    const { game, look, tap } = open();
    game.key!('1');
    expect(look()).toContain('How to play');
    tap(129, 189);
    expect(look()).toContain('Your turn');
    game.key!('n');
    game.key!('1');
    expect(look()).toContain('Your turn');
  });
  it('takes a tap on a card and one on its spot, or a card dragged there', () => {
    const seed = dealt(), card = deal(seed).hands[0][0], at = spotsOf(card)[0];
    const tapped = seat(seed);
    tapped.tap(14, 185);
    tapped.tap(...on(at));
    expect(tapped.disk.chain.left!.moves).toEqual([codeOf({ is: 'put', card, at })]);
    const { game, disk } = seat(seed);
    game.pointer!('down', 14, 185, false);
    game.pointer!('move', 60, 90, false);
    game.pointer!('up', ...on(at), false);
    expect(disk.chain.left!.moves).toHaveLength(1);
  });
  it('plays nothing for a press that was given up, or beside the board', () => {
    const { game, disk, tap } = seat(dealt());
    tap(14, 185);
    game.pointer!('down', ...on(spotsOf(deal(dealt()).hands[0][0])[0]), false);
    game.pointer!('up', GONE, GONE, false);
    expect(disk.chain.left).toBeUndefined();
  });
  it('is answered, kept as it goes, and gone on with', () => {
    const { disk, game, run } = seat(dealt());
    game.key!('h');
    game.key!('Enter');
    run(12);
    expect(disk.chain.left!.moves.length).toBeGreaterThan(1);
    expect(table(disk).turn).toBe(0);
    const later = open(unpackDisk(packDisk(disk)));
    expect(later.look()).toContain('Go on with your game');
    later.game.key!('Enter');
    later.run(1);
    expect(later.look()).toContain('Your turn');
    expect(table(later.disk)).toEqual(table(disk));
  });
  it('says what each can do before the first card, and a tap passes it', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    const disk = createDisk();
    disk.bests.chain = [1];
    const { game, look, run, tap } = open(disk);
    game.levels!.start(2);
    run(0.5);
    expect(look()).toEqual(expect.arrayContaining(['Once a game', 'Parrot: Copycat', 'You: Full cheeks']));
    tap(100, 80);
    run(0.2);
    expect(look()).not.toContain('Once a game');
  });
  it('does what you brought with two taps, once', () => {
    const disk = createDisk();
    disk.bests.chain = [1];
    const { look, run, tap, game } = open(disk), before = () => table(disk).hands[0];
    game.levels!.start(1);
    run(6);
    tap(240, 130);
    expect(look()).toContain('Tap again');
    expect(disk.chain.left).toBeUndefined();
    tap(240, 130);
    run(4);
    expect(disk.chain.left!.moves).toEqual([codeOf({ is: 'special' })]);
    expect([before().length, table(disk).turn]).toEqual([HAND, 0]);
    expect(look()).toContain('Used');
    tap(240, 130);
    expect(look()).not.toContain('Tap again');
    const later = unpackDisk(packDisk(disk));
    expect(later.chain.left).toEqual(disk.chain.left);
  });
  it('brings the one picked, or else the best one won', () => {
    const disk = createDisk();
    expect(broughtOf(disk)).toBeUndefined();
    disk.bests.chain = [1, 1, 1];
    expect(broughtOf(disk)).toBe('pocket');
    disk.chain.knack = 'cheeks';
    expect([broughtOf(disk), broughtOf(unpackDisk(packDisk(disk)))]).toEqual(['cheeks', 'cheeks']);
    disk.chain.knack = 'wish';
    expect(broughtOf(disk)).toBe('pocket');
  });
  it('looks out for you against the first one only', () => {
    const warns = (level: number) => {
      const disk = createDisk(), all = open(disk), said = new Set<boolean>();
      vi.spyOn(Math, 'random').mockImplementation(dice(level));
      disk.bests.chain = [1, 1];
      all.game.levels!.start(level);
      all.run(6);
      for (let n = 0; n < 60 && !all.look().includes('Game over'); n++) {
        const t = disk.chain.left ? table(disk) : undefined;
        if (t && !t.turn && !t.flipping && threats(t).length) said.add(all.look().includes('Look out!'));
        // Anything at all, so that they get somewhere
        for (const key of ['1', 'Enter', 'Enter']) all.game.key!(key);
        all.run(8);
      }
      return [...said];
    };
    expect([warns(1), warns(2)]).toEqual([[true], [false]]);
  });
  it('does not offer to go on with one from before the board changed', () => {
    const disk = createDisk(), card = deal(5).hands[0].find(c => !isJack(c))!;
    disk.chain.left = { two: false, level: 1, seed: 5, moves: [codeOf({ is: 'put', card, at: spotsOf(card)[0] + 1 })] };
    expect(open(disk).look()).not.toContain('Go on with your game');
    expect(disk.chain.left).toBeUndefined();
  });
  it('hides each player\'s cards from the other', () => {
    const { look, faces, game, tap, run, disk } = seat(dealt(), true), back = cardDots(DECKS[0], 'back');
    const own = () => deal(dealt()).hands.map(h => h.some(card => faces.includes(cardDots(DECKS[0], card))));
    expect(look()).toContain('Show my cards');
    expect(own()).toEqual([false, false]);
    expect(faces.filter(f => f === back)).toHaveLength(HAND + 2);
    tap(97, 186);
    look();
    expect(own()[0]).toBe(true);
    game.key!('h');
    game.key!('Enter');
    run(6);
    if (!disk.chain.left || table(disk).turn === 0) return;
    expect(look()).toContain('Show my cards');
    expect(own()).toEqual([false, false]);
  });
  it('brings the cards and chip of whoever is beaten, once', () => {
    for (let seed = 1; seed < 30; seed++) {
      const { disk, game, look, through } = seat(seed);
      through();
      if (!disk.bests.chain[0]) continue;
      expect(look()).toEqual(expect.arrayContaining(['You won!', 'New: Snack cards', 'Next: the Parrot']));
      expect(disk.levels.chain.reached).toBe(2);
      expect(disk.chain.left).toBeUndefined();
      expect(DECKS.filter(d => isWon(disk, d)).map(d => d.id)).toEqual(['classic', 'snack']);
      game.levels!.start(1);
      return;
    }
    throw new Error('nobody won');
  });
});

describe('the decks and chips', () => {
  it('have four suits each, seven by seven, that can be read on their own paper', () => {
    for (const deck of DECKS) for (const { rows, ink } of deck.suits) {
      expect(rows.map(r => r.length), deck.id).toEqual(Array(7).fill(7));
      for (const dot of rows.join('')) expect(dot === '.' || dot in DOTS).toBe(true);
      expect(ink).not.toBe(deck.paper);
    }
    for (const { mark } of CHIPS) expect(mark!.map(r => r.length)).toEqual(Array(7).fill(7));
    expect(new Set(CHIPS.map(c => c.ink)).size).toBe(CHIPS.length);
  });
  it('are one of each for every opponent, who never plays with the chip you hold', () => {
    for (let level = 1; level <= RUNGS; level++) {
      expect([DECKS, CHIPS].map(all => all.filter(one => one.from === level).length)).toEqual([1, 1]);
      for (const { id } of CHIPS) expect(theirChip(level, id).id).not.toBe(id);
    }
  });
  it('are only kept if they were won, and never two alike', () => {
    const disk = createDisk();
    disk.chain = { deck: 'night', chips: ['lamp', 'lamp'] };
    expect(unpackDisk(packDisk(disk)).chain).toEqual(createDisk().chain);
    disk.bests.chain = [1, 1, 1, 1, 1];
    expect(unpackDisk(packDisk(disk)).chain).toEqual({ deck: 'night', chips: ['red', 'blue'] });
  });
});
