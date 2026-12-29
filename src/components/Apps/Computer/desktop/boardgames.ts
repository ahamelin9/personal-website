// What Checkers, Chess and Connect 4 look like, handed to the board they share
// (board.ts). The pieces are drawn here.
import { createBoard } from './board';
import { CHECKERS, CHECKERS_SKILLS } from './checkers';
import { BISHOP, CHESS, CHESS_SKILLS, inCheck, KING, KNIGHT, PAWN, QUEEN, ROOK } from './chess';
import { CONNECT, CONNECT_SKILLS, fourIn, RACK } from './connect';
import type { Ink, Pen } from './pen';
import type { Host } from './program';
import { chords, disc } from './shapes';

const CELL = 24, EDGE = 2;
/** The board turned round looks the same: a light corner is on the right either way */
const squares = (light: Ink, dark: Ink) => (pen: Pen) => {
  for (let i = 0; i < 64; i++) pen.rect(EDGE + (i % 8) * CELL, EDGE + (i >> 3) * CELL, CELL, CELL, (i + (i >> 3)) % 2 ? dark : light);
};

const CROWN = ['k...k...k', 'yk.kyk.ky', 'yykyyykyy', 'yyyyyyyyy', 'kkkkkkkkk'];
export const drawMan = (pen: Pen, piece: number, x: number, y: number) => {
  const red = piece > 0;
  disc(pen, x, y + 1.5, 9.5, 'black');
  disc(pen, x, y - 0.5, 8.5, red ? 'red' : 'white');
  disc(pen, x, y - 0.5, 6, red ? 'brown' : 'silver');
  disc(pen, x, y - 0.5, 5, red ? 'red' : 'white');
  if (Math.abs(piece) === 2) pen.sprite(CROWN, x - 5, y - 3, { y: red ? 'yellow' : 'orange', k: red ? 'yellow' : 'orange' });
};

const PIECES: Record<number, readonly string[]> = {
  [PAWN]: ['.....kkk.....', '....kwwwk....', '...kwwwwwk...', '...kwwwwwk...', '....kwwwk....', '...kkkkkkk...', '....kwwwk....', '....kwwwk....', '...kwwwwwk...', '..kwwwwwwwk..', '.kkkkkkkkkkk.', '.kwwwwwwwwwk.', '.kkkkkkkkkkk.'],
  [KNIGHT]: ['.....k.k.......', '....kwkwkk.....', '....kwwwwwkk...', '...kwwwwwwwwk..', '..kwwkwwwwwwwk.', '..kwwwwwwwwwwk.', '.kwwwwwwwwwwwwk', 'kwwwwwwwkwwwwwk', 'kwkwwwkkkwwwwwk', '.kkkkk.kwwwwwwk', '......kwwwwwwwk', '.....kwwwwwwwk.', '....kwwwwwwwwk.', '...kwwwwwwwwwk.', '..kkkkkkkkkkkkk', '..kwwwwwwwwwwwk', '..kkkkkkkkkkkkk'],
  [BISHOP]: ['.......k.......', '......kwk......', '......kkk......', '.....kwwwk.....', '....kwwwkwk....', '...kwwwkkwwk...', '...kwwkkwwwk...', '...kwwwwwwwk...', '...kwwwwwwwk...', '....kwwwwwk....', '.....kkkkk.....', '....kwwwwwk....', '.....kwwwk.....', '....kwwwwwk....', '..kkkkkkkkkkk..', '.kwwwwwwwwwwwk.', '.kkkkkkkkkkkkk.'],
  [ROOK]: ['.kkk..kkk..kkk.', '.kwk..kwk..kwk.', '.kwkkkkwkkkkwk.', '.kwwwwwwwwwwwk.', '.kkkkkkkkkkkkk.', '..kwwwwwwwwwk..', '..kwwwwwwwwwk..', '..kwwwwwwwwwk..', '..kwwwwwwwwwk..', '..kwwwwwwwwwk..', '.kkkkkkkkkkkkk.', '.kwwwwwwwwwwwk.', 'kkkkkkkkkkkkkkk', 'kwwwwwwwwwwwwwk', 'kkkkkkkkkkkkkkk'],
  [QUEEN]: ['.......k.......', '.k....kwk....k.', 'kwk...kkk...kwk', '.k.k..kwk..k.k.', '.kwkk.kwk.kkwk.', '.kwwwkkwkkwwwk.', '.kwwwwwwwwwwwk.', '..kwwwwwwwwwk..', '..kwwwwwwwwwk..', '..kkkkkkkkkkk..', '...kwwwwwwwk...', '...kwwwwwwwk...', '..kwwwwwwwwwk..', '..kkkkkkkkkkk..', '.kwwwwwwwwwwwk.', '.kwwwwwwwwwwwk.', '.kkkkkkkkkkkkk.'],
  [KING]: ['......kkk......', '......kwk......', '....kkkwkkk....', '....kwwwwwk....', '....kkkwkkk....', '..kkk.kwk.kkk..', '.kwwwkkwkkwwwk.', 'kwwwwwkkkwwwwwk', 'kwwwwwwkwwwwwwk', 'kwwwwwwkwwwwwwk', '.kwwwwwkwwwwwk.', '..kwwwwwwwwwk..', '..kkkkkkkkkkk..', '..kwwwwwwwwwk..', '.kkkkkkkkkkkkk.', '.kwwwwwwwwwwwk.', '.kkkkkkkkkkkkk.']
};
/** The lines inside a piece, told from its outline, as black's have to be drawn in a lighter ink */
const LINED = Object.fromEntries(Object.entries(PIECES).map(([kind, rows]) => [kind, rows.map((row, y) => [...row].map((dot, x) => {
  const bare = (dx: number, dy: number) => (rows[y + dy]?.[x + dx] ?? '.') === '.';
  return dot === 'k' && !bare(1, 0) && !bare(-1, 0) && !bare(0, 1) && !bare(0, -1) ? 'i' : dot;
}).join(''))]));
export const drawPiece = (pen: Pen, piece: number, x: number, y: number) => {
  const rows = LINED[Math.abs(piece)];
  // They all stand on the same line
  pen.sprite(rows, Math.round(x - rows[0].length / 2), Math.round(y + 9) - rows.length, piece > 0 ? { k: 'black', i: 'black', w: 'white' } : { k: 'black', i: 'silver', w: 'black' });
};

const HOLE = 11, RACK_CELL = 27;
const HOLES = chords(HOLE);
const drawRack = (pen: Pen) => {
  const gap = RACK_CELL / 2;
  for (let j = 0; j < RACK.down; j++) for (let i = 0; i < RACK.across; i++) {
    const x = EDGE + i * RACK_CELL, y = EDGE + j * RACK_CELL, top = Math.floor((RACK_CELL - HOLES.length) / 2);
    pen.rect(x, y, RACK_CELL, top, 'blue');
    pen.rect(x, y + top + HOLES.length, RACK_CELL, RACK_CELL - top - HOLES.length, 'blue');
    HOLES.forEach((far, n) => {
      const left = Math.floor(gap) - far;
      pen.rect(x, y + top + n, left, 1, 'blue');
      pen.rect(x + left + far * 2, y + top + n, RACK_CELL - left - far * 2, 1, 'blue');
    });
  }
};
const drawDisc = (pen: Pen, piece: number, x: number, y: number) => {
  const left = Math.floor(x), top = Math.floor(y);
  disc(pen, left, top, 12, piece > 0 ? 'red' : 'yellow');
  disc(pen, left, top, 7, piece > 0 ? 'brown' : 'orange');
  disc(pen, left, top, 6, piece > 0 ? 'red' : 'yellow');
};

export const createCheckers = (host: Host) => createBoard(host, {
  game: 'checkers', title: 'Checkers', rules: CHECKERS, skills: CHECKERS_SKILLS, across: 8, down: 8, cell: CELL, sides: ['Red', 'White'],
  pieces: s => s.board, from: m => m.from, to: m => m.to, code: m => m.from * 64 + m.to,
  ground: squares('mist', 'green'), piece: drawMan,
  // It is the rule most people forget
  says: (s, moves) => (moves[0]?.over === undefined ? undefined : s.hopping === undefined ? 'Must take' : 'Go on!')
});

export const createChess = (host: Host) => createBoard(host, {
  game: 'chess', title: 'Chess', rules: CHESS, skills: CHESS_SKILLS, across: 8, down: 8, cell: CELL, sides: ['White', 'Black'],
  pieces: s => s.board, from: m => m.from, to: m => m.to, into: m => m.into, code: m => (m.into ?? 0) * 4096 + m.from * 64 + m.to,
  ground: squares('mist', 'teal'), piece: drawPiece,
  marks: s => (inCheck(s) ? [s.board.indexOf(s.turn ? -KING : KING)] : []),
  says: s => (inCheck(s) ? 'Check!' : undefined)
});

export const createConnect = (host: Host) => createBoard(host, {
  game: 'connect', title: 'Connect 4', rules: CONNECT, skills: CONNECT_SKILLS, ...RACK, cell: RACK_CELL, sides: ['Red', 'Yellow'],
  pieces: s => s.board, from: () => undefined, to: m => m, code: m => m,
  ground: pen => pen.rect(EDGE, EDGE, RACK.across * RACK_CELL, RACK.down * RACK_CELL, 'black'),
  piece: drawDisc, front: drawRack,
  marks: s => fourIn(s) ?? []
});
