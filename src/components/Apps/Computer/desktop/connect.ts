// Connect 4: drop a disc in a column, and get four in a row. Pure.
import type { Rules, Skill } from './think';

export const RACK = { across: 7, down: 6 };
export interface Connect {
  /** From the top left: 1 red, -1 yellow, 0 for none */
  board: Int8Array;
  turn: 0 | 1;
  gone: number;
  last?: number;
}

/** Every four in a row there could be, and those each hole is part of */
const FOURS: number[][] = [];
for (let y = 0; y < RACK.down; y++) for (let x = 0; x < RACK.across; x++) for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [-1, 1]]) {
  const ex = x + dx * 3, ey = y + dy * 3;
  if (ex >= 0 && ex < RACK.across && ey < RACK.down) FOURS.push([0, 1, 2, 3].map(n => (y + dy * n) * RACK.across + x + dx * n));
}
const THROUGH = Array.from({ length: RACK.across * RACK.down }, (_, i) => FOURS.filter(four => four.includes(i)));
/** The middle of the rack first: it is in the most fours */
const COLUMNS = [3, 2, 4, 1, 5, 0, 6];

/** The four that were made by the last disc, if any */
export const fourIn = ({ board, last }: Connect) => (last === undefined ? undefined : THROUGH[last].find(four => four.every(i => board[i] === board[last])));

/** The five opponents (cast.ts), measured with computer-bots.mjs against players who overlook things too */
export const CONNECT_SKILLS: readonly Skill[] = [{ deep: 2, slip: 35, wild: 0.08, miss: 0.3 }, { deep: 2, slip: 28, wild: 0.05, miss: 0.23 }, { deep: 3, slip: 24, wild: 0.04, miss: 0.18 }, { deep: 3, slip: 18, wild: 0.02, miss: 0.11 }, { deep: 4, slip: 12, wild: 0, miss: 0.05 }];

export const CONNECT: Rules<Connect, number> = {
  start: () => ({ board: new Int8Array(RACK.across * RACK.down), turn: 0, gone: 0 }),
  turn: s => s.turn,
  // A move is the hole its disc comes to rest in
  moves: s => {
    const list: number[] = [];
    for (const x of COLUMNS) for (let y = RACK.down - 1; y >= 0; y--) if (!s.board[y * RACK.across + x]) {
      list.push(y * RACK.across + x);
      break;
    }
    return list;
  },
  play: (s, to) => {
    const board = s.board.slice();
    board[to] = s.turn ? -1 : 1;
    return { board, turn: s.turn ? 0 : 1, gone: s.gone + 1, last: to };
  },
  ended: s => (fourIn(s) ? { lost: true, why: 'Four in a row' } : s.gone === s.board.length ? { lost: false, why: 'The rack is full' } : undefined),
  worth: ({ board, turn }) => {
    let sum = 0;
    for (const [a, b, c, d] of FOURS) {
      const red = Number(board[a] > 0) + Number(board[b] > 0) + Number(board[c] > 0) + Number(board[d] > 0);
      const yellow = Number(board[a] < 0) + Number(board[b] < 0) + Number(board[c] < 0) + Number(board[d] < 0);
      // Only a four that one side could still finish is worth anything
      if (red && !yellow) sum += [0, 1, 8, 40][red];
      else if (yellow && !red) sum -= [0, 1, 8, 40][yellow];
    }
    return turn ? -sum : sum;
  },
  takes: () => 0
};
