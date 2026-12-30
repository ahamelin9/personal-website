// Mines: open every square that has no mine. A number says how many touch it.
import { isFair } from './fair';
import type { Ink } from './pen';
import type { Host, Program } from './program';

export const BOARD = { w: 10, h: 9, mines: 12 };
const CELL = 14, BAR = 22;

export interface Square { mine: boolean; open: boolean; flag: boolean; near: number }
export interface MinesGame {
  squares: Square[];
  state: 'ready' | 'playing' | 'won' | 'lost';
  /** The mine that ended it */
  hit?: number;
}

export const newMines = (): MinesGame => ({
  squares: Array.from({ length: BOARD.w * BOARD.h }, () => ({ mine: false, open: false, flag: false, near: 0 })),
  state: 'ready'
});

const around = (at: number) => {
  const x = at % BOARD.w, y = Math.floor(at / BOARD.w), near: number[] = [];
  for (let j = Math.max(0, y - 1); j <= Math.min(BOARD.h - 1, y + 1); j++)
    for (let i = Math.max(0, x - 1); i <= Math.min(BOARD.w - 1, x + 1); i++) if (i !== x || j !== y) near.push(j * BOARD.w + i);
  return near;
};

/** Laid after the first square is picked, never on it or beside it, so nobody loses on their first go;
    and laid again until no guess is needed (Alex). About one in seven needs one, so it soon finds a fair board */
const layMines = (game: MinesGame, first: number, chance: () => number) => {
  const clear = new Set([first, ...around(first)]);
  for (let go = 0; go < 40; go++) {
    const spots = game.squares.map((_, i) => i).filter(i => !clear.has(i)), mines = game.squares.map(() => false);
    for (let n = 0; n < BOARD.mines; n++) mines[spots.splice(Math.floor(chance() * spots.length), 1)[0]] = true;
    game.squares.forEach((s, i) => { s.mine = mines[i]; });
    if (isFair(mines, first, around)) break;
  }
  game.squares.forEach((s, i) => { s.near = around(i).filter(j => game.squares[j].mine).length; });
};

export const openSquare = (game: MinesGame, at: number, chance: () => number = Math.random) => {
  if (game.state === 'won' || game.state === 'lost' || game.squares[at].flag || game.squares[at].open) return;
  if (game.state === 'ready') {
    layMines(game, at, chance);
    game.state = 'playing';
  }
  if (game.squares[at].mine) {
    game.state = 'lost';
    game.hit = at;
    return;
  }
  const todo = [at];
  while (todo.length) {
    const i = todo.pop()!, s = game.squares[i];
    if (s.open || s.flag) continue;
    s.open = true;
    // Nothing touches this one, so its neighbours are safe to open too
    if (!s.near) todo.push(...around(i));
  }
  if (game.squares.every(s => s.open || s.mine)) game.state = 'won';
};

export const flagSquare = (game: MinesGame, at: number) => {
  const s = game.squares[at];
  if (!s.open && (game.state === 'ready' || game.state === 'playing')) s.flag = !s.flag;
};

const NUMBER_INKS: Ink[] = ['black', 'blue', 'green', 'red', 'purple', 'brown', 'teal', 'black', 'slate'];
const FLAG = ['..rr...', '.rrrr..', 'rrrrr..', '.rrrr..', '..rrk..', '....k..', '..kkkkk'];
const MINE = ['...k...', '.kkkkk.', '.kwkkk.', 'kkkkkkk', '.kkkkk.', '.kkkkk.', '...k...'];
const KEY = { r: 'red', k: 'black', w: 'white' } as const;

export const createMines = ({ disk, play }: Host): Program => {
  let game = newMines(), flagging = false, time = 0;
  /** The square pressed and not let go of yet */
  let pressed: { at: number; second: boolean } | undefined;
  const width = BOARD.w * CELL + 8, height = BOARD.h * CELL + BAR + 4;
  const fresh = () => {
    game = newMines();
    time = 0;
    pressed = undefined;
  };
  const pickFlag = () => {
    flagging = !flagging;
    play('click');
  };
  const again = () => {
    fresh();
    play('shuffle');
  };
  const squareAt = (x: number, y: number) => {
    const i = Math.floor((x - 4) / CELL), j = Math.floor((y - BAR) / CELL);
    return i >= 0 && j >= 0 && i < BOARD.w && j < BOARD.h ? j * BOARD.w + i : undefined;
  };
  /** Keeps the time; true if it beat an earlier one */
  const won = () => {
    const before = disk.best.mines ?? 0, now = Math.floor(time);
    disk.best.mines = Math.min(disk.best.mines ?? Infinity, now);
    return now < before;
  };
  const ended = () => game.state === 'won' || game.state === 'lost';
  return {
    width,
    height,
    fresh,
    loud: true,
    key: key => {
      if (key.toLowerCase() === 'f') pickFlag();
      if ((key === ' ' || key === 'Enter') && ended()) again();
    },
    pointer: (kind, x, y, second) => {
      const at = squareAt(x, y);
      if (kind === 'down') {
        pressed = at === undefined ? undefined : { at, second };
        if (y < BAR - 2) {
          if (x < 40) pickFlag();
          else if (Math.abs(x - width / 2) < 22) again();
        }
        return;
      }
      if (pressed && at !== pressed.at) pressed = undefined;
      if (kind !== 'up' || !pressed) return;
      if (pressed.second || flagging) {
        const square = game.squares[pressed.at], { flag } = square;
        flagSquare(game, pressed.at);
        if (square.flag !== flag) play(flag ? 'unflag' : 'flag');
      }
      else {
        const shut = !game.squares[pressed.at].open && !ended(), opened = game.squares.filter(s => s.open).length;
        openSquare(game, pressed.at);
        if (shut) play(game.state === 'lost' ? 'boom' : game.state === 'won' ? (won() ? 'best' : 'level') : game.squares.filter(s => s.open).length > opened + 4 ? 'clear' : 'click');
      }
      pressed = undefined;
    },
    step: dt => {
      if (game.state !== 'playing') return 'rest';
      const before = Math.floor(time);
      time = Math.min(999, time + dt);
      return Math.floor(time) > before ? 'changed' : 'busy';
    },
    draw: pen => {
      pen.rect(0, 0, width, height, 'mist');
      pen.button('Flag', 4, 3, 34, 15, flagging);
      pen.button(game.state === 'won' ? 'Won!' : game.state === 'lost' ? 'Again' : 'New', width / 2 - 20, 3, 40, 15);
      const left = BOARD.mines - game.squares.filter(s => s.flag).length;
      pen.text(`${left}`, width - 47, 7, 'red', true);
      pen.text(`${Math.floor(time)}`, width - 24, 7, 'black', true);
      pen.box(3, BAR - 1, BOARD.w * CELL + 2, BOARD.h * CELL + 2, 'silver', true);
      game.squares.forEach((s, i) => {
        const x = 4 + (i % BOARD.w) * CELL, y = BAR + Math.floor(i / BOARD.w) * CELL;
        const showMine = s.mine && ended() && !s.flag;
        if (s.open || showMine || pressed?.at === i) {
          pen.rect(x, y, CELL, CELL, 'silver');
          pen.rect(x + 1, y + 1, CELL - 1, CELL - 1, i === game.hit ? 'red' : 'white');
        } else pen.box(x, y, CELL, CELL, 'mist');
        if (showMine) pen.sprite(MINE, x + 4, y + 4, KEY);
        else if (s.flag) pen.sprite(FLAG, x + 4, y + 4, KEY);
        else if (s.open && s.near) pen.text(`${s.near}`, x + 5, y + 4, NUMBER_INKS[s.near], true);
      });
      if (disk.best.mines !== undefined && game.state === 'won') pen.middle(`Best: ${disk.best.mines} seconds`, width / 2, BAR + 60, 'black', true);
    }
  };
};
