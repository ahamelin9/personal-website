// A game on a board, for two: against the computer or somebody beside you.
// The rules are in checkers.ts, chess.ts and connect.ts, how the computer
// thinks in think.ts, and each game's looks in boardgames.ts. This is what
// they share: picking up a piece, whose turn it is, Undo, and a game left
// part way.
import { createLevels } from './levels';
import { createOpening, drawOpponent, opponentAt, opponentLevels, OPPONENTS, type Choice } from './opponents';
import type { Ink, Pen } from './pen';
import type { BoardGame, Host, KeptBoard, Program } from './program';
import { disc } from './shapes';
import { think, type Ended, type Rules, type Skill } from './think';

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
/** How long it may think before the page has its turn again, in milliseconds */
const SLICE = 7;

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

  let going: Going<S, M> | undefined, over: (Ended & { winner?: 0 | 1 }) | undefined;
  /** The box that says who won is out of the way, to look at the board */
  let shut = false;
  let picked: number | undefined, drag: { x: number; y: number; moved: boolean } | undefined;
  /** Moves alike but for what the pawn becomes: the player chooses */
  let choosing: M[] | undefined;
  let slide: { move: M; time: number } | undefined, sinceMove = 0;
  let thinking: Generator<void, M> | undefined, answer: M | undefined;
  /** The board turns round for the second player, unless they would rather it didn't */
  let turns = true, turned = false;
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
    const s = now(), end = rules.ended(s, list) ?? (seen(s) > 2 ? { lost: false, why: 'The same position three times' } : undefined);
    over = end && { ...end, winner: end.lost ? (rules.turn(s) ? 0 : 1) : undefined };
    shut = false;
    picked = drag = choosing = thinking = answer = undefined;
    // A piece that has to go on taking is in hand already
    const only = new Set(list.map(look.from));
    if (!over && going!.made.length && rules.turn(going!.past[going!.past.length - 2]) === rules.turn(s) && only.size === 1) [picked] = only;
  };
  const store = () => {
    const kept: KeptBoard | undefined = going && going.made.length && !over ? { two: going.two, level: going.level, moves: going.made.map(look.code) } : undefined;
    if (kept) disk.boards[game] = kept;
    else delete disk.boards[game];
  };
  const begin = (two: boolean, level: number) => {
    going = { two, level, past: [rules.start()], made: [] };
    slide = undefined;
    turned = false;
    takeStock();
  };
  const goOn = () => {
    const kept = disk.boards[game], again = kept && replay(look, kept.moves);
    if (!again) {
      delete disk.boards[game];
      return;
    }
    going = { two: kept.two, level: Math.min(OPPONENTS.length, kept.level), ...again };
    // Beating the one it was begun against is what counts
    levels.startAt(going.level);
    takeStock();
    turned = turnedNow();
  };
  const turnedNow = () => canTurn && !!going?.two && turns && rules.turn(now()) === 1;
  const choose = (choice: Choice | undefined) => {
    if (choice === 'keep') goOn();
    else if (choice) begin(choice === 'two', levels.begin());
    if (choice) play('click');
  };
  const leave = () => {
    going = over = undefined;
    slide = undefined;
    levels.begin();
  };
  const make = (move: M) => {
    const s = now(), taking = rules.takes(s, move) > 0;
    going!.made.push(move);
    going!.past.push(rules.play(s, move));
    // One that was dragged is there already
    slide = { move, time: drag?.moved ? SLIDE : 0 };
    sinceMove = 0;
    takeStock();
    store();
    if (!over) {
      play(taking ? 'bite' : 'land');
      return;
    }
    const lost = !going!.two && over.winner === 1;
    play(over.winner === undefined ? 'row' : lost ? 'over' : 'four');
    if (going!.two || over.winner !== 0) return;
    levels.won();
    levels.reach(Math.min(OPPONENTS.length, going!.level + 1));
  };
  const undo = () => {
    // A win has been counted
    if (!going || slide || !going.made.length || (over?.winner === 0 && !going.two)) return;
    const mid = () => going!.made.length > 0 && rules.turn(going!.past[going!.past.length - 2]) === rules.turn(now());
    do {
      going.made.pop();
      going.past.pop();
    } while (going.made.length && (mid() || (!going.two && rules.turn(now()) === 1)));
    takeStock();
    store();
    turned = turnedNow();
    play('turn');
  };
  const again = () => {
    if (going!.two) begin(true, going!.level);
    else {
      // On to the next one, once this one is beaten
      if (over?.winner === 0) levels.startAt(Math.min(OPPONENTS.length, going!.level + 1));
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
    const named = [...(canTurn && going?.two ? [['turn', turns ? 'Turning' : 'Still']] : []), ['undo', 'Undo'], ['new', 'New']];
    return named.map(([id, label], i) => ({ id, label, x: side, y: H - (named.length - i) * 21, w: wide, h: 18 }));
  };
  const END = { x: W / 2 - 62, y: H / 2 - 38, w: 124, h: 76 };
  const endButtons = () => [{ id: 'again', label: !going!.two && over?.winner === 0 && going!.level < OPPONENTS.length ? `Next: the ${opponentAt(going!.level + 1).name}` : 'Play again', x: END.x + 10, y: END.y + 34, w: END.w - 20, h: 18 }, { id: 'shut', label: 'See the board', x: END.x + 10, y: END.y + 54, w: END.w - 20, h: 18 }];
  const becomes = () => choosing!.map((move, i) => ({ move, x: W / 2 - choosing!.length * 14 + i * 28, y: H / 2 - 8, w: 26, h: 26 }));
  const on = <T extends { x: number; y: number; w: number; h: number }>(boxes: T[], x: number, y: number) => boxes.find(b => x >= b.x && y >= b.y && x < b.x + b.w && y < b.y + b.h);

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
      return before === square ? 'again' : 'picked';
    }
    return 'moved';
  };
  const act = (id: string | undefined) => {
    if (id === 'undo') undo();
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
      drawOpponent(pen, going!.level, middle - 8, y);
      pen.middle(opponentAt(going!.level).name, middle, y + 18, 'black', true);
      y += 33;
    } else {
      pen.middle('2 players', middle, y + 1, 'slate');
      y += 15;
    }
    pen.box(side, y, wide, 30, over ? 'mist' : 'white', true);
    if (over) pen.middle('Game over', middle, y + 11, 'black');
    else {
      pen.middle(going!.two ? sides[turn] : turn ? 'Thinking' : 'You are', middle, y + 6, 'black', going!.two || !!turn);
      pen.middle(going!.two ? 'to play' : turn ? '. . .' : sides[0].toLowerCase(), middle, y + 17, 'black', !going!.two && !turn);
    }
    const says = !over && look.says?.(s, list);
    if (says) pen.middle(says, middle, y + 36, 'red', true);
    for (const b of buttons()) pen.button(b.label, b.x, b.y, b.w, b.h, pushed === b.id);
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
      ...opponentLevels,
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
        const square = squareAt(x, y);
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
      const { moved } = drag, square = squareAt(x, y), back = putBack;
      putBack = false;
      if (moved && square !== undefined && square !== picked && list.some(m => look.from(m) === picked && look.to(m) === square)) press(square);
      else if (!moved && back) picked = undefined;
      drag = undefined;
    },
    step: dt => {
      if (!going) return 'rest';
      if (slide) {
        slide.time += dt;
        if (slide.time < SLIDE) return 'changed';
        slide = undefined;
        return 'changed';
      }
      sinceMove += dt;
      if (turned !== turnedNow() && !over) {
        if (sinceMove < LOOK) return 'busy';
        turned = !turned;
        return 'changed';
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
        const to = seat(moving), first = look.from(slide.move), part = Math.min(1, slide.time / SLIDE);
        // One that is dropped speeds up as it falls
        const from = first === undefined ? { x: to.x, y: -cell } : seat(first), gone = first === undefined ? part * part : part;
        look.piece(pen, pieces[moving], Math.round(from.x + (to.x - from.x) * gone) + cell / 2, Math.round(from.y + (to.y - from.y) * gone) + cell / 2);
      }
      look.front?.(pen);
      if (going) {
        if (!slide) for (const at of look.marks?.(s) ?? []) ring(pen, at, 'red');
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
        if (held !== undefined) look.piece(pen, pieces[held], Math.round(drag!.x), Math.round(drag!.y) - (finger ? 8 : 0));
        drawPanel(pen);
      } else {
        pen.rect(W, 0, PANEL, H, 'mist');
        OPPONENTS.forEach((_, i) => drawOpponent(pen, i + 1, side + wide / 2 - 8, 8 + i * Math.floor((H - 12) / OPPONENTS.length)));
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
      if (!over || shut || slide) return;
      pen.box(END.x, END.y, END.w, END.h, 'mist');
      pen.frame(END.x, END.y, END.w, END.h, 'black');
      const { winner } = over, who = winner === undefined ? 'A draw' : going!.two ? `${sides[winner]} wins!` : winner ? `The ${opponentAt(going!.level).name} won` : 'You won!';
      pen.middle(who, W / 2, END.y + 7, 'black', true);
      pen.middle(over.why, W / 2, END.y + 20, 'slate');
      for (const b of endButtons()) pen.button(b.label, b.x, b.y, b.w, b.h, pushed === b.id);
    }
  };
};
