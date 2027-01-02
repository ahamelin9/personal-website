import type { Game as CupsGame } from './cups/rules';
import type { Game as PoolGame } from './pool/rules';
import type { Picker } from './levels';
import type { Band, Note } from './notes';
import type { Pen } from './pen';
import type { KeptGame } from './solitaire';
import type { SoundName } from './sounds';
import type { Length } from './words/library';
import type { ThemeId } from './words/themes';

/** A hole that was done before its strokes were kept, or in more than anyone would want to read */
export const DONE = 99;

/** The computer's disk in localStorage (save.ts) */
export const DISK_KEY = 'computer-disk-v1';

export type PointerKind = 'down' | 'move' | 'up';
/** Where a press is let go of when it is given up: a second finger came down, or the phone took it. It counts for nothing */
export const GONE = -999;
/** Whether an 'up' was one of those, as a program sees it: for one that goes by how far, not where */
export const isGivenUp = (x: number, y: number) => x < GONE * 0.6 && y < GONE * 0.6;

/** After a moment passes: nothing left to do, waiting for its next move, or something to draw */
export type Stepped = 'rest' | 'busy' | 'changed';

/** What a program is handed when it opens */
export interface Host {
  disk: Disk;
  /** The keys down now, letters in lower case, for what goes on while a key is held */
  held: ReadonlySet<string>;
  /** Silent while the sound is off */
  play: (sound: SoundName) => void;
  /** The same for notes made up as it goes, such as what is in tune with its music */
  tones?: (notes: readonly Note[]) => void;
  /** Played with a finger, not a mouse: games take swipes, and say "tap" */
  finger: boolean;
  /** Opens the level select over it, for a game with `levels` */
  pick: () => void;
  /** Opens another program beside it, for the two that go together */
  open?: (id: 'words' | 'dictionary', part?: string) => void;
}

/** What a phone, which has no keys, shows beside the screen: ways to go, and other buttons. Each presses a key */
export interface Pad {
  ways: readonly ('Left' | 'Right' | 'Up' | 'Down')[];
  /** `way`: shown as an arrow, for a second player's own */
  acts: readonly { label: string; key: string; way?: 'Up' | 'Down' }[];
}

/** What the level select shows of a game (levels.ts) */
export interface Levels {
  /** The one it is at, and the furthest that can be picked */
  at: () => number;
  reached: () => number;
  /** The most points earned on it, 0 for none, and of a whole game */
  bestOn: (level: number) => number;
  best: () => number;
  /** A new game at that level, waiting to begin */
  start: (level: number) => void;
  /** What ends a level, in a few words: "eat 8 apples" */
  goal: (level: number) => string;
  /** How many times the points of level 1 are earned there, if it isn't the same */
  pays?: (level: number) => number;
  /** How many there are, for a game whose levels don't go round again */
  last?: number;
  /** What the small number under each is, if not points */
  tally?: string;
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
  /** Across to the middle of where it is played, if that isn't the window's */
  middle?: number;
  draw: (pen: Pen) => void;
  /** `second` is the other mouse button, or the other player's finger while it is `shared`. A press that began inside is followed wherever it goes */
  pointer?: (kind: PointerKind, x: number, y: number, second: boolean) => void;
  /** The wheel, in dots, for one with a list of its own: false if there is none showing */
  scroll?: (by: number) => boolean;
  /** A KeyboardEvent.key: a character, or a name such as Enter. Only once for each press, unless it `repeats` */
  key?: (key: string) => void;
  repeats?: boolean;
  /** Turns to one part of it, for a program that opens it there */
  turnTo?: (part: string) => void;
  /** Written in: every letter is its own, so M is no short way to turn the sound off */
  types?: boolean;
  /** The letters a phone is to show big enough to type on, while there is something to type: for each from A to Z, `.`, or how it is marked, `r` in its place, `n` elsewhere, `x` not in it */
  keys?: () => string | undefined;
  /** Moves it on by dt seconds. Only the front window's program is moved */
  step?: (dt: number) => Stepped;
  /** For a game that can be paused: whether it is going on now */
  playing?: () => boolean;
  /** A press only says which way to go, so it is taken while the game counts back in after a pause: not for one that acts at once */
  steers?: true;
  /** It is counting down by itself, so it needs no other to go on */
  counts?: () => boolean;
  /** It makes sounds, so its window has a button to turn them off */
  loud?: boolean;
  /** The music to go on under it now, if any. Only while its window is in front and it isn't paused */
  music?: () => Band | undefined;
  /** Being played by moving the mouse, with nothing pressed: it is followed outside the window too */
  follows?: () => boolean;
  /** Two players have a finger on it at once, so two fingers are no pinch */
  shared?: () => boolean;
  pad?: Pad;
  levels?: Levels;
  /** Its own level select, in place of the usual grid */
  worlds?: () => Picker;
  /** What `pick` opens for a game with no levels but things to buy */
  shop?: () => Picker;
  /** New, in its menu */
  fresh?: () => void;
}

/** Every game, in the order Games shows them: five to a row */
export const GAMES = [
  'snake', 'bricks', 'pacman', 'tetris', 'invaders',
  'words', 'frogger', 'skiing', 'golf', 'pong',
  'checkers', 'chess', 'connect', 'solitaire', 'mines',
  'cooking', 'tunnel', 'chain', 'pool', 'cups'
] as const;
export type GameId = (typeof GAMES)[number];
/** How many of those last played have an icon of their own on the desktop (Alex) */
export const RECENT = 3;

/** The games with levels. Against the computer, a level is who you play (opponents.ts) */
export const LEVEL_GAMES = ['snake', 'bricks', 'pacman', 'tetris', 'invaders', 'frogger', 'skiing', 'golf', 'pong', 'checkers', 'chess', 'connect', 'chain', 'pool', 'cups'] as const;
export type LevelGame = (typeof LEVEL_GAMES)[number];

/** The games on a board, for two, which can be left part way */
export const BOARD_GAMES = ['checkers', 'chess', 'connect'] as const;
export type BoardGame = (typeof BOARD_GAMES)[number];
/** One left part way: who against, and every move so far as a number (board.ts) */
export interface KeptBoard { two: boolean; level: number; moves: number[] }

/** The games whose best is a time: the fewest seconds to win */
export const TIMED = ['mines', 'solitaire'] as const;
export type Timed = (typeof TIMED)[number];

/** What Word Processor remembers. A word is on its own here: words/answers.ts has the rest */
export interface WordsKept {
  /** Each word played, the latest last: how many guesses it took (0 for not got), and the day (rules.ts, dayOf) */
  played: { word: string; tries: number; day: number }[];
  today?: { day: number; guesses: string[] };
  /** The one of Free Play left part way */
  free?: { word: string; guesses: string[] };
  theme: ThemeId | 'any';
  length: Length | 0;
  /** Days in a row that the day's word was got, the last of them, and the most ever */
  streak: number;
  streakDay: number;
  longest: number;
}

/** What the computer remembers, between visits too (save.ts) */
export interface Disk {
  note: string;
  painting?: Uint8Array;
  best: Record<LevelGame, number> & Partial<Record<Timed, number>>;
  /** The furthest level got to in each game (levels.ts) */
  levels: Record<LevelGame, { reached: number }>;
  /** The most points earned on each level, the first level's first; 0 for none. For a game against someone, the times won there; for golf and Frogger, the best in each world */
  bests: Record<LevelGame, number[]>;
  /** The fewest strokes each hole of golf was done in, or DONE; 0 for not yet */
  shots: number[];
  /** Frogger: the crossings done, the furthest row of endless mode, who was last hopped as (hoppers.ts), all the coins ever found, and what was bought with them (market.ts) */
  frogger: { done: boolean[]; far: number; who: number; earned: number; bought: string[] };
  /** Cooking Alex (cooking/menu.ts): all the money ever earned and what was bought with it, the dishes with a trophy, the most out of a hundred for each, the best takings of a short shift and a long one, and how the kitchen looks */
  cooking: { earned: number; bought: string[]; trophies: string[]; marks: Record<string, number>; best: number[]; look: { style: string; wall: string; counter: string } };
  /** Tunnel Hopper: the furthest anyone got, in feet, all the coins ever found, what was bought with them, who hops and what they wear (tunnel/people.ts) */
  tunnel: { far: number; earned: number; bought: string[]; who: string; wears: string };
  /** Chain Reaction (chain/looks.ts): the deck, the chip of each player, which of the opponents' knacks is brought, and a game left part way, as the number it was dealt from, its moves, and the knack each has in it */
  chain: { deck: string; chips: [string, string]; knack?: string; left?: KeptBoard & { seed: number; brings?: (string | null)[] } };
  /** What Pool and Cups are played for (hall/purse.ts): all that was won, all that was bet, and what it bought */
  purse: { won: number; lost: number; bought: string[] };
  /** Pool: what it is played with (pool/looks.ts), the last table, and a game left part way, with how many of their own they have sunk */
  pool: { cue: string; balls: string; cloth: string; at: number; /** Nine-ball was the last game they chose */ nine?: boolean; /** The day's challenge (pool/challenge.ts): how many tries it took so far, and the stars once it is done */ day?: { day: number; tries: number; stars?: number }; left?: { at: number; two: boolean; sunk: number; game: PoolGame } };
  /** Cups: what it is thrown with (cups/looks.ts), the last place, and a game left part way */
  cups: { ball: string; cups: string; top: string; at: number; /** Trick Shots (cups/tricks/tour.ts): the most cups of one tour, how many of the places they have been to, and the stamp of each, 2 being golden */ tour: { best: number; been: number; stamps: number[] }; /** How quick an ordinary flick of theirs is (cups/hand.ts) */ arm?: number; left?: { at: number; two: boolean; sunk: number; game: CupsGame } };
  /** Games of Solitaire won */
  wins: number;
  /** The game of it left part way */
  solitaire?: KeptGame;
  /** And of those on a board */
  boards: Partial<Record<BoardGame, KeptBoard>>;
  words: WordsKept;
  /** The last day (rules.ts, dayOf) that the day's own was done in these, and the fewest seconds it took, or in Tunnel Hopper the most feet. Words has it in `words` */
  daily: Partial<Record<'cooking' | 'mines' | 'tunnel', { day: number; best?: number }>>;
  /** The games last played, the latest first */
  recent: GameId[];
  muted: boolean;
  /** No music under the games, only their sounds */
  tuneless?: boolean;
  /** Whether games have the whole screen, by the button in their title: not until asked (Alex) */
  larger?: boolean;
}

const each = <T>(make: () => T) => Object.fromEntries(LEVEL_GAMES.map(game => [game, make()])) as Record<LevelGame, T>;
export const createDisk = (): Disk => ({
  note: '', best: each(() => 0), muted: false, wins: 0, boards: {}, recent: ['snake', 'tetris', 'pacman'],
  levels: each(() => ({ reached: 1 })), bests: each(() => []), shots: [], frogger: { done: [], far: 0, who: 0, earned: 0, bought: [] },
  cooking: { earned: 0, bought: [], trophies: [], marks: {}, best: [0, 0], look: { style: 'flat', wall: 'mist', counter: 'brown' } },
  tunnel: { far: 0, earned: 0, bought: [], who: 'astronaut', wears: '' },
  chain: { deck: 'classic', chips: ['red', 'blue'] },
  purse: { won: 0, lost: 0, bought: [] },
  pool: { cue: 'cue', balls: 'balls', cloth: 'cloth', at: 1 },
  cups: { ball: 'ball', cups: 'cups', top: 'top', at: 1, tour: { best: 0, been: 1, stamps: [] } },
  daily: {},
  words: { played: [], theme: 'any', length: 0, streak: 0, streakDay: 0, longest: 0 }
});
