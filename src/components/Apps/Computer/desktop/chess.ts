// Chess: every rule, castling, taking in passing and the draws among them. Pure.
import type { Rules, Skill } from './think';

export const PAWN = 1, KNIGHT = 2, BISHOP = 3, ROOK = 4, QUEEN = 5, KING = 6;
export interface Chess {
  /** 8 by 8 from the top left, black's side: above zero for white, below for black */
  board: Int8Array;
  turn: 0 | 1;
  /** Who may still castle: 1 white by the king, 2 by the queen, 4 and 8 for black */
  castle: number;
  /** The square a pawn has just passed over */
  passed: number;
  /** Moves since a pawn moved or anything was taken */
  quiet: number;
}
export interface ChessMove { from: number; to: number; /** What a pawn becomes */ into?: number }

const KNIGHT_WAYS = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]], STRAIGHT = [[1, 0], [-1, 0], [0, 1], [0, -1]], SLANT = [[1, 1], [-1, 1], [1, -1], [-1, -1]];
const ALL = [...STRAIGHT, ...SLANT];
const WAYS: Record<number, number[][]> = { [KNIGHT]: KNIGHT_WAYS, [BISHOP]: SLANT, [ROOK]: STRAIGHT, [QUEEN]: ALL, [KING]: ALL };
/** From each square, the squares in each direction, nearest first: worked out once */
const raysOf = (ways: number[][], far: number) => Array.from({ length: 64 }, (_, i) => ways.map(([dx, dy]) => {
  const list: number[] = [];
  for (let n = 1, x = (i % 8) + dx, y = (i >> 3) + dy; n <= far && x >= 0 && y >= 0 && x < 8 && y < 8; n++, x += dx, y += dy) list.push(y * 8 + x);
  return list;
}).filter(ray => ray.length));
const RAYS: Record<number, number[][][]> = { [KNIGHT]: raysOf(KNIGHT_WAYS, 1), [BISHOP]: raysOf(SLANT, 7), [ROOK]: raysOf(STRAIGHT, 7), [QUEEN]: raysOf(WAYS[QUEEN], 7), [KING]: raysOf(ALL, 1) };

/** Whether that side could take on that square */
export const isAttacked = (board: Int8Array, at: number, by: 0 | 1) => {
  const sign = by ? -1 : 1, x = at % 8;
  // A white pawn takes upwards, so it stands one row lower
  const row = at + sign * 8;
  if (row >= 0 && row < 64 && ((x > 0 && board[row - 1] === sign * PAWN) || (x < 7 && board[row + 1] === sign * PAWN))) return true;
  for (const [to] of RAYS[KNIGHT][at]) if (board[to] === sign * KNIGHT) return true;
  for (const [rays, slider] of [[RAYS[ROOK][at], ROOK], [RAYS[BISHOP][at], BISHOP]] as const) for (const ray of rays) for (let n = 0; n < ray.length; n++) {
    const piece = board[ray[n]] * sign;
    if (!piece) continue;
    if (piece === slider || piece === QUEEN || (piece === KING && !n)) return true;
    break;
  }
  return false;
};
export const inCheck = ({ board, turn }: Chess) => isAttacked(board, board.indexOf(turn ? -KING : KING), turn ? 0 : 1);

const play = (s: Chess, { from, to, into }: ChessMove): Chess => {
  const board = s.board.slice(), piece = board[from], kind = Math.abs(piece), sign = Math.sign(piece), taken = board[to];
  board[from] = 0;
  board[to] = into ? sign * into : piece;
  let passed = -1;
  if (kind === PAWN) {
    // The pawn it takes in passing is beside it, not under it
    if (to === s.passed) board[to + sign * 8] = 0;
    if (Math.abs(to - from) === 16) passed = (to + from) / 2;
  } else if (kind === KING && Math.abs(to - from) === 2) {
    const [rook, beside] = to > from ? [to + 1, to - 1] : [to - 2, to + 1];
    board[beside] = board[rook];
    board[rook] = 0;
  }
  let { castle } = s;
  // Anything leaving a corner or a king's square, or landing on one, ends it for good
  if (castle) for (const at of [from, to]) castle &= at === 60 ? ~3 : at === 4 ? ~12 : at === 63 ? ~1 : at === 56 ? ~2 : at === 7 ? ~4 : at === 0 ? ~8 : ~0;
  return { board, turn: s.turn ? 0 : 1, castle, passed, quiet: kind === PAWN || taken ? 0 : s.quiet + 1 };
};

const moves = (s: Chess): ChessMove[] => {
  const { board, turn } = s, sign = turn ? -1 : 1, list: ChessMove[] = [], king = board.indexOf(sign * KING), other = turn ? 0 : 1;
  const checked = isAttacked(board, king, other);
  /** Pieces that might be all that stands between their king and a check */
  const near = new Set<number>();
  for (const ray of RAYS[QUEEN][king]) {
    const first = ray.find(i => board[i]);
    if (first !== undefined) near.add(first);
  }
  const add = (from: number, to: number, into?: number) => {
    const move = into ? { from, to, into } : { from, to };
    // Only these can leave the king to be taken
    if ((checked || from === king || near.has(from) || (to === s.passed && Math.abs(board[from]) === PAWN)) && isAttacked(play(s, move).board, from === king ? to : king, other)) return;
    list.push(move);
  };
  for (let from = 0; from < 64; from++) {
    const kind = board[from] * sign;
    if (kind <= 0) continue;
    if (kind === PAWN) {
      const x = from % 8, on = from - sign * 8, last = turn ? on > 55 : on < 8;
      const step = (to: number) => { if (last) for (const into of [QUEEN, KNIGHT, ROOK, BISHOP]) add(from, to, into); else add(from, to); };
      if (!board[on]) {
        step(on);
        if ((from >> 3) === (turn ? 1 : 6) && !board[on - sign * 8]) add(from, on - sign * 8);
      }
      if (x > 0 && (board[on - 1] * sign < 0 || on - 1 === s.passed)) step(on - 1);
      if (x < 7 && (board[on + 1] * sign < 0 || on + 1 === s.passed)) step(on + 1);
      continue;
    }
    for (const ray of RAYS[kind][from]) for (const to of ray) {
      const there = board[to] * sign;
      if (there > 0) break;
      add(from, to);
      if (there) break;
    }
  }
  // Castling: nothing between, and not out of, through or into check
  const rights = turn ? s.castle >> 2 : s.castle & 3;
  if (rights && !checked) {
    if (rights & 1 && !board[king + 1] && !board[king + 2] && !isAttacked(board, king + 1, other)) add(king, king + 2);
    if (rights & 2 && !board[king - 1] && !board[king - 2] && !board[king - 3] && !isAttacked(board, king - 1, other)) add(king, king - 2);
  }
  return list;
};

const VALUE = [0, 100, 320, 330, 500, 900, 0];
/** How near the middle, 0 at the edge to 3 */
const MIDDLE = Array.from({ length: 64 }, (_, i) => 3 - Math.floor(Math.max(Math.abs((i % 8) - 3.5), Math.abs((i >> 3) - 3.5))));

/** Neither side has enough left to win with */
const tooFew = (board: Int8Array) => {
  let minor = 0;
  for (const piece of board) {
    const kind = Math.abs(piece);
    if (!kind || kind === KING) continue;
    if (kind !== KNIGHT && kind !== BISHOP) return false;
    if (++minor > 1) return false;
  }
  return true;
};

/** The five opponents (cast.ts), measured with computer-bots.mjs against players who overlook things too */
export const CHESS_SKILLS: readonly Skill[] = [{ deep: 1, slip: 420, wild: 0.3, miss: 0.5 }, { deep: 1, slip: 260, wild: 0.14, miss: 0.42 }, { deep: 1, slip: 160, wild: 0.06, miss: 0.33 }, { deep: 2, slip: 100, wild: 0.03, miss: 0.2 }, { deep: 3, slip: 70, wild: 0, miss: 0.12 }];

export const CHESS: Rules<Chess, ChessMove> = {
  start: () => {
    const back = [ROOK, KNIGHT, BISHOP, QUEEN, KING, BISHOP, KNIGHT, ROOK];
    return { board: Int8Array.from({ length: 64 }, (_, i) => (i < 8 ? -back[i] : i < 16 ? -PAWN : i < 48 ? 0 : i < 56 ? PAWN : back[i - 56])), turn: 0, castle: 15, passed: -1, quiet: 0 };
  },
  turn: s => s.turn,
  moves,
  play,
  ended: (s, list) => (!list.length ? (inCheck(s) ? { lost: true, why: 'Checkmate' } : { lost: false, why: 'Stalemate: no move left' })
    : s.quiet >= 100 ? { lost: false, why: '50 moves and nothing taken' }
      : tooFew(s.board) ? { lost: false, why: 'Too few pieces to win' } : undefined),
  worth: ({ board, turn }) => {
    let sum = 0, heavy = 0;
    for (const piece of board) if (Math.abs(piece) > PAWN) heavy += VALUE[Math.abs(piece)];
    const late = heavy < 2700, kings = [0, 0], force = [0, 0];
    for (let i = 0; i < 64; i++) {
      const piece = board[i];
      if (!piece) continue;
      const kind = Math.abs(piece), side = piece > 0 ? 0 : 1, y = side ? i >> 3 : 7 - (i >> 3), middle = MIDDLE[i];
      let worth = VALUE[kind];
      if (kind === PAWN) {
        const x = i % 8;
        worth += (late ? y * y * 2 : y * 2) + (x > 1 && x < 6 ? middle * 5 : 0);
      } else if (kind === KNIGHT) worth += middle * 9 - (y ? 0 : 6);
      else if (kind === BISHOP) worth += middle * 5 - (y ? 0 : 6);
      else if (kind === ROOK) worth += y === 6 ? 15 : middle > 1 ? 4 : 0;
      else if (kind === QUEEN) worth += middle * 2;
      else {
        kings[side] = i;
        // Behind its pawns while there is a crowd, and in the middle once it thins
        worth += late ? middle * 10 : y ? -25 * y : Math.abs((i % 8) - 3.5) > 2 ? 22 : 0;
      }
      force[side] += VALUE[kind];
      sum += piece > 0 ? worth : -worth;
    }
    // Winning by a lot: drive the other king to the edge, and bring yours up
    const ahead = force[0] - force[1];
    if (late && Math.abs(ahead) > 350) {
      const [a, b] = ahead > 0 ? kings : [kings[1], kings[0]];
      const apart = Math.abs((a % 8) - (b % 8)) + Math.abs((a >> 3) - (b >> 3));
      sum += Math.sign(ahead) * ((3 - MIDDLE[b]) * 22 + (14 - apart) * 5);
    }
    return turn ? -sum : sum;
  },
  takes: (s, { from, to, into }) => {
    const taken = Math.abs(s.board[to]) || (to === s.passed && Math.abs(s.board[from]) === PAWN ? PAWN : 0);
    // The most for the least first
    return (taken ? VALUE[taken] * 10 - VALUE[Math.abs(s.board[from])] + 1000 : 0) + (into === QUEEN ? 8000 : 0);
  },
  same: s => `${s.turn}${s.castle},${s.passed}|${s.board.join('')}`
};
