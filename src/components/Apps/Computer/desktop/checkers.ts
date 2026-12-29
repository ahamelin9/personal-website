// Checkers, by the American rules: a man that can take has to, and goes on
// taking while it can. Pure.
import type { Rules, Skill } from './think';

export interface Checkers {
  /** 8 by 8 from the top left: 1 a red man, 2 a red king, the same below zero for white, 0 for none */
  board: Int8Array;
  turn: 0 | 1;
  /** The piece that has just taken and must go on */
  hopping?: number;
  /** Moves since anything was taken or a man moved */
  quiet: number;
}
export interface CheckersMove { from: number; to: number; over?: number }

/** Moves with nothing taken and no man moved, both sides' together, before it is a draw */
const QUIET = 60;
const WAYS = [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const;

const sideOf = (piece: number) => (piece > 0 ? 0 : 1);
const fromSquare = ({ board }: Checkers, from: number, taking: boolean) => {
  const piece = board[from], x = from % 8, y = from >> 3, list: CheckersMove[] = [], step = taking ? 2 : 1;
  for (const [dx, dy] of WAYS) {
    // A man goes only forwards: red up, white down
    if (Math.abs(piece) === 1 && dy === Math.sign(piece)) continue;
    const tx = x + dx * step, ty = y + dy * step, to = ty * 8 + tx;
    if (tx < 0 || ty < 0 || tx > 7 || ty > 7 || board[to]) continue;
    if (!taking) list.push({ from, to });
    else {
      const over = (y + dy) * 8 + x + dx;
      if (board[over] * piece < 0) list.push({ from, to, over });
    }
  }
  return list;
};

/** The five opponents (cast.ts), measured with computer-bots.mjs against players who overlook things too */
export const CHECKERS_SKILLS: readonly Skill[] = [{ deep: 1, slip: 180, wild: 0.4, miss: 0.7 }, { deep: 1, slip: 120, wild: 0.2, miss: 0.55 }, { deep: 2, slip: 70, wild: 0.07, miss: 0.35 }, { deep: 2, slip: 45, wild: 0.03, miss: 0.2 }, { deep: 4, slip: 30, wild: 0, miss: 0.12 }];

export const CHECKERS: Rules<Checkers, CheckersMove> = {
  start: () => ({
    board: Int8Array.from({ length: 64 }, (_, i) => ((i + (i >> 3)) % 2 === 0 || (i > 23 && i < 40) ? 0 : i < 24 ? -1 : 1)),
    turn: 0, quiet: 0
  }),
  turn: s => s.turn,
  moves: s => {
    if (s.hopping !== undefined) return fromSquare(s, s.hopping, true);
    const taking: CheckersMove[] = [], plain: CheckersMove[] = [];
    for (let i = 0; i < 64; i++) {
      if (!s.board[i] || sideOf(s.board[i]) !== s.turn) continue;
      taking.push(...fromSquare(s, i, true));
      if (!taking.length) plain.push(...fromSquare(s, i, false));
    }
    return taking.length ? taking : plain;
  },
  play: (s, { from, to, over }) => {
    const board = s.board.slice(), piece = board[from], crowned = Math.abs(piece) === 1 && (to < 8 || to > 55);
    board[to] = crowned ? piece * 2 : piece;
    board[from] = 0;
    if (over !== undefined) board[over] = 0;
    const next: Checkers = { board, turn: s.turn, quiet: over !== undefined || Math.abs(piece) === 1 ? 0 : s.quiet + 1 };
    // Being crowned ends its turn
    if (over !== undefined && !crowned && fromSquare(next, to, true).length) next.hopping = to;
    else next.turn = s.turn ? 0 : 1;
    return next;
  },
  ended: (s, moves) => (!moves.length ? { lost: true, why: s.board.some(p => p && sideOf(p) === s.turn) ? 'No move left' : 'Every piece taken' }
    : s.quiet >= QUIET ? { lost: false, why: 'Nobody is getting anywhere' } : undefined),
  worth: ({ board, turn }) => {
    let sum = 0, men = 0;
    const kings: [number, number][] = [[], []] as unknown as [number, number][];
    for (let i = 0; i < 64; i++) {
      const piece = board[i];
      if (!piece) continue;
      const x = i % 8, y = i >> 3, sign = piece > 0 ? 1 : -1, middle = 3.5 - Math.max(Math.abs(x - 3.5), Math.abs(y - 3.5));
      men += sign;
      if (Math.abs(piece) === 2) {
        sum += sign * (155 + middle * 4);
        kings[sideOf(piece)].push(i);
      } else {
        const gone = piece > 0 ? 7 - y : y;
        // Those at home keep kings from being made
        sum += sign * (100 + gone * 3 + middle * 2 + (gone ? 0 : 9));
      }
    }
    // With more pieces, it has to go and find the others to win
    if (men && kings[0].length && kings[1].length) {
      const near = Math.min(...kings[0].flatMap(a => kings[1].map(b => Math.max(Math.abs((a % 8) - (b % 8)), Math.abs((a >> 3) - (b >> 3))))));
      sum -= Math.sign(men) * near * 3;
    }
    return turn ? -sum : sum;
  },
  takes: (s, { over }) => (over === undefined ? 0 : Math.abs(s.board[over])),
  same: s => `${s.turn}${s.hopping ?? ''}|${s.board.join('')}`
};
