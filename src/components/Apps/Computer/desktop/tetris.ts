// Tetris: turn the falling pieces, fill whole rows. The rules are plain
// functions, apart from the drawing. A level changes the pieces' colours and the
// speed, and from the third a game picked there begins with messy rows to dig
// out of (Alex, 2026-12-29).
import { glyph, textWidth } from './font';
import { createLevels, toGo } from './levels';
import type { Ink, Pen } from './pen';
import type { Host, Program } from './program';

export const WELL = { w: 10, h: 20 };
const CELL = 9;

/** Each piece in its own square, as it appears; turning it turns the square */
const PIECES = {
  i: { ink: 'sky', rows: ['....', 'xxxx', '....', '....'] },
  o: { ink: 'yellow', rows: ['xx', 'xx'] },
  t: { ink: 'purple', rows: ['.x.', 'xxx', '...'] },
  s: { ink: 'green', rows: ['.xx', 'xx.', '...'] },
  z: { ink: 'red', rows: ['xx.', '.xx', '...'] },
  j: { ink: 'blue', rows: ['x..', 'xxx', '...'] },
  l: { ink: 'orange', rows: ['..x', 'xxx', '...'] }
} as const satisfies Record<string, { ink: Ink; rows: string[] }>;
export type PieceId = keyof typeof PIECES;
const IDS = Object.keys(PIECES) as PieceId[];
/** The pieces' colours at each level, in the order above, then round again */
export const COLOURS: Ink[][] = [
  Object.values(PIECES).map(p => p.ink),
  ['pink', 'white', 'orange', 'teal', 'purple', 'sky', 'yellow'],
  ['lime', 'yellow', 'green', 'teal', 'sky', 'brown', 'white'],
  ['yellow', 'orange', 'red', 'pink', 'brown', 'white', 'purple'],
  ['sky', 'white', 'blue', 'teal', 'purple', 'silver', 'pink']
];

export interface Falling { id: PieceId; x: number; y: number; turns: number }
export interface TetrisGame {
  /** What has landed, row by row from the top */
  well: (PieceId | undefined)[][];
  piece: Falling;
  /** Those to come, the next one first */
  queue: PieceId[];
  kept?: PieceId;
  /** One swap for each piece */
  swapped: boolean;
  score: number;
  /** The level it began at, and the rows filled since */
  from: number;
  lines: number;
  /** `level`: the next one has begun, and a countdown runs before anything falls */
  state: 'waiting' | 'playing' | 'clearing' | 'level' | 'over';
  /** Full rows, shown for a moment before they go */
  full: number[];
  /** Seconds since it last fell, since it touched down, and into a clearing or a countdown */
  fall: number;
  rest: number;
  clock: number;
  /** Moves made while touching down: enough of them and it lands anyway */
  fidgets: number;
  /** Pieces landed so far */
  landed: number;
}

type Chance = () => number;
export const levelOf = (game: TetrisGame) => game.from + Math.floor(game.lines / 10);
const coloursOf = (level: number) => COLOURS[(level - 1) % COLOURS.length];
const inkOf = (game: TetrisGame, id: PieceId) => coloursOf(levelOf(game))[IDS.indexOf(id)];

/** The squares a piece fills */
export const squares = ({ id, x, y, turns }: Falling) => {
  const { rows } = PIECES[id], n = rows.length, list: { x: number; y: number }[] = [];
  rows.forEach((row, ry) => [...row].forEach((c, rx) => {
    if (c !== 'x') return;
    let px = rx, py = ry;
    for (let i = 0; i < turns; i++) [px, py] = [n - 1 - py, px];
    list.push({ x: x + px, y: y + py });
  }));
  return list;
};
const fits = (game: TetrisGame, piece: Falling) => squares(piece).every(s => s.x >= 0 && s.x < WELL.w && s.y < WELL.h && !game.well[s.y]?.[s.x]);

/** All seven in a mixed order, so none is ever long away */
const bag = (chance: Chance) => {
  const left = [...IDS];
  return IDS.map(() => left.splice(Math.floor(chance() * left.length), 1)[0]);
};
const drop = (id: PieceId): Falling => ({ id, x: Math.floor((WELL.w - PIECES[id].rows.length) / 2), y: id === 'i' ? -1 : 0, turns: 0 });
const bring = (game: TetrisGame, id: PieceId) => {
  game.piece = drop(id);
  game.fall = game.rest = game.fidgets = 0;
  if (!fits(game, game.piece)) game.state = 'over';
};
const bringNext = (game: TetrisGame, chance: Chance) => {
  const id = game.queue.shift()!;
  if (game.queue.length < 7) game.queue.push(...bag(chance));
  game.swapped = false;
  bring(game, id);
};
const emptyRow = () => Array<PieceId | undefined>(WELL.w).fill(undefined);

/** Rows already there when a game begins at that level, a quarter of the well at most (Alex: seven looked too hard). Going up in a game adds none */
const messAt = (level: number) => (level < 3 ? 0 : Math.min(5, level - 1));
/** A little over half full, and never quite */
const messyRow = (chance: Chance) => {
  const row = emptyRow().map(() => (chance() < 0.6 ? IDS[Math.floor(chance() * IDS.length)] : undefined));
  row[Math.floor(chance() * WELL.w)] = undefined;
  return row;
};
/** Rows left to fill before the next level */
export const rowsToGo = (game: TetrisGame) => 10 - (game.lines % 10);

export const newTetris = (from = 1, chance: Chance = Math.random): TetrisGame => {
  const [first, ...queue] = [...bag(chance), ...bag(chance)], clear = WELL.h - messAt(from);
  return {
    well: Array.from({ length: WELL.h }, (_, y) => (y < clear ? emptyRow() : messyRow(chance))), piece: drop(first), queue, swapped: false, score: 0, from, lines: 0,
    state: 'waiting', full: [], fall: 0, rest: 0, clock: 0, fidgets: 0, landed: 0
  };
};

/** Moves the piece if there is room; false if there isn't */
export const shift = (game: TetrisGame, dx: number, dy = 0) => {
  const to = { ...game.piece, x: game.piece.x + dx, y: game.piece.y + dy };
  if (game.state !== 'playing' || !fits(game, to)) return false;
  game.piece = to;
  if (dy) game.fall = game.rest = 0;
  else if (game.fidgets++ < 15) game.rest = 0;
  return true;
};
/** Turned where it is, or nudged to where it fits: off a wall, or up off the floor */
export const turn = (game: TetrisGame, by: 1 | 3 = 1) => {
  if (game.state !== 'playing') return;
  const { piece } = game;
  for (const [dx, dy] of [[0, 0], [-1, 0], [1, 0], [0, -1], [-1, -1], [1, -1], [-2, 0], [2, 0], [0, -2]]) {
    const to = { ...piece, x: piece.x + dx, y: piece.y + dy, turns: (piece.turns + by) % 4 };
    if (!fits(game, to)) continue;
    game.piece = to;
    if (game.fidgets++ < 15) game.rest = 0;
    return;
  }
};
/** How far down it would land */
const landing = (game: TetrisGame) => {
  let y = game.piece.y;
  while (fits(game, { ...game.piece, y: y + 1 })) y++;
  return y;
};

const land = (game: TetrisGame, chance: Chance) => {
  const cells = squares(game.piece);
  game.landed++;
  for (const s of cells) if (s.y >= 0) game.well[s.y][s.x] = game.piece.id;
  if (cells.some(s => s.y < 0)) {
    game.state = 'over';
    return;
  }
  game.full = game.well.flatMap((row, y) => (row.every(Boolean) ? [y] : []));
  if (!game.full.length) {
    bringNext(game, chance);
    return;
  }
  game.score += [0, 100, 300, 500, 800][game.full.length] * levelOf(game);
  game.state = 'clearing';
  game.clock = 0;
};
export const slam = (game: TetrisGame, chance: Chance = Math.random) => {
  if (game.state !== 'playing') return;
  const y = landing(game);
  game.score += (y - game.piece.y) * 2;
  game.piece = { ...game.piece, y };
  land(game, chance);
};
/** Puts the piece by for later, and takes the one put by before */
export const keep = (game: TetrisGame, chance: Chance = Math.random) => {
  if (game.state !== 'playing' || game.swapped) return;
  const { kept } = game;
  game.kept = game.piece.id;
  if (kept) bring(game, kept);
  else bringNext(game, chance);
  game.swapped = true;
};

/** Seconds to fall one row */
const pace = (level: number) => Math.max(0.03, (0.8 - (level - 1) * 0.007) ** (level - 1));

/** A new level stops the game to say so, then counts 3, 2, 1, this many seconds each (Alex) */
const COUNT = 1;
export const countOf = (game: TetrisGame) => 3 - Math.floor(game.clock / COUNT);

export const stepTetris = (game: TetrisGame, dt: number, chance: Chance = Math.random) => {
  if (game.state === 'clearing') {
    game.clock += dt;
    if (game.clock < 0.3) return;
    game.well = game.well.filter((_, y) => !game.full.includes(y));
    while (game.well.length < WELL.h) game.well.unshift(emptyRow());
    const level = levelOf(game);
    game.lines += game.full.length;
    game.full = [];
    game.state = 'playing';
    bringNext(game, chance);
    // Not if that was the end of it
    if (levelOf(game) > level && fits(game, game.piece)) Object.assign(game, { state: 'level', clock: 0 });
    return;
  }
  if (game.state === 'level') {
    game.clock += dt;
    if (countOf(game) <= 0) game.state = 'playing';
    return;
  }
  if (game.state !== 'playing') return;
  if (!fits(game, { ...game.piece, y: game.piece.y + 1 })) {
    game.rest += dt;
    if (game.rest > 0.5) land(game, chance);
    return;
  }
  game.fall += dt;
  for (const each = pace(levelOf(game)); game.fall >= each;) {
    const left = game.fall - each;
    if (!shift(game, 0, 1)) return;
    game.fall = left;
  }
};

// ---- Drawing
const FRAME = 2, WIDE = WELL.w * CELL + FRAME * 2, TALL = WELL.h * CELL + FRAME * 2, PANEL = WIDE + 6;
const WIDTH = PANEL + 68;
const BUTTONS = [
  { label: 'Left', x: PANEL, y: 143 }, { label: 'Right', x: PANEL + 33, y: 143 },
  { label: 'Turn', x: PANEL, y: 164 }, { label: 'Down', x: PANEL + 33, y: 164 }
] as const;
const BUTTON = { w: 31, h: 18 };

const drawPreview = (pen: Pen, game: TetrisGame, id: PieceId | undefined, x: number, y: number) => {
  pen.box(x, y, 64, 25, 'black', true);
  if (!id) return;
  const cells = squares({ id, x: 0, y: 0, turns: 0 }), xs = cells.map(s => s.x), ys = cells.map(s => s.y);
  const left = x + 32 - ((Math.min(...xs) + Math.max(...xs) + 1) * CELL) / 2, top = y + 12.5 - ((Math.min(...ys) + Math.max(...ys) + 1) * CELL) / 2;
  for (const s of cells) pen.box(Math.round(left) + s.x * CELL, Math.round(top) + s.y * CELL, CELL, CELL, inkOf(game, id));
};

/** A level as it begins, small: a piece in its colours, and the messy rows, to scale: a row here is two of the well's. A digit is a piece's place in PIECES */
const SMALL = { w: 24, h: 30 }, MESS = ['35.201.4', '1604.3.2', '.5.62140'];
const drawSmall = (pen: Pen, level: number) => {
  pen.rect(0, 0, SMALL.w, SMALL.h, 'black');
  const clear = MESS.length - Math.ceil(messAt(level) / 2);
  const rows = ['', '...2', '..222', '', '', '', '', ...MESS.map((row, i) => (i < clear ? '' : row))];
  rows.forEach((row, y) => [...row].forEach((c, x) => { if (c !== '.') pen.rect(x * 3, y * 3, 2, 2, coloursOf(level)[Number(c)]); }));
};

/** Lettering with every dot that many across */
const big = (pen: Pen, text: string, middle: number, y: number, size: number, ink: Ink) => {
  let x = Math.round(middle - (textWidth(text, false) * size) / 2);
  for (const letter of text) {
    const { width, runs } = glyph(letter, false);
    for (const [dx, dy, length] of runs) pen.rect(x + dx * size, y + dy * size, length * size, size, ink);
    x += (width + 1) * size;
  }
};

/** Held to one side, a piece waits this long and then slides a square this often; down has no wait */
const SLIDE = { wait: 0.17, each: 0.045 };

export const createTetris = ({ disk, held, play, finger, pick }: Host): Program => {
  const levels = createLevels(disk, 'tetris', WIDE / 2, FRAME + 96, pick);
  let game = newTetris(levels.begin()), down: string | undefined;
  /** The side last asked for, and seconds until it slides again that way, and down */
  let side: -1 | 1 = 1, sideIn = 0, downIn = 0;
  const isHeld = (way: 'Left' | 'Right' | 'Down', letter: string) => held.has(`Arrow${way}`) || held.has(letter) || down === way;
  const slide = (way: -1 | 1) => {
    side = way;
    sideIn = SLIDE.wait;
    shift(game, way);
  };
  const spin = (by: 1 | 3) => {
    const { turns } = game.piece;
    turn(game, by);
    if (game.piece.turns !== turns) play('turn');
  };
  /** Says what came of a piece that has just landed */
  const heard = (landed: number) => {
    if (game.landed === landed) return;
    if (game.state === 'over') play(levels.ended(game.score));
    else if (game.full.length) play(game.full.length === 4 ? 'four' : 'row');
    else play('land');
  };
  const fresh = () => { game = newTetris(levels.begin()); };
  /** Anything starts it, or starts it again; true if that is all it did */
  const begin = () => {
    if (game.state === 'over') {
      fresh();
      return true;
    }
    if (game.state !== 'waiting') return false;
    game.state = 'playing';
    play('goTetris');
    sideIn = downIn = SLIDE.wait;
    return true;
  };
  const softly = () => { if (shift(game, 0, 1)) game.score++; };
  const lower = () => {
    downIn = SLIDE.each;
    softly();
  };
  const drop = () => {
    const { landed } = game;
    slam(game);
    heard(landed);
  };
  const hold = () => {
    const { swapped } = game;
    keep(game);
    if (game.swapped !== swapped) play('hold');
  };
  const doing: Record<string, () => void> = {
    ArrowLeft: () => slide(-1), a: () => slide(-1), Left: () => slide(-1),
    ArrowRight: () => slide(1), d: () => slide(1), Right: () => slide(1),
    ArrowDown: lower, s: lower, Down: lower,
    ArrowUp: () => spin(1), w: () => spin(1), x: () => spin(1), Turn: () => spin(1),
    z: () => spin(3),
    // On a keyboard only: a Drop button was too easy to hit by accident (Alex, 2026-12-29)
    ' ': drop,
    c: hold
  };
  return {
    width: WIDTH,
    height: TALL,
    fresh,
    levels: {
      ...levels,
      start: level => {
        levels.startAt(level);
        fresh();
      },
      goal: () => 'clear 10 rows',
      picture: { ...SMALL, draw: drawSmall }
    },
    loud: true,
    playing: () => game.state !== 'waiting' && game.state !== 'over',
    pad: { ways: ['Left', 'Right', 'Down'], acts: [{ label: 'Turn', key: 'ArrowUp' }, { label: 'Hold', key: 'c' }] },
    key: key => {
      const act = doing[key.length === 1 ? key.toLowerCase() : key];
      if (game.state === 'over' && key !== ' ' && key !== 'Enter') return;
      if ((act || key === 'Enter') && !begin()) act?.();
    },
    pointer: (kind, x, y) => {
      if (kind === 'up') down = undefined;
      if (kind === 'down' && game.state === 'waiting' && levels.press(x, y)) return;
      if (kind !== 'down' || begin()) return;
      const button = BUTTONS.find(b => x >= b.x && x < b.x + BUTTON.w && y >= b.y && y < b.y + BUTTON.h);
      down = button?.label;
      if (button) doing[button.label]();
      else if (x < WIDE) spin(1);
      else if (y >= 49 && y < 88) hold();
    },
    step: dt => {
      if (game.state === 'waiting' || game.state === 'over') return 'rest';
      const look = () => `${game.piece.x} ${game.piece.y} ${game.piece.id} ${game.state} ${game.score} ${game.state === 'level' ? countOf(game) : ''}`;
      const before = look(), { landed, state } = game, count = countOf(game), level = levelOf(game);
      const left = isHeld('Left', 'a'), right = isHeld('Right', 'd');
      if (left !== right) side = left ? -1 : 1;
      if (left || right) for (sideIn -= dt; sideIn <= 0; sideIn += SLIDE.each) shift(game, side);
      if (isHeld('Down', 's')) for (downIn -= dt; downIn <= 0; downIn += SLIDE.each) softly();
      stepTetris(game, dt);
      heard(landed);
      if (levelOf(game) > level) {
        levels.reach(levelOf(game), game.score);
        play('level');
      } else if (state === 'level') {
        if (game.state === 'playing') play('go');
        else if (countOf(game) !== count) play('count');
      }
      levels.score(game.score);
      return game.state === 'clearing' || before !== look() ? 'changed' : 'busy';
    },
    draw: pen => {
      pen.rect(0, 0, WIDTH, TALL, 'mist');
      pen.box(0, 0, WIDE, TALL, 'black', true);
      pen.within(FRAME, FRAME, WELL.w * CELL, WELL.h * CELL, well => {
        for (let y = 1; y < WELL.h; y++) for (let x = 1; x < WELL.w; x++) well.rect(x * CELL, y * CELL, 1, 1, 'slate');
        game.well.forEach((row, y) => {
          if (game.full.includes(y) && Math.floor(game.clock * 14) % 2 === 0) {
            well.rect(0, y * CELL, WELL.w * CELL, CELL, 'white');
            return;
          }
          row.forEach((id, x) => { if (id) well.box(x * CELL, y * CELL, CELL, CELL, inkOf(game, id)); });
        });
        if (game.state === 'playing') {
          // Where it would land, as an outline
          for (const s of squares({ ...game.piece, y: landing(game) })) well.frame(s.x * CELL + 1, s.y * CELL + 1, CELL - 2, CELL - 2, 'slate');
        }
        if (game.state !== 'clearing') for (const s of squares(game.piece)) well.box(s.x * CELL, s.y * CELL, CELL, CELL, inkOf(game, game.piece.id));
        if (game.state === 'level') {
          well.box(1, 48, WELL.w * CELL - 2, 62, 'mist');
          well.frame(1, 48, WELL.w * CELL - 2, 62, 'purple');
          big(well, `Level ${levelOf(game)}`, (WELL.w * CELL) / 2, 56, 2, 'purple');
          big(well, `${countOf(game)}`, (WELL.w * CELL) / 2, 78, 3, 'black');
        }
        if (game.state !== 'waiting' && game.state !== 'over') return;
        const over = game.state === 'over';
        well.box(1, 62, WELL.w * CELL - 2, over ? 46 : 54, 'mist');
        well.middle(over ? levels.overText() : 'Tetris', (WELL.w * CELL) / 2, over ? 70 : 67, 'black', true);
        well.middle(over ? (finger ? 'Tap' : 'Click or space') : finger ? 'Tap to start' : 'Arrow or click', (WELL.w * CELL) / 2, over ? 84 : 81, 'slate');
        if (over) well.middle('to play again', (WELL.w * CELL) / 2, 95, 'slate');
      });
      if (game.state === 'waiting') levels.draw(pen);
      pen.text('Next', PANEL, 3, 'black', true);
      drawPreview(pen, game, game.queue[0], PANEL, 14);
      pen.text('Hold (C)', PANEL, 46, 'black', true);
      drawPreview(pen, game, game.kept, PANEL, 57);
      [`Score ${game.score}`, `Best ${disk.best.tetris}`, `Level ${levelOf(game)}`, toGo(rowsToGo(game), 'row')].forEach((line, i) => pen.text(line, PANEL, 90 + i * 12, i === 1 ? 'slate' : 'black'));
      for (const b of BUTTONS) pen.button(b.label, b.x, b.y, BUTTON.w, BUTTON.h, down === b.label);
    }
  };
};
