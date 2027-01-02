// Chain Reaction (Alex, 2027-01-01): cards in hand, chips on a board of cards,
// and two chains of five to win. The rules are in rules.ts, how the opponents
// choose in brain.ts, the decks and chips in looks.ts, and the two pages over
// it, its rules and its looks, in pages.ts. This is the table: the hand, whose turn it is,
// and everything that moves. A move is made at once, and then shown one thing after another.
import { CASTS, RUNGS } from '../cast';
import { createLevels, greyed, TICK } from '../levels';
import { createOpening, createTalker, drawCharacter, drawNext, drawParade, marches, opponentAt, opponentLevels, PARADE, type Choice } from '../opponents';
import type { Pen } from '../pen';
import type { Host, Program } from '../program';
import { line as stroke, disc } from '../shapes';
import { discSound, linkSound } from '../sounds';
import { choose, SHARP, WITS } from './brain';
import { BOARD, boardDots, broughtBy, broughtOf, CARD, cardDots, chipOf, deckOf, DOTS, drawChip, isWon, KNACKS, knackOf, SPOT, spotDots, SURPRISES, theirChip } from './looks';
import { createLooks, createRules } from './pages';
import { CARD_ON, codeOf, deal, ended, GOAL, HAND, isCorner, isDead, isTake, isWild, LONG, movesOf, play as makeMove, POWERS, replay, SIDE, signOf, targetsOf, threats, type Brings, type Ended, type Happening, type Move, type Player, type Power, type Special, type Table } from './rules';

const EDGE = 2, W = BOARD.w + EDGE * 2, PANEL = 64, TOP = BOARD.h + EDGE * 2, H = TOP + 38, side = W + 3, wide = PANEL - 6;
const HAND_AT = { x: 4, y: H - CARD.h - 2, gap: 27 }, PACK_AT = { x: W + PANEL / 2 - 12, y: 112 }, KNACK_AT = { x: side + 31, y: 113, w: 27, h: 32 };
const BOX_TOP = 46;

/** Seconds each thing takes to show */
const LONGS: Record<Happening['is'], number> = { played: 0.3, chip: 0.34, off: 0.5, power: 1.8, blast: 0.65, flipped: 0.5, chain: 1.25, drew: 0.22, special: 1.9 };
/** Who can do what once, before the cards are dealt */
const MEET = 3.2;
const SPARK = 0.45, LINK = 0.14;
/** How long they seem to think, and from a win to what it says */
const PAUSE = 0.6, PARTY = 1.9, REVEAL = 0.9;
/** How far beside a spot a press still means it, in dots: with two to choose from, and with many */
const NEAR = { finger: [20, 11], mouse: [5, 0] } as const;

interface Going { two: boolean; level: number; seed: number; made: number[]; table: Table; brings: Brings }
/** Something on its way: what happened, a spark that goes before a chip, or what is said before the first card */
interface Act { of: Happening | { is: 'spark'; from: number; at: number } | { is: 'meet' }; time: number; long: number }

const spotAt = (x: number, y: number) => {
  const i = Math.floor((x - EDGE) / SPOT.w), j = Math.floor((y - EDGE) / SPOT.h);
  return i < 0 || j < 0 || i >= SIDE || j >= SIDE ? undefined : j * SIDE + i;
};
const seat = (at: number) => ({ x: EDGE + (at % SIDE) * SPOT.w, y: EDGE + Math.floor(at / SIDE) * SPOT.h });
const middleOf = (at: number) => ({ x: seat(at).x + 9, y: seat(at).y + 7 });
const slotX = (slot: number) => HAND_AT.x + slot * HAND_AT.gap;
/** Falls, and bounces once */
const fall = (part: number) => (part < 0.7 ? 1 - (part / 0.7) ** 2 : 0.1 * Math.sin(((part - 0.7) / 0.3) * Math.PI));

export const createChain = ({ disk, play, finger, pick }: Host): Program => {
  const kept = disk.chain;
  // One that can't be played again, as the board has changed since, can't be gone on with
  const keptBrings = (): Brings => { const [a, b] = kept.left?.brings ?? []; return [(a ?? undefined) as Special | undefined, (b ?? undefined) as Special | undefined]; };
  if (kept.left && !replay(kept.left.seed, kept.left.moves, keptBrings())) delete kept.left;
  const levels = createLevels(disk, 'chain', W / 2, BOX_TOP + 67, pick);
  const opening = createOpening('Chain Reaction', levels, W / 2, BOX_TOP, () => !!kept.left);
  const talker = createTalker('chain', play);
  const rules = createRules(W + PANEL, H), looks = createLooks(disk, W + PANEL, H);

  let going: Going | undefined, over: Ended | undefined, page: 'rules' | 'looks' | undefined;
  /** What to go on to once the rules have been read */
  let after: (() => void) | undefined, toldRules = false;
  /** The table as it is seen: behind the one in play while anything is still on its way */
  let chips = new Int8Array(0), links: { by: Player; line: readonly number[] }[] = [], hand: (number | undefined)[] = [];
  /** Where the other one last put a chip, or took one from */
  let last: number | undefined;
  let acts: Act[] = [], banner: { power: Power; instead?: boolean; low: boolean } | undefined;
  /** Whose cards are at the foot, and, with two players, whether they are still face down */
  let viewer: Player = 0, covered = false;
  let picked: number | undefined, aim: number | undefined, hinted: number | undefined;
  /** A card held, or a press on the board */
  let hold: { kind: 'card'; x: number; y: number; moved: boolean; again: boolean } | { kind: 'board' } | undefined;
  /** What they can do once, picked up to be done */
  let armed = false;
  let pushed: string | undefined, shut = false, sinceMove = 0, sinceEnd = 0;
  /** What beating them brought, the first time */
  let brought: ReturnType<typeof broughtBy> | undefined;
  /** Games won by each since 2 players was chosen */
  let won: [number, number] = [0, 0];

  const deck = () => deckOf(kept.deck);
  const chipFor = (player: Player) => (!player ? chipOf(kept.chips[0]) : going?.two ? chipOf(kept.chips[1]) : theirChip(going?.level ?? 1, kept.chips[0]));
  const mine = () => !!going && !over && !acts.length && !covered && (going.two || going.table.turn === 0);
  const held = () => (picked === undefined ? undefined : hand[picked]);
  const targets = () => {
    if (!mine()) return [];
    if (going!.table.flipping) return movesOf(going!.table).flatMap(m => (m.is === 'flip' ? [m.at] : []));
    if (armed) return movesOf(going!.table).flatMap(m => (m.is === 'special' && m.at !== undefined ? [m.at] : []));
    const card = held();
    return card === undefined ? [] : targetsOf(going!.table, card);
  };

  /** Against the first one only: after that they know what to look for (Alex) */
  const warned = () => (mine() && !going!.two && going!.level === 1 ? threats(going!.table) : []);
  /** Surprises nobody found, turned up once it is over */
  const missed = () => [...going!.table.hidden].flatMap((is, at) => (is && !going!.table.chips[at] ? [at] : []));
  /** What the one at the foot can still do, now */
  const knack = () => (going ? going.table.specials[viewer] : undefined);
  const able = () => mine() && !going!.table.flipping && movesOf(going!.table).some(m => m.is === 'special');

  const settle = () => {
    const { table, two } = going!;
    chips = table.chips.slice();
    links = ([0, 1] as const).flatMap(by => table.chains[by].map(line => ({ by, line })));
    const turned = two && table.turn !== viewer;
    viewer = two ? table.turn : 0;
    if (turned) covered = true;
    hand = [...table.hands[viewer]];
    sinceMove = 0;
  };
  const clear = () => {
    acts = [];
    last = banner = over = picked = aim = hinted = hold = brought = undefined;
    shut = armed = false;
    sinceEnd = 0;
  };
  const store = () => {
    if (going?.made.length && !ended(going.table)) kept.left = { two: going.two, level: going.level, seed: going.seed, moves: going.made, ...(going.brings.some(Boolean) ? { brings: going.brings.map(id => id ?? null) } : {}) };
    else delete kept.left;
  };
  const sit = (now: Going) => {
    clear();
    going = now;
    viewer = now.two ? now.table.turn : 0;
    covered = now.two;
    settle();
    if (now.two) play('versus');
    else talker.say(now.level);
  };
  const begin = (two: boolean, level: number) => {
    const seed = Math.floor(Math.random() * 1e9), yours = broughtOf(disk), brings: Brings = [yours, two ? yours : knackOf(level)];
    sit({ two, level, seed, made: [], table: deal(seed, brings), brings });
    // Dealt one after another
    hand = Array<undefined>(HAND).fill(undefined);
    acts = [...(brings[1] ? [{ of: { is: 'meet' as const }, time: 0, long: MEET }] : []), ...going!.table.hands[viewer].map((card, slot): Act => ({ of: { is: 'drew', by: viewer, card, slot }, time: 0, long: 0.1 }))];
    store();
  };
  const goOn = () => {
    const left = kept.left, brings = keptBrings(), table = left && replay(left.seed, left.moves, brings);
    if (!table || ended(table)) {
      delete kept.left;
      return;
    }
    const level = Math.min(RUNGS, left.level);
    // Beating the one it was begun against is what counts
    levels.startAt(level);
    levels.begin();
    sit({ two: left.two, level, seed: left.seed, made: [...left.moves], table, brings });
  };
  const start = (choice: Choice | undefined) => {
    if (!choice) return;
    won = [0, 0];
    const go = () => (choice === 'keep' ? goOn() : begin(choice === 'two', levels.begin()));
    // Nobody is born knowing them: until somebody has been beaten, they come first
    if (choice === 'keep' || toldRules || disk.bests.chain.some(Boolean)) {
      go();
      return;
    }
    toldRules = true;
    page = 'rules';
    after = go;
    play('page');
  };
  const leave = () => {
    going = undefined;
    clear();
    page = after = undefined;
    levels.begin();
  };
  const again = () => {
    if (!going!.two && over?.winner === 0) levels.startAt(Math.min(RUNGS, going!.level + 1));
    begin(going!.two, going!.two ? going!.level : levels.begin());
  };

  const make = (move: Move) => {
    const { table, happened } = makeMove(going!.table, move);
    going!.table = table;
    going!.made.push(codeOf(move));
    picked = aim = hinted = hold = undefined;
    armed = false;
    store();
    acts = happened.flatMap((of): Act[] => [...(of.is === 'chip' && of.from !== undefined ? [{ of: { is: 'spark' as const, from: of.from, at: of.at }, time: 0, long: SPARK }] : []), { of, time: 0, long: LONGS[of.is] }]);
    if (!acts.length) finish();
    else began(acts[0]);
  };
  /** Everything that came of a move has been shown */
  const finish = () => {
    settle();
    // Gone before anything has to be found under it
    banner = undefined;
    over = ended(going!.table);
    if (!over) return;
    sinceEnd = 0;
    covered = false;
    if (over.winner === undefined) return;
    play(!going!.two && over.winner ? 'over' : 'four');
    if (going!.two) won[over.winner]++;
    else if (!over.winner) {
      const { level } = going!;
      if (!isWon(disk, { from: level })) {
        brought = broughtBy(level);
        kept.knack = knackOf(level);
      }
      levels.won();
      levels.reach(Math.min(RUNGS, level + 1));
    }
  };
  const began = ({ of }: Act) => {
    if (of.is === 'played') {
      if (of.by === viewer) hand[of.slot] = undefined;
      last = undefined;
      play('card');
    } else if (of.is === 'drew') {
      if (of.by === viewer) hand[of.slot] = undefined;
    } else if (of.is === 'special') {
      play('surprise');
      if (of.by && !going!.two) talker.say(going!.level);
    } else if (of.is === 'off') {
      chips[of.at] = 0;
      last = of.at;
      play('take');
    } else if (of.is === 'power') {
      banner = { power: of.power, instead: of.instead, low: of.at < (SIDE * SIDE) / 2 };
      play('surprise');
    } else if (of.is === 'blast') {
      for (const at of of.off) chips[at] = 0;
      play('blast');
    } else if (of.is === 'flipped') play('turnover');
    else if (of.is === 'spark') play('spark');
    else if (of.is === 'chain') play(linkSound(1));
  };
  const showed = ({ of }: Act) => {
    if (of.is === 'chip') {
      chips[of.at] = signOf(of.by);
      if (of.from === undefined) last = of.at;
      play(discSound(4));
    } else if (of.is === 'flipped') chips[of.at] = signOf(of.by);
    else if (of.is === 'chain') links.push({ by: of.by, line: of.line });
    else if (of.is === 'drew') {
      if (of.by === viewer) hand[of.slot] = of.card;
      play(of.wild ? 'coin' : 'card');
    }
  };

  // ---- Where things are
  type Spot = { id: string; label: string; x: number; y: number; w: number; h: number };
  const firstButtons = (): Spot[] => [{ id: 'looks', label: 'Cards, chips, moves', x: W / 2 - 58, y: BOX_TOP + 93, w: 116, h: 18 }, { id: 'rules', label: 'How to play', x: W / 2 - 58, y: BOX_TOP + 113, w: 116, h: 18 }];
  const buttons = (): Spot[] => [
    ...(going?.two ? [{ id: 'rules', label: 'Rules', x: side, y: H - 42, w: wide, h: 18 }] : [{ id: 'hint', label: 'Hint', x: side, y: H - 42, w: 38, h: 18 }, { id: 'rules', label: '?', x: side + 40, y: H - 42, w: wide - 40, h: 18 }]),
    { id: 'new', label: 'New', x: side, y: H - 21, w: wide, h: 18 }
  ];
  const packAt = () => ({ x: going?.brings[viewer] ? side + 1 : PACK_AT.x, y: PACK_AT.y });
  const showButton: Spot = { id: 'show', label: 'Show my cards', x: W / 2 - 50, y: TOP + 15, w: 100, h: 18 };
  const endBox = () => {
    const h = 75 + (brought ? 62 : 0);
    return { x: W / 2 - 66, y: Math.round((TOP - h) / 2), w: 132, h };
  };
  const endButtons = (): Spot[] => {
    const { x, y, w, h } = endBox(), next = !going!.two && over?.winner === 0 && going!.level < RUNGS;
    const named = [...(brought ? [['use', 'Play with them']] : []), ['again', next ? `Next: the ${opponentAt('chain', going!.level + 1).name}` : 'Play again'], ['shut', 'See the board']];
    return named.map(([id, label], i) => ({ id, label, x: x + 10, y: y + h - 2 - (named.length - i) * 20, w: w - 20, h: 18 }));
  };
  const boxed = () => !!over && !shut && sinceEnd >= (over.winner === undefined ? 0 : PARTY);
  const pressable = (): Spot[] => (!going ? firstButtons() : [...(able() ? [{ id: 'knack', label: '', ...KNACK_AT }] : []), ...(boxed() ? endButtons() : []), ...(covered && !acts.length ? [showButton] : []), ...buttons()]);
  const on = (x: number, y: number) => pressable().find(b => x >= b.x && y >= b.y && x < b.x + b.w && y < b.y + b.h)?.id;
  /** The spot a press means, of those a chip could go on */
  const meant = (x: number, y: number) => {
    const all = targets(), here = spotAt(x, y);
    if (here !== undefined && all.includes(here)) return here;
    let best: number | undefined, far: number = NEAR[finger ? 'finger' : 'mouse'][all.length > 2 ? 1 : 0];
    for (const at of all) {
      const { x: mx, y: my } = middleOf(at), off = Math.hypot(Math.max(0, Math.abs(x - mx) - 9), Math.max(0, Math.abs(y - my) - 7));
      if (off < far) [best, far] = [at, off];
    }
    return best;
  };
  const playAt = (at: number) => {
    const { table } = going!, card = held();
    if (table.flipping) make({ is: 'flip', at });
    else if (armed) make({ is: 'special', at });
    else if (card !== undefined) make({ is: isTake(card) ? 'take' : 'put', card, at });
  };
  const take = (slot: number) => {
    const card = hand[slot];
    if (card === undefined || going!.table.flipping) return false;
    hinted = undefined;
    armed = false;
    // Both its spots are covered: another one, and it is still their turn
    if (isDead(going!.table, card)) {
      make({ is: 'swap', card });
      return false;
    }
    if (picked !== slot) play('lift');
    picked = slot;
    return true;
  };
  const suggest = () => {
    if (!mine()) return;
    armed = false;
    const move = choose(going!.table, SHARP);
    if (move.is === 'flip') hinted = move.at;
    else if (move.is !== 'pass' && move.is !== 'special') {
      const slot = hand.indexOf(move.card);
      if (move.is === 'swap') take(slot);
      else {
        picked = slot;
        hinted = move.at;
      }
    }
  };
  /** Once to pick it up and once more to put it back, or, when there is nothing to choose, to do it */
  const arm = () => {
    if (!able()) return;
    if (armed && knack() === 'cheeks') make({ is: 'special' });
    else {
      armed = !armed;
      picked = aim = hinted = undefined;
      play(armed ? 'lift' : 'click');
    }
  };
  const act = (id: string) => {
    if (id === 'knack') {
      arm();
      return;
    }
    if (id !== 'again') play(id === 'rules' || id === 'looks' ? 'page' : 'click');
    if (id === 'rules' || id === 'looks') page = id;
    else if (id === 'hint') suggest();
    else if (id === 'new') leave();
    else if (id === 'again') again();
    else if (id === 'shut') shut = true;
    else if (id === 'show') covered = false;
    else if (id === 'use' && brought) {
      kept.deck = brought.deck.id;
      kept.chips = [brought.chip.id, kept.chips[1] === brought.chip.id ? kept.chips[0] : kept.chips[1]];
      brought = undefined;
    }
  };
  const closePage = () => {
    page = undefined;
    play('page');
    const go = after;
    after = undefined;
    go?.();
  };

  // ---- Drawing
  const big = (pen: Pen, rows: readonly string[], x: number, y: number, by = 2) => rows.forEach((row, j) => [...row].forEach((c, i) => { if (DOTS[c]) pen.rect(x + i * by, y + j * by, by, by, DOTS[c]); }));
  const ring = (pen: Pen, at: number, ink: Parameters<Pen['rect']>[4]) => {
    const { x, y } = seat(at);
    pen.frame(x - 1, y - 1, SPOT.w + 1, SPOT.h + 1, ink);
    pen.frame(x, y, SPOT.w - 1, SPOT.h - 1, ink);
  };
  /** Joined up, as far as `to` of its five */
  const joined = (pen: Pen, line: readonly number[], to = LONG) => {
    for (let i = 1; i < Math.min(LONG, to); i++) {
      const a = middleOf(line[i - 1]), b = middleOf(line[i]);
      for (const [dx, dy, ink] of [[0, 1, 'black'], [1, 1, 'black'], [0, -1, 'black'], [0, 0, 'yellow'], [1, 0, 'yellow']] as const) stroke(pen, a.x + dx, a.y + dy, b.x + dx, b.y + dy, ink);
    }
    for (const at of line.slice(0, to)) {
      const { x, y } = middleOf(at);
      disc(pen, x, y, 2.5, 'black');
      disc(pen, x, y, 1.5, 'yellow');
    }
  };
  const drawBoard = (pen: Pen) => {
    const now = acts[0], part = now ? Math.min(1, now.time / now.long) : 0, of = now?.of, chosen = targets();
    pen.rect(0, 0, W, TOP, 'black');
    pen.picture(boardDots(deck()), BOARD.w, BOARD.h, EDGE, EDGE, true);
    const safe = new Set(links.flatMap(l => l.line)), wave = over?.winner !== undefined && sinceEnd < PARTY ? over.winner : undefined;
    chips.forEach((chip, at) => {
      if (!chip || (of?.is === 'flipped' && of.at === at)) return;
      const { x, y } = middleOf(at), by: Player = chip > 0 ? 0 : 1;
      // The winner's hop, in a wave from the left
      const up = wave === by ? Math.max(0, Math.sin(sinceEnd * 8 - (at % SIDE) * 0.55)) * 6 : 0;
      if (up > 1) disc(pen, x, y + 1, 5.5, 'black');
      drawChip(pen, chipFor(by), x, Math.round(y - up), 1, safe.has(at));
    });
    if (last !== undefined && !acts.length && !over && (going!.two || !going!.table.turn)) ring(pen, last, 'yellow');
    if (wave === undefined) for (const { line } of links) joined(pen, line);
    if (over) missed().slice(0, Math.max(0, Math.floor((sinceEnd - REVEAL) / 0.07))).forEach(at => {
      const { x, y } = seat(at);
      pen.rect(x, y, SPOT.w - 1, SPOT.h - 1, 'black');
      ring(pen, at, 'yellow');
      pen.sprite(SURPRISES[POWERS[going!.table.hidden[at] - 1]].rows, x + 5, y + 3, DOTS);
    });
    // One more and they have a chain: it came from nowhere when nobody said so
    for (const at of warned()) ring(pen, at, 'red');
    if (chosen.length) {
      const sign = signOf(going!.table.turn), many = chosen.length > 2;
      for (const at of chosen) {
        if (at === aim || at === hinted) continue;
        const { x, y } = seat(at);
        if (!many) ring(pen, at, 'purple');
        // Every free spot of a wild card marked was a board full of marks
        else if (chips[at] === -sign) pen.frame(x, y, SPOT.w - 1, SPOT.h - 1, 'red');
      }
      if (hinted !== undefined) ring(pen, hinted, 'orange');
      if (aim !== undefined) {
        const { x, y } = middleOf(aim), card = held();
        if (!chips[aim] && (card !== undefined || armed)) drawChip(pen, chipFor(going!.table.turn), x, y);
        ring(pen, aim, chips[aim] ? 'red' : 'purple');
        if (finger) loupe(pen, aim);
      }
    }
    if (of) drawAct(pen, of, part, now!.time);
  };
  /** What is under a finger, above it */
  const loupe = (pen: Pen, at: number) => {
    const { x, y } = middleOf(at), left = Math.max(2, Math.min(W - 28, x - 13)), top = y > 44 ? y - 42 : y + 24;
    pen.box(left, top, 26, 23, 'white');
    pen.frame(left, top, 26, 23, 'black');
    if (chips[at]) drawChip(pen, chipFor(chips[at] > 0 ? 0 : 1), left + 13, top + 11);
    else pen.picture(spotDots(deck(), at), SPOT.w - 1, SPOT.h - 1, left + 4, top + 4, true);
  };
  const handSpot = (by: Player, slot: number) => (by === viewer ? { x: slotX(slot) + 12, y: HAND_AT.y + 14 } : { x: side + wide / 2, y: 14 });
  /** A card on its way, over everything: from a hand to the board, or from the pack to a hand */
  const drawMoving = (pen: Pen) => {
    const { of, time, long } = acts[0], part = Math.min(1, time / long), pack = { x: packAt().x + 12, y: PACK_AT.y + 16 };
    if (of.is !== 'played' && of.is !== 'drew') return;
    const played = of.is === 'played', spot = handSpot(of.by, of.slot), from = played ? spot : pack, to = !played ? spot : of.at === undefined ? pack : middleOf(of.at);
    const at = 1 - (1 - part) ** 2, shown = played || (of.by === viewer && !covered && part > 0.5);
    pen.picture(cardDots(deck(), shown ? of.card : 'back'), CARD.w, CARD.h, Math.round(from.x + (to.x - from.x) * at - 12), Math.round(from.y + (to.y - from.y) * at - 16 - Math.sin(at * Math.PI) * 14), true);
  };
  const drawAct = (pen: Pen, of: Act['of'], part: number, time: number) => {
    if (of.is === 'chip') {
      const { x, y } = middleOf(of.at), up = fall(part) * (of.from === undefined ? 70 : 24);
      ring(pen, of.at, 'yellow');
      disc(pen, x, y + 2, 3 + 4 * (1 - Math.min(1, up / 40)), 'black');
      drawChip(pen, chipFor(of.by), x, Math.round(y - up));
      if (part > 0.7) for (const way of [-1, 1]) pen.rect(Math.round(x + way * (8 + (part - 0.7) * 20)) - 1, y + 5, 2, 1, 'white');
    } else if (of.is === 'spark') {
      const a = middleOf(of.from), b = middleOf(of.at);
      for (let i = 0; i < 6; i++) {
        const p = Math.max(0, part - i * 0.05), lift = Math.sin(p * Math.PI) * 26, x = a.x + (b.x - a.x) * p, y = a.y + (b.y - a.y) * p - lift;
        disc(pen, x, y, Math.max(1, 4 - i * 0.6), i % 2 ? 'lime' : i ? 'yellow' : 'white');
      }
    } else if (of.is === 'off') {
      ring(pen, of.at, 'red');
      // Flicked off to the nearer side
      const { x, y } = middleOf(of.at);
      away(pen, of.by, of.at, x > W / 2 ? x - 1 : x + 1, y + 1, part);
    } else if (of.is === 'power') {
      const { x, y } = middleOf(of.at), { rows } = SURPRISES[of.power], grow = Math.min(1, time * 3);
      for (let i = 0; i < 8; i++) {
        const turn = (i / 8) * Math.PI * 2 + time * 2, far = 9 + grow * 10 + Math.sin(time * 18 + i) * 2;
        pen.rect(Math.round(x + Math.cos(turn) * far) - 1, Math.round(y + Math.sin(turn) * far) - 1, 2, 2, i % 2 ? 'yellow' : 'white');
      }
      const lift = Math.round(grow * 20), up = y > 40 ? -1 : 1;
      pen.box(x - 8, y - 8 + up * lift, 15, 15, 'white');
      pen.sprite(rows, x - 5, y - 5 + up * lift, DOTS);
    } else if (of.is === 'blast') {
      const { x, y } = middleOf(of.at), far = 6 + part * 30;
      for (let i = 0; i < 22; i++) {
        const turn = (i / 22) * Math.PI * 2, out = far * (i % 2 ? 1 : 0.7);
        disc(pen, x + Math.cos(turn) * out, y + Math.sin(turn) * out * 0.9, Math.max(1, 4 * (1 - part)), (['yellow', 'orange', 'red'] as const)[i % 3]);
      }
      for (const at of of.off) away(pen, of.by, at, x, y, part);
    } else if (of.is === 'flipped') {
      const { x, y } = middleOf(of.at), other: Player = of.by ? 0 : 1, turn = part * 3, shown = Math.abs(Math.cos(turn * Math.PI));
      ring(pen, of.at, 'pink');
      drawChip(pen, chipFor(Math.round(turn) % 2 ? of.by : other), x, Math.round(y - Math.sin(part * Math.PI) * 16), part > 0.97 ? 1 : shown);
    } else if (of.is === 'chain') {
      const lit = Math.floor(time / LINK) + 1;
      of.line.slice(0, lit).forEach((at, i) => {
        const { x, y } = middleOf(at), hop = Math.max(0, 1 - Math.abs(time - i * LINK - 0.1) / 0.1) * 5;
        if (!isCorner(at)) drawChip(pen, chipFor(of.by), x, Math.round(y - hop), 1, true);
      });
      joined(pen, of.line, lit);
      if (time > LONG * LINK) {
        // All five at once: sparks off every link
        const out = (time - LONG * LINK) * 42;
        for (const at of of.line) for (let i = 0; i < 4; i++) {
          const { x, y } = middleOf(at), turn = i * (Math.PI / 2) + 0.8;
          pen.rect(Math.round(x + Math.cos(turn) * out), Math.round(y + Math.sin(turn) * out), 2, 2, i % 2 ? 'white' : 'yellow');
        }
      }
    }
  };
  /** One of the other side's, sent flying away from x and y */
  const away = (pen: Pen, by: Player, at: number, x: number, y: number, part: number) => {
    const from = middleOf(at), dx = Math.sign(from.x - x), dy = Math.sign(from.y - y);
    drawChip(pen, chipFor(by ? 0 : 1), Math.round(from.x + dx * part * 90), Math.round(from.y + dy * part * 70 - Math.sin(part * Math.PI) * 26), Math.abs(Math.cos(part * 9)));
  };

  /** A knack or two, with whose it is */
  const drawKnacks = (pen: Pen, y: number, all: { id: Special; whose: string }[]) => {
    const w = 186, x = Math.round((W - w) / 2), h = 6 + all.length * 30;
    pen.box(x, y, w, h, 'white');
    pen.frame(x, y, w, h, 'black');
    pen.frame(x + 1, y + 1, w - 2, h - 2, 'purple');
    all.forEach(({ id, whose }, i) => {
      const top = y + 3 + i * 30, { name, says, rows } = KNACKS[id];
      big(pen, rows, x + 6, top + 6);
      pen.text(`${whose}: ${name}`, x + 29, top + 5, 'black', true);
      pen.text(says, x + 29, top + 17, 'slate');
    });
  };
  const whose = (by: Player) => (going!.two ? chipFor(by).name : by ? opponentAt('chain', going!.level).name : 'You');
  const drawMeet = (pen: Pen) => {
    const [yours, theirs] = going!.brings, all = [...(theirs ? [{ id: theirs, whose: going!.two ? 'Each' : whose(1) }] : []), ...(yours && !going!.two ? [{ id: yours, whose: 'You' }] : [])];
    drawKnacks(pen, 52, all);
    pen.rect(W / 2 - 40, 40, 80, 12, 'black');
    pen.middle('Once a game', W / 2, 42, 'yellow');
  };
  const drawBanner = (pen: Pen) => {
    if (!banner) return;
    const { name, says, rows } = SURPRISES[banner.power], w = 184, x = Math.round((W - w) / 2), y = banner.low ? TOP - 44 : 8;
    pen.box(x, y, w, 34, 'white');
    pen.frame(x, y, w, 34, 'black');
    pen.frame(x + 1, y + 1, w - 2, 32, 'yellow');
    big(pen, rows, x + 7, y + 8);
    pen.text(name, x + 32, y + 7, 'black', true);
    pen.text(banner.instead ? 'Nothing for it here, so go again' : says, x + 32, y + 20, 'slate');
  };
  const drawHand = (pen: Pen) => {
    const { felt } = deck();
    pen.rect(0, TOP, W, H - TOP, felt);
    if (!going) return;
    const back = covered;
    hand.forEach((card, slot) => {
      if (card === undefined || (hold?.kind === 'card' && hold.moved && slot === picked)) return;
      const up = slot === picked ? 5 : 0;
      pen.picture(cardDots(deck(), back ? 'back' : card), CARD.w, CARD.h, slotX(slot), HAND_AT.y - up, true);
      if (back) return;
      if (up) pen.frame(slotX(slot) - 1, HAND_AT.y - up - 1, CARD.w + 2, CARD.h + 2, 'purple');
      // Nowhere for it to go
      if (!over && mine() && isDead(going!.table, card)) {
        pen.rect(slotX(slot) + 2, HAND_AT.y + 20, CARD.w - 4, 11, 'black');
        pen.middle('Swap', slotX(slot) + CARD.w / 2, HAND_AT.y + 22, 'yellow');
      }
    });
    if (covered && !acts.length) pen.button(showButton.label, showButton.x, showButton.y, showButton.w, showButton.h, pushed === 'show');
  };
  /** What to do now, in two lines */
  const says = (): [string, string] => {
    if (over) return ['Game over', shut && missed().length ? `${missed().length} missed` : ''];
    if (armed) return [KNACKS[knack()!].name.split(' ').at(-1)!.replace(/^./, c => c.toUpperCase()), KNACKS[knack()!].does];
    const { two, table } = going!, name = chipFor(table.turn).name, card = held();
    if (two && covered) return [name, 'to play'];
    if (!two && table.turn) return ['Thinking', '. . .'];
    const first = two ? name : 'Your turn';
    if (acts.length) return [first, ''];
    if (table.flipping) return ['Flip one', 'of theirs'];
    if (card === undefined) return warned().length ? ['Look out!', '4 in a row'] : [first, 'Pick a card'];
    return isWild(card) ? ['Any spot', 'you like'] : isTake(card) ? targets().length ? ['Take one', 'chip off'] : ['Nothing', 'to take yet'] : [first, 'Pick a spot'];
  };
  const drawPanel = (pen: Pen) => {
    const middle = side + wide / 2, { two, level } = going!;
    pen.rect(W, 0, PANEL, H, 'mist');
    if (two) {
      const any = won[0] + won[1] > 0;
      pen.middle(any ? 'Games won' : '2 players', middle, 9, 'slate');
      if (any) pen.middle(`${won[0]} to ${won[1]}`, middle, 21, 'black', true);
    } else {
      const who = opponentAt('chain', level);
      drawCharacter(pen, who, middle - 8, 4 - talker.up());
      pen.middle(who.name, middle, 22, 'black', true);
      const id = going!.brings[1];
      // Grey once it is done
      if (id) big(going!.table.specials[1] ? pen : greyed(pen), KNACKS[id].rows, side + wide - 11, 5, 1);
    }
    const [first, second] = says();
    pen.box(side, 36, wide, 30, over ? 'mist' : 'white', true);
    pen.middle(first, middle, second ? 42 : 47, 'black', !over);
    if (second) pen.middle(second, middle, 53, 'black');
    // How many chains each has, of the two it takes
    ([0, 1] as const).forEach(by => {
      const y = 78 + by * 18, has = links.filter(l => l.by === by).length;
      drawChip(pen, chipFor(by), side + 10, y);
      for (let i = 0; i < GOAL; i++) {
        pen.box(side + 23 + i * 17, y - 5, 14, 10, i < has ? 'yellow' : 'silver', true);
        if (i < has) pen.sprite(TICK, side + 26 + i * 17, y - 3, { x: 'green' });
      }
    });
    const pack = packAt(), id = going!.brings[viewer];
    pen.picture(cardDots(deck(), 'back'), CARD.w, CARD.h, pack.x + 2, pack.y + 2, true);
    pen.picture(cardDots(deck(), 'back'), CARD.w, CARD.h, pack.x, pack.y, true);
    if (id && !covered) {
      const { x, y, w, h } = KNACK_AT, left = !!knack(), down = armed || pushed === 'knack';
      pen.box(x, y, w, h, left ? 'white' : 'mist', down || !left);
      if (armed) pen.frame(x, y, w, h, 'purple');
      if (armed) pen.frame(x + 1, y + 1, w - 2, h - 2, 'purple');
      big(left ? pen : greyed(pen), KNACKS[id].rows, x + 5, y + 4);
      pen.middle(left ? 'Once' : 'Used', x + w / 2 + 1, y + 23, left ? 'black' : 'slate');
    }
    for (const b of buttons()) pen.button(b.label, b.x, b.y, b.w, b.h, pushed === b.id);
  };
  const drawEnd = (pen: Pen) => {
    const box = endBox(), { winner, why } = over!, { two, level } = going!;
    pen.box(box.x, box.y, box.w, box.h, 'mist');
    pen.frame(box.x, box.y, box.w, box.h, 'black');
    pen.middle(winner === undefined ? 'It\'s a tie!' : two ? `${chipFor(winner).name} wins!` : winner ? `The ${opponentAt('chain', level).name} won` : 'You won!', W / 2, box.y + 7, 'black', true);
    pen.middle(two && winner !== undefined ? `${chipFor(0).name} ${won[0]}, ${chipFor(1).name} ${won[1]}` : why, W / 2, box.y + 19, 'slate');
    if (brought) {
      pen.middle(`New: ${brought.deck.name} cards`, W / 2, box.y + 33, 'purple');
      drawChip(pen, brought.chip, W / 2 - 44, box.y + 50);
      const { name, rows } = KNACKS[knackOf(level)];
      pen.sprite(rows, W / 2 - 52, box.y + 61, DOTS);
      pen.text(`Move: ${name}`, W / 2 - 38, box.y + 62, 'purple');
      brought.deck.suits.forEach(({ rows }, i) => {
        pen.box(W / 2 - 30 + i * 15, box.y + 45, 13, 11, brought!.deck.paper);
        pen.sprite(rows, W / 2 - 27 + i * 15, box.y + 47, DOTS);
      });
    }
    for (const b of endButtons()) pen.button(b.label, b.x, b.y, b.w, b.h, pushed === b.id);
  };

  return {
    width: W + PANEL,
    height: H,
    fresh: leave,
    loud: true,
    levels: {
      ...levels,
      ...opponentLevels('chain'),
      start: level => {
        levels.startAt(level);
        page = after = undefined;
        begin(false, levels.begin());
      }
    },
    key: key => {
      const plain = key.toLowerCase(), enter = key === ' ' || key === 'Enter';
      if (page) {
        if (page === 'rules' ? enter || key === 'Backspace' || key === 'Escape' : looks.key(key)) closePage();
        return;
      }
      if (!going) {
        start(opening.key(key));
        return;
      }
      if (plain === 'n') leave();
      else if (plain === 'h') suggest();
      else if (plain === 'm') arm();
      else if (over) {
        if (enter && boxed()) again();
      } else if (covered) {
        if (enter && !acts.length) act('show');
      } else if (mine()) {
        const way = key === 'ArrowRight' ? 1 : key === 'ArrowLeft' ? -1 : 0, all = targets();
        if (/^[1-7]$/.test(key)) {
          take(Number(key) - 1);
          aim = undefined;
        } else if (way && !going.table.flipping) {
          take(((picked ?? (way > 0 ? -1 : 0)) + way + hand.length) % hand.length);
          aim = undefined;
        } else if ((key === 'ArrowUp' || key === 'ArrowDown') && all.length) {
          const from = all.indexOf(aim ?? -1);
          aim = all[key === 'ArrowDown' ? (from + 1) % all.length : (from <= 0 ? all.length : from) - 1];
        } else if (enter) {
          const at = aim ?? hinted ?? (all.length === 1 ? all[0] : undefined);
          if (at !== undefined) playAt(at);
          else aim = all[0];
        }
      }
    },
    pointer: (kind, x, y) => {
      if (page) {
        if (page === 'rules' ? rules.pointer(kind, x, y) : looks.pointer(kind, x, y, play)) closePage();
        return;
      }
      const above = going ? 2 : Math.round(H / 2) - 26, under = on(x, y);
      if (kind === 'down' && !going?.two && x > W && y >= above && y < above + 32) talker.say(going?.level ?? levels.at());
      if (kind === 'down') pushed = under;
      if (kind === 'up' && pushed) {
        const was = pushed;
        pushed = undefined;
        if (was === under) act(was);
        return;
      }
      if (pushed) return;
      if (!going) {
        start(opening.pointer(kind, x, y));
        return;
      }
      if (kind === 'down') {
        hold = undefined;
        // Read already
        if (/^(power|meet|special)$/.test(acts[0]?.of.is ?? '')) acts[0].time = Math.max(acts[0].time, acts[0].long - 0.05);
        if (!mine()) return;
        const slot = Math.floor((x - HAND_AT.x + 1) / HAND_AT.gap);
        if (y >= TOP - 1 && x < W) {
          const before = picked;
          aim = undefined;
          if (slot >= 0 && slot < hand.length && take(slot)) hold = { kind: 'card', x, y, moved: false, again: before === slot };
          return;
        }
        aim = meant(x, y);
        if (aim !== undefined) {
          hold = { kind: 'board' };
          return;
        }
        // On a spot they have the card for: that is the one to pick up
        const at = spotAt(x, y), other = at === undefined || chips[at] ? -1 : hand.findIndex(card => card !== undefined && card === CARD_ON[at]);
        if (other >= 0) take(other);
        return;
      }
      if (!hold) return;
      if (hold.kind === 'card') {
        if (hold.moved || Math.hypot(x - hold.x, y - hold.y) > (finger ? 6 : 3)) hold = { ...hold, x, y, moved: true };
        if (hold.moved) aim = meant(x, y - (finger ? 16 : 0));
      } else aim = meant(x, y);
      if (kind !== 'up') return;
      const { kind: was } = hold, back = hold.kind === 'card' && hold.again && !hold.moved, at = aim;
      hold = aim = undefined;
      if (at !== undefined) playAt(at);
      else if (was === 'card' && back) picked = undefined;
    },
    step: dt => {
      const hops = talker.step(dt) ? 'changed' : 'rest';
      if (!going || page) return hops;
      const now = acts[0];
      if (now) {
        const { of, time } = now;
        now.time += dt;
        // Each link of a chain is a note higher
        if (of.is === 'chain') for (let i = 1; i < LONG; i++) if (time < i * LINK && now.time >= i * LINK) play(linkSound(i + 1));
        if (now.time < now.long) return 'changed';
        showed(now);
        acts.shift();
        if (acts.length) began(acts[0]);
        else finish();
        return 'changed';
      }
      if (over) {
        if (over.winner === undefined && sinceEnd < PARADE) {
          if (marches(sinceEnd, dt)) play('parade');
          sinceEnd += dt;
          return 'changed';
        }
        if (sinceEnd >= PARTY) return hops;
        sinceEnd += dt;
        return 'changed';
      }
      if (going.two || !going.table.turn) return hops;
      if ((sinceMove += dt) < PAUSE) return hops === 'changed' ? hops : 'busy';
      make(choose(going.table, WITS[going.level - 1]));
      return 'changed';
    },
    draw: pen => {
      if (page) {
        if (page === 'rules') rules.draw(pen);
        else looks.draw(pen);
        return;
      }
      pen.within(0, 0, W, TOP, drawBoard);
      drawHand(pen);
      if (!going) {
        pen.rect(W, 0, PANEL, H, 'mist');
        drawNext(pen, 'chain', levels.at(), side + wide / 2, Math.round(H / 2) - 22, 'black', 'slate', talker.up());
        // One box with the one above it
        const box = { x: W / 2 - 66, y: BOX_TOP + 80, w: 132, h: 56 };
        pen.box(box.x, box.y, box.w, box.h, 'mist');
        pen.frame(box.x, box.y, box.w, box.h, 'black');
        opening.draw(pen);
        for (const b of firstButtons()) pen.button(b.label, b.x, b.y, b.w, b.h, pushed === b.id);
        return;
      }
      drawPanel(pen);
      if (acts[0]?.of.is === 'played' || acts[0]?.of.is === 'drew') drawMoving(pen);
      const card = held();
      if (hold?.kind === 'card' && hold.moved && card !== undefined) pen.picture(cardDots(deck(), card), CARD.w, CARD.h, Math.round(hold.x) - 12, Math.round(hold.y) - (finger ? 44 : 16), true);
      if (!over) drawBanner(pen);
      const now = acts[0]?.of;
      if (now?.is === 'meet') drawMeet(pen);
      else if (now?.is === 'special') drawKnacks(pen, 8, [{ id: now.special, whose: whose(now.by) }]);
      if (over && over.winner === undefined && sinceEnd < PARADE) pen.within(0, TOP, W, H - TOP, pen => {
        pen.box(0, 0, W, H - TOP, 'mist');
        drawParade(pen, CASTS.chain, sinceEnd, W, 16);
      });
      if (boxed()) drawEnd(pen);
    }
  };
};
