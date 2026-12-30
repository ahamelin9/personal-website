// A game on a board, for two: against the computer or somebody beside you.
// The rules are in checkers.ts, chess.ts and connect.ts, how the computer
// thinks in think.ts, and each game's looks in boardgames.ts. This is what
// they share: picking up a piece, whose turn it is, Undo, and a game left
// part way.
import { CASTS, RUNGS } from './cast';
import { textWidth } from './font';
import { createLevels } from './levels';
import { createOpening, createTalker, drawCharacter, drawNext, drawParade, marches, opponentAt, opponentLevels, PARADE, type Choice } from './opponents';
import type { Ink, Pen } from './pen';
import type { BoardGame, Host, KeptBoard, Program } from './program';
import { disc } from './shapes';
import { discSound, type SoundName } from './sounds';
import { BEST, think, type Ended, type Rules, type Skill } from './think';

/** What one of them looks like, and how a move is made on it */
export interface Look<S, M> {
  game: BoardGame;
  title: string;
  rules: Rules<S, M>;
  skills: readonly Skill[];
  across: number;
  down: number;
  /** Dots to a square */
  cell: number;
  /** What the two sides are called, the one that begins first */
  sides: readonly [string, string];
  /** What stands on each square, 0 for nothing */
  pieces: (s: S) => ArrayLike<number>;
  /** Where a move takes its piece from; a disc that is dropped comes from nowhere */
  from: (move: M) => number | undefined;
  to: (move: M) => number;
  /** A move as a number, to keep it */
  code: (move: M) => number;
  /** One of the things a move could make of its piece, if there is a choice */
  into?: (move: M) => number | undefined;
  /** The board alone, and one piece round the middle of its square */
  ground: (pen: Pen, turned: boolean) => void;
  piece: (pen: Pen, piece: number, x: number, y: number) => void;
  /** Whatever stands in front of the pieces */
  front?: (pen: Pen) => void;
  /** The squares to ring: a king in check, four in a row */
  marks?: (s: S) => readonly number[];
  /** Something to say beside the board: "Check!" */
  says?: (s: S, moves: M[]) => string | undefined;
}

/** A game under way: every position since it began, and the moves between them */
interface Going<S, M> { two: boolean; level: number; past: S[]; made: M[] }

const EDGE = 2, PANEL = 64;
/** Seconds: a piece's slide, how long the computer seems to think at least, and a look at a move before the board turns round */
const SLIDE = 0.16, PAUSE = 0.55, LOOK = 0.55;
/** A disc falls faster and faster: seconds for one row, and by the square root for more. And how long after a piece lands its tune begins */
const FALL = 0.13, AFTER = 0.2;
/** How long it may think before the page has its turn again, in milliseconds */
const SLICE = 7;
/** How many pieces each side has taken: what the other began with and hasn't now */
export const takenBy = (first: ArrayLike<number>, now: ArrayLike<number>): [number, number] => {
  const left = (pieces: ArrayLike<number>, sign: number) => Array.from(pieces).filter(piece => piece * sign > 0).length;
  return [left(first, -1) - left(now, -1), left(first, 1) - left(now, 1)];
};
/** How far ahead makes a tie a pity, a man being 100 */
const AHEAD = 300;
/** How far outside a square a finger still means it, in dots */
const REACH = 5;

/** Plays the moves again from the start. Undefined if any of them couldn't be made */
export const replay = <S, M>({ rules, code }: Pick<Look<S, M>, 'rules' | 'code'>, moves: readonly number[]) => {
  const past = [rules.start()], made: M[] = [];
  for (const n of moves) {
    const s = past[past.length - 1], list = rules.moves(s), move = rules.ended(s, list) ? undefined : list.find(m => code(m) === n);
    if (move === undefined) return undefined;
    made.push(move);
    past.push(rules.play(s, move));
  }
  return { past, made };
};

export const createBoard = <S, M>({ disk, play, finger, pick }: Host, look: Look<S, M>): Program => {
  const { game, title, rules, across, down, cell, sides } = look;
  const W = across * cell + EDGE * 2, H = down * cell + EDGE * 2, width = W + PANEL, side = W + 3, wide = PANEL - 6;
  const boxTop = Math.round(H / 2) - 34;
  const levels = createLevels(disk, game, W / 2, boxTop + 67, pick);
  const opening = createOpening(title, levels, W / 2, boxTop, () => !!disk.boards[game]);

  let going: Going<S, M> | undefined, over: (Ended & { winner?: 0 | 1; repeats?: boolean }) | undefined;
  /** Seconds since a tie, for the parade */
  let tied = 0;
  /** The box that says who won is out of the way, to look at the board */
  let shut = false;
  let picked: number | undefined, drag: { x: number; y: number; moved: boolean } | undefined;
  /** Moves alike but for what the pawn becomes: the player chooses */
  let choosing: M[] | undefined;
  /** On its way: `long`, in seconds, what is heard as it lands, and what comes of it after */
  let slide: { move: M; time: number; long: number; lands: SoundName; then?: SoundName } | undefined, sinceMove = 0;
  let next: { sound: SoundName; wait: number } | undefined;
  let thinking: Generator<void, M> | undefined, answer: M | undefined;
  /** The board turns round for the second player, unless they would rather it didn't */
  let turns = true, turned = false;
  /** Games won by each side since 2 players was chosen */
  let won: [number, number] = [0, 0];
  /** Working out a move to suggest, and what it is */
  let hinting: Generator<void, M> | undefined, hint: M | undefined;
  let cursor: number | undefined, pushed: string | undefined;
  /** The piece in hand was pressed again: it is put back, unless this is a drag */
  let putBack = false;
  /** The moves there are now, worked out once */
  let list: M[] = [];

  const now = () => going!.past[going!.past.length - 1];
  const canTurn = look.from(rules.moves(rules.start())[0]) !== undefined;
  const mine = () => !!going && !over && !slide && (going.two || rules.turn(now()) === 0);
  const seen = (s: S) => {
    const same = rules.same?.(s);
    return same === undefined ? 0 : going!.past.filter(p => rules.same!(p) === same).length;
  };
  const takeStock = () => {
    list = rules.moves(now());
    const s = now(), end = rules.ended(s, list) ?? (seen(s) > 2 ? { lost: false, why: 'The same position three times', repeats: true } : undefined);
    over = end && { ...end, winner: end.lost ? (rules.turn(s) ? 0 : 1) : undefined };
    shut = false;
    tied = 0;
    picked = drag = choosing = thinking = answer = hinting = hint = undefined;
    // A piece that has to go on taking is in hand already
    const only = new Set(list.map(look.from));
    if (!over && going!.made.length && rules.turn(going!.past[going!.past.length - 2]) === rules.turn(s) && only.size === 1) [picked] = only;
  };
  const store = () => {
    const kept: KeptBoard | undefined = going && going.made.length && !over ? { two: going.two, level: going.level, moves: going.made.map(look.code) } : undefined;
    if (kept) disk.boards[game] = kept;
    else delete disk.boards[game];
  };
  const talker = createTalker(game, play);
  const greet = () => {
    if (going!.two) play('versus');
    else talker.say(going!.level);
  };
  const begin = (two: boolean, level: number) => {
    going = { two, level, past: [rules.start()], made: [] };
    slide = next = undefined;
    turned = false;
    takeStock();
    greet();
  };
  const goOn = () => {
    const kept = disk.boards[game], again = kept && replay(look, kept.moves);
    if (!again) {
      delete disk.boards[game];
      return;
    }
    going = { two: kept.two, level: Math.min(RUNGS, kept.level), ...again };
    // Beating the one it was begun against is what counts
    levels.startAt(going.level);
    takeStock();
    turned = turnedNow();
    greet();
  };
  const turnedNow = () => canTurn && !!going?.two && turns && rules.turn(now()) === 1;
  const choose = (choice: Choice | undefined) => {
    won = [0, 0];
    if (choice === 'keep') goOn();
    else if (choice) begin(choice === 'two', levels.begin());
  };
  const leave = () => {
    going = over = undefined;
    slide = next = undefined;
    levels.begin();
  };
  const make = (move: M) => {
    const s = now(), taking = rules.takes(s, move) > 0, from = look.from(move);
    going!.made.push(move);
    going!.past.push(rules.play(s, move));
    const rows = Math.floor(look.to(move) / across) + 1, long = from === undefined ? FALL * Math.sqrt(rows) : SLIDE;
    // One that was dragged is there already
    const moving: NonNullable<typeof slide> = slide = { move, time: from !== undefined && drag?.moved ? long : 0, long, lands: from === undefined ? discSound(rows) : taking ? 'take' : 'set' };
    sinceMove = 0;
    takeStock();
    store();
    if (!over) {
      // One that reaches the far side is something else there
      const crowned = from !== undefined && look.pieces(s)[from] !== look.pieces(now())[look.to(move)];
      moving.then = look.marks?.(now()).length ? 'check' : crowned ? 'crown' : undefined;
      return;
    }
    const lost = !going!.two && over.winner === 1;
    // A tie has its parade, and that its tune
    if (over.winner !== undefined) moving.then = lost ? 'over' : 'four';
    if (going!.two && over.winner !== undefined) won[over.winner]++;
    if (going!.two || over.winner !== 0) return;
    levels.won();
    levels.reach(Math.min(RUNGS, going!.level + 1));
  };
  const undo = () => {
    // A win has been counted
    if (!going || slide || !going.made.length || (over?.winner === 0 && !going.two)) return;
    if (over?.winner !== undefined && going.two) won[over.winner]--;
    const mid = () => going!.made.length > 0 && rules.turn(going!.past[going!.past.length - 2]) === rules.turn(now());
    do {
      going.made.pop();
      going.past.pop();
    } while (going.made.length && (mid() || (!going.two && rules.turn(now()) === 1)));
    next = undefined;
    takeStock();
    store();
    turned = turnedNow();
    play('turn');
  };
  /** A move worth making, judged as well as it can */
  const suggest = () => {
    if (!going || going.two || !mine() || hint !== undefined) return;
    hinting ??= think(rules, now(), BEST, Math.random, seen);
  };
  const again = () => {
    if (going!.two) begin(true, going!.level);
    else {
      // On to the next one, once this one is beaten
      if (over?.winner === 0) levels.startAt(Math.min(RUNGS, going!.level + 1));
      begin(false, levels.begin());
    }
  };

  // ---- Where things are
  const seat = (square: number) => {
    const i = turned ? across * down - 1 - square : square;
    return { x: EDGE + (i % across) * cell, y: EDGE + Math.floor(i / across) * cell };
  };
  const squareAt = (x: number, y: number) => {
    const i = Math.floor((x - EDGE) / cell), j = Math.floor((y - EDGE) / cell);
    if (i < 0 || j < 0 || i >= across || j >= down) return undefined;
    return turned ? across * down - 1 - (j * across + i) : j * across + i;
  };
  const buttons = () => {
    const named = [...(canTurn && going?.two ? [['turn', turns ? 'Turning' : 'Still']] : []), ...(going?.two ? [] : [['hint', 'Hint']]), ['undo', 'Undo'], ['new', 'New']];
    return named.map(([id, label], i) => ({ id, label, x: side, y: H - (named.length - i) * 21, w: wide, h: 18 }));
  };
  /** Most often a stalemate by the one who was winning (Alex's, with fifteen pieces taken): they can have that move back */
  const canTakeBack = () => {
    if (!over || over.winner !== undefined || !over.repeats && !over.stuck) return false;
    const s = now(), side = going!.two ? 1 - rules.turn(s) : 0;
    return rules.worth(s) * (rules.turn(s) === side ? 1 : -1) > AHEAD;
  };
  const endBox = () => {
    const h = 76 + (over?.stuck ? 11 : 0) + (canTakeBack() ? 20 : 0);
    return { x: W / 2 - 62, y: Math.round((H - h) / 2), w: 124, h };
  };
  const endButtons = () => {
    const { x, y, w, h } = endBox(), next = !going!.two && over?.winner === 0 && going!.level < RUNGS;
    const named = [...(canTakeBack() ? [['back', 'Take it back']] : []), ['again', next ? `Next: the ${opponentAt(game, going!.level + 1).name}` : 'Play again'], ['shut', 'See the board']];
    return named.map(([id, label], i) => ({ id, label, x: x + 10, y: y + h - 2 - (named.length - i) * 20, w: w - 20, h: 18 }));
  };
  const becomes = () => choosing!.map((move, i) => ({ move, x: W / 2 - choosing!.length * 14 + i * 28, y: H / 2 - 8, w: 26, h: 26 }));
  const on = <T extends { x: number; y: number; w: number; h: number }>(boxes: T[], x: number, y: number) => boxes.find(b => x >= b.x && y >= b.y && x < b.x + b.w && y < b.y + b.h);

  /** A finger covers more than a square of a small screen: one just beside something that could be pressed means that */
  const meant = (x: number, y: number) => {
    const square = squareAt(x, y);
    if (!finger || !canTurn) return square;
    const own = new Set(list.map(look.from)), can = new Set<number | undefined>([...own, ...list.filter(m => look.from(m) === picked).map(look.to)]);
    if (can.has(square)) return square;
    let best = square, near = REACH;
    for (const at of can) {
      if (at === undefined) continue;
      const box = seat(at), far = Math.hypot(Math.max(box.x - x, 0, x - box.x - cell), Math.max(box.y - y, 0, y - box.y - cell));
      if (far < near) [best, near] = [at, far];
    }
    return best;
  };
  /** Where the piece being dragged would land */
  const landing = (x: number, y: number) => {
    const square = meant(x, y);
    return square !== picked && list.some(m => look.from(m) === picked && look.to(m) === square) ? square : undefined;
  };

  /** A press on a square: picks up what stands there, or puts down what was picked up */
  const press = (square: number) => {
    const fits = list.filter(m => look.from(m) === undefined ? look.to(m) % across === square % across : look.from(m) === picked && look.to(m) === square);
    if (fits.length > 1) {
      choosing = fits;
      drag = undefined;
    } else if (fits.length) make(fits[0]);
    else {
      const before = picked;
      picked = list.some(m => look.from(m) === square) ? square : undefined;
      if (picked !== undefined && picked !== before) play('lift');
      return before === square ? 'again' : 'picked';
    }
    return 'moved';
  };
  const act = (id: string | undefined) => {
    if (id && !['undo', 'back', 'again'].includes(id)) play('click');
    if (id === 'undo' || id === 'back') undo();
    else if (id === 'hint') suggest();
    else if (id === 'new') leave();
    else if (id === 'again') again();
    else if (id === 'shut') shut = true;
    else if (id === 'turn') {
      turns = !turns;
      turned = turnedNow();
    }
  };

  const drawPanel = (pen: Pen) => {
    pen.rect(W, 0, PANEL, H, 'mist');
    const s = now(), turn = rules.turn(s), middle = side + wide / 2;
    let y = 4;
    if (!going!.two) {
      drawCharacter(pen, opponentAt(game, going!.level), middle - 8, y - talker.up());
      pen.middle(opponentAt(game, going!.level).name, middle, y + 18, 'black', true);
      y += 33;
    } else {
      // The first side's games won, then the other's
      const any = won[0] + won[1] > 0;
      pen.middle(any ? 'Games won' : '2 players', middle, y + 1, 'slate');
      if (any) pen.middle(`${won[0]} to ${won[1]}`, middle, y + 13, 'black', true);
      y += any ? 27 : 15;
    }
    pen.box(side, y, wide, 30, over ? 'mist' : 'white', true);
    if (over) pen.middle('Game over', middle, y + 11, 'black');
    else {
      pen.middle(going!.two ? sides[turn] : turn ? 'Thinking' : 'You are', middle, y + 6, 'black', going!.two || !!turn);
      pen.middle(going!.two ? 'to play' : turn ? '. . .' : sides[0].toLowerCase(), middle, y + 17, 'black', !going!.two && !turn);
    }
    const says = !over && look.says?.(s, list);
    if (says) pen.middle(says, middle, y + 35, 'red', true);
    if (canTurn) {
      // Who is ahead, more or less (Alex). Nothing is taken at Connect 4
      // Not the opponent's name: "Knight 1" would be a knight taken
      const names = going!.two ? sides : ['You', 'Them'];
      pen.middle('Taken', middle, y + 48, 'slate');
      takenBy(look.pieces(going!.past[0]), look.pieces(s)).forEach((taken, i) => {
        pen.text(names[i], side + 3, y + 59 + i * 11, 'black');
        pen.text(`${taken}`, side + wide - 3 - textWidth(`${taken}`, true), y + 59 + i * 11, 'black', true);
      });
    }
    for (const b of buttons()) pen.button(b.id === 'hint' && hinting ? '. . .' : b.label, b.x, b.y, b.w, b.h, pushed === b.id);
  };
  const ring = (pen: Pen, square: number, ink: Ink) => {
    const { x, y } = seat(square);
    pen.frame(x, y, cell, cell, ink);
    pen.frame(x + 1, y + 1, cell - 2, cell - 2, ink);
  };

  return {
    width,
    height: H,
    fresh: leave,
    loud: true,
    levels: {
      ...levels,
      ...opponentLevels(game),
      start: level => {
        levels.startAt(level);
        begin(false, levels.begin());
      }
    },
    key: key => {
      const plain = key.toLowerCase();
      if (!going) {
        choose(opening.key(key));
        return;
      }
      if (plain === 'u' || plain === 'z' || key === 'Backspace') undo();
      else if (plain === 'n') leave();
      else if (plain === 'h') suggest();
      const enter = key === ' ' || key === 'Enter';
      if (over) {
        if (enter) again();
        return;
      }
      if (choosing) {
        if (enter) make(choosing[0]);
        return;
      }
      const way = ({ ArrowLeft: -1, ArrowRight: 1, ArrowUp: -across, ArrowDown: across } as Record<string, number>)[key];
      if (way) {
        // As it is seen, whichever way the board is round
        const from = cursor ?? across * down - Math.ceil(across / 2), to = from + (turned ? -way : way);
        if (cursor !== undefined && (to < 0 || to >= across * down || (Math.abs(way) === 1 && Math.floor(to / across) !== Math.floor(from / across)))) return;
        cursor = cursor === undefined ? from : to;
      } else if (enter && cursor !== undefined && mine()) press(cursor);
    },
    pointer: (kind, x, y) => {
      if (kind === 'down') cursor = undefined;
      const above = going ? 2 : Math.round(H / 2) - 26;
      if (kind === 'down' && !going?.two && x > W && y >= above && y < above + 32) talker.say(going?.level ?? levels.at());
      if (!going) {
        choose(opening.pointer(kind, x, y));
        return;
      }
      const under = on([...(over && !shut && !slide ? endButtons() : []), ...buttons()], x, y)?.id;
      if (kind === 'down') {
        pushed = under;
        if (under || !mine()) return;
        if (choosing) {
          const chosen = on(becomes(), x, y);
          if (chosen) make(chosen.move);
          else choosing = picked = undefined;
          return;
        }
        const square = meant(x, y);
        if (square === undefined) picked = undefined;
        else {
          const before = picked, did = press(square);
          if (did !== 'moved' && picked !== undefined) drag = { x, y, moved: false };
          // Pressed again and not dragged, it is put back as the press lets go
          if (did === 'again' && before !== undefined && drag) putBack = true;
        }
        return;
      }
      if (kind === 'up' && pushed) {
        const was = pushed;
        pushed = undefined;
        if (was === under) act(was);
        return;
      }
      if (!drag) return;
      if (drag.moved || Math.hypot(x - drag.x, y - drag.y) > (finger ? 6 : 3)) drag = { x, y, moved: true };
      if (kind !== 'up') return;
      const { moved } = drag, square = landing(x, y), back = putBack;
      putBack = false;
      if (moved && square !== undefined) press(square);
      else if (!moved && back) picked = undefined;
      drag = undefined;
    },
    step: dt => {
      const hops = talker.step(dt);
      if (!going || (hops && !slide)) return hops ? 'changed' : 'rest';
      if (slide) {
        slide.time += dt;
        if (slide.time < slide.long) return 'changed';
        play(slide.lands);
        next = slide.then && { sound: slide.then, wait: AFTER };
        slide = undefined;
        return 'changed';
      }
      if (next) {
        if ((next.wait -= dt) > 0) return 'busy';
        play(next.sound);
        next = undefined;
        return 'changed';
      }
      sinceMove += dt;
      if (over && over.winner === undefined && tied < PARADE) {
        if (marches(tied, dt)) play('parade');
        tied += dt;
        return 'changed';
      }
      if (turned !== turnedNow() && !over) {
        if (sinceMove < LOOK) return 'busy';
        turned = !turned;
        return 'changed';
      }
      if (hinting) {
        for (const end = performance.now() + SLICE; performance.now() < end;) {
          const next = hinting.next();
          if (!next.done) continue;
          hint = next.value;
          hinting = undefined;
          return 'changed';
        }
        return 'busy';
      }
      if (over || going.two || rules.turn(now()) === 0) return 'rest';
      if (answer === undefined) {
        thinking ??= think(rules, now(), look.skills[Math.min(look.skills.length, going.level) - 1], Math.random, seen);
        for (const end = performance.now() + SLICE; performance.now() < end;) {
          const next = thinking.next();
          if (!next.done) continue;
          answer = next.value;
          break;
        }
      }
      if (answer === undefined || sinceMove < PAUSE) return 'busy';
      make(answer);
      return 'changed';
    },
    draw: pen => {
      pen.rect(0, 0, W, H, 'black');
      const s = going ? now() : rules.start(), pieces = look.pieces(s), last = going?.made.at(-1);
      look.ground(pen, turned);
      if (last !== undefined && look.from(last) !== undefined) for (const at of [look.from(last)!, look.to(last)]) ring(pen, at, 'yellow');
      const moving = slide && look.to(slide.move), held = drag?.moved ? picked : undefined;
      for (let i = 0; i < pieces.length; i++) if (pieces[i] && i !== moving && i !== held) {
        const { x, y } = seat(i);
        look.piece(pen, pieces[i], x + cell / 2, y + cell / 2);
      }
      if (slide && moving !== undefined) {
        const to = seat(moving), first = look.from(slide.move), part = Math.min(1, slide.time / slide.long);
        // One that is dropped speeds up as it falls
        const from = first === undefined ? { x: to.x, y: -cell } : seat(first), gone = first === undefined ? part * part : part;
        look.piece(pen, pieces[moving], Math.round(from.x + (to.x - from.x) * gone) + cell / 2, Math.round(from.y + (to.y - from.y) * gone) + cell / 2);
      }
      look.front?.(pen);
      if (going) {
        if (!slide) for (const at of look.marks?.(s) ?? []) ring(pen, at, 'red');
        if (hint !== undefined && !slide) {
          const from = look.from(hint);
          if (from !== undefined) ring(pen, from, 'orange');
          ring(pen, look.to(hint), 'orange');
        }
        if (picked !== undefined && !slide) {
          ring(pen, picked, 'purple');
          for (const m of list) if (look.from(m) === picked) {
            const at = look.to(m), { x, y } = seat(at);
            if (pieces[at]) ring(pen, at, 'purple');
            else disc(pen, x + cell / 2, y + cell / 2, 3.5, 'purple');
          }
        }
        if (cursor !== undefined && mine()) {
          const { x, y } = seat(cursor);
          pen.frame(x + 2, y + 2, cell - 4, cell - 4, 'black');
          pen.frame(x + 3, y + 3, cell - 6, cell - 6, 'orange');
        }
        const lands = held === undefined ? undefined : landing(drag!.x, drag!.y);
        if (lands !== undefined) ring(pen, lands, 'white');
        if (held !== undefined) look.piece(pen, pieces[held], Math.round(drag!.x), Math.round(drag!.y) - (finger ? 13 : 0));
        drawPanel(pen);
      } else {
        pen.rect(W, 0, PANEL, H, 'mist');
        drawNext(pen, game, levels.at(), side + wide / 2, Math.round(H / 2) - 22, 'black', 'slate', talker.up());
        opening.draw(pen);
      }
      if (choosing) {
        const boxes = becomes(), x = boxes[0].x - 6;
        pen.box(x, H / 2 - 24, choosing.length * 28 + 10, 48, 'mist');
        pen.frame(x, H / 2 - 24, choosing.length * 28 + 10, 48, 'black');
        pen.middle('Make it a', W / 2, H / 2 - 19, 'black', true);
        for (const b of boxes) {
          pen.box(b.x, b.y, b.w, b.h, 'white');
          look.piece(pen, look.into!(b.move)! * (rules.turn(s) ? -1 : 1), b.x + b.w / 2, b.y + b.h / 2);
        }
      }
      if (over && over.winner === undefined && !slide && tied < PARADE) pen.within(EDGE, H - EDGE - 28, W - EDGE * 2, 28, pen => {
        pen.box(0, 0, W - EDGE * 2, 28, 'mist');
        drawParade(pen, CASTS[game], tied, W - EDGE * 2, 11);
      });
      if (!over || shut || slide) return;
      const box = endBox();
      pen.box(box.x, box.y, box.w, box.h, 'mist');
      pen.frame(box.x, box.y, box.w, box.h, 'black');
      const { winner } = over, who = over.stuck ? 'Stalemate: a tie!' : winner === undefined ? 'It\'s a tie!' : going!.two ? `${sides[winner]} wins!` : winner ? `The ${opponentAt(game, going!.level).name} won` : 'You won!';
      pen.middle(who, W / 2, box.y + 7, 'black', true);
      if (over.stuck) {
        // Why it isn't a win, which the word alone didn't tell Alex
        const turn = rules.turn(s);
        pen.middle(`${going!.two ? `${sides[turn]}'s` : turn ? 'Their' : 'Your'} king is stuck,`, W / 2, box.y + 20, 'slate');
        pen.middle('but not in check', W / 2, box.y + 31, 'slate');
      } else pen.middle(going!.two && winner !== undefined ? `${sides[0]} ${won[0]}, ${sides[1]} ${won[1]}` : over.why, W / 2, box.y + 20, 'slate');
      for (const b of endButtons()) pen.button(b.label, b.x, b.y, b.w, b.h, pushed === b.id);
    }
  };
};
