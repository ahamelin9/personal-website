import type { Pen } from './pen';
import type { KeptGame } from './solitaire';
import type { SoundName } from './sounds';

export type PointerKind = 'down' | 'move' | 'up';

/** After a moment passes: nothing left to do, waiting for its next move, or something to draw */
export type Stepped = 'rest' | 'busy' | 'changed';

/** What a program is handed when it opens */
export interface Host {
  disk: Disk;
  /** The keys down now, letters in lower case, for what goes on while a key is held */
  held: ReadonlySet<string>;
  /** Silent while the sound is off */
  play: (sound: SoundName) => void;
  /** Played with a finger, not a mouse: games take swipes, and say "tap" */
  finger: boolean;
  /** Opens the level select over it, for a game with `levels` */
  pick: () => void;
}

/** What a phone, which has no keys, shows beside the screen: ways to go, and other buttons. Each presses a key */
export interface Pad {
  ways: readonly ('Left' | 'Right' | 'Up' | 'Down')[];
  acts: readonly { label: string; key: string }[];
}

/** What the level select shows of a game (levels.ts) */
export interface Levels {
  /** The one it is at, and the furthest that can be picked */
  at: () => number;
  reached: () => number;
  /** The best score of a game begun there, 0 for none */
  bestFrom: (level: number) => number;
  /** A new game at that level, waiting to begin */
  start: (level: number) => void;
  /** What ends a level, in a few words: "eat 8 apples" */
  goal: (level: number) => string;
  /** A small picture of a level, and its size: 26 by 30 dots at most */
  picture: { w: number; h: number; draw: (pen: Pen, level: number) => void };
}

/**
 * Something that runs in a window on the small desktop. The desktop draws the
 * window and hands over the mouse (measured from the window's inside corner)
 * and the keys, and draws the screen again after every one of them, so a
 * program only has to say so when it changes by itself (`step`).
 */
export interface Program {
  /** The size of the inside of its window */
  width: number;
  height: number;
  draw: (pen: Pen) => void;
  /** `second` is the other mouse button. A press that began inside is followed wherever it goes */
  pointer?: (kind: PointerKind, x: number, y: number, second: boolean) => void;
  /** A KeyboardEvent.key: a character, or a name such as Enter. Only once for each press, unless it `repeats` */
  key?: (key: string) => void;
  repeats?: boolean;
  /** Moves it on by dt seconds. Only the front window's program is moved */
  step?: (dt: number) => Stepped;
  /** For a game that can be paused: whether it is going on now */
  playing?: () => boolean;
  /** It makes sounds, so its window has a button to turn them off */
  loud?: boolean;
  pad?: Pad;
  levels?: Levels;
  /** New, in its menu */
  fresh?: () => void;
}

/** The games with levels */
export const LEVEL_GAMES = ['snake', 'bricks', 'pacman', 'tetris'] as const;
export type LevelGame = (typeof LEVEL_GAMES)[number];

/** The games whose best is a time: the fewest seconds to win */
export const TIMED = ['mines', 'solitaire'] as const;
export type Timed = (typeof TIMED)[number];

/** What the computer remembers, between visits too (save.ts) */
export interface Disk {
  note: string;
  painting?: Uint8Array;
  best: { snake: number; bricks: number; pacman: number; tetris: number } & Partial<Record<Timed, number>>;
  /** The level each game starts at, and the furthest one got to (levels.ts) */
  levels: Record<LevelGame, { at: number; reached: number }>;
  /** The best score of a game begun at each level, the first level's first; 0 for none */
  bestFrom: Record<LevelGame, number[]>;
  /** Games of Solitaire won */
  wins: number;
  /** The game of it left part way */
  solitaire?: KeptGame;
  muted: boolean;
}

const first = () => ({ at: 1, reached: 1 });
export const createDisk = (): Disk => ({
  note: '', best: { snake: 0, bricks: 0, pacman: 0, tetris: 0 }, muted: false, wins: 0,
  levels: { snake: first(), bricks: first(), pacman: first(), tetris: first() },
  bestFrom: { snake: [], bricks: [], pacman: [], tetris: [] }
});
