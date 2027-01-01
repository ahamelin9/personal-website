// The small desktop on the 3D computer's screen: a menu bar, icons and
// windows, drawn in 320×240 pixels. It knows nothing of 3D or the page:
// scene.ts hands it the mouse and the keys and shows what it draws. Pure but
// for the pen it is given, with tests (desktop.test.ts).
import { drawBig } from './arcade';
import { createCheckers, createChess, createConnect, drawMan, drawPiece } from './boardgames';
import { createBricks } from './bricks';
import { suitSprite } from './cards';
import { KNIGHT } from './chess';
import { CAPITAL, textWidth } from './font';
import { DAILIES, drawDaily } from './daily';
import { createDictionary } from './dictionary';
import { createChain } from './chain/chain';
import { createCooking } from './cooking/cooking';
import { createFrogger } from './frogger';
import { createGolf } from './golf';
import { createInvaders } from './invaders';
import { createLauncher, type Target } from './launcher';
import { gridPicker, type Picker } from './levels';
import { createMines } from './mines';
import { createNotePad } from './notepad';
import { createPacMan } from './pacman';
import { createPaint } from './paint';
import { INKS, type Ink, type Pen } from './pen';
import { createPong } from './pong';
import { createCups } from './cups/cups';
import { createPool } from './pool/pool';
import { GAMES, GONE, RECENT, type Disk, type GameId, type Host, type Pad, type PointerKind, type Program, type Stepped } from './program';
import { disc } from './shapes';
import { createSkiing } from './skiing';
import { createTunnel } from './tunnel/tunnel';
import { createSnake } from './snake';
import { createSolitaire } from './solitaire';
import type { Band, Note } from './notes';
import type { SoundName } from './sounds';
import { createTetris } from './tetris';
import { wallpaper } from './wallpaper';
import { createWordProcessor } from './wordprocessor';
import { dayOf } from './words/rules';

export const SCREEN = { w: 320, h: 240 };
/** What it says as it starts: the real one's system */
export const SYSTEM = 'Mac OS';

const BAR = 14, TITLE = 13;
/** Round a window's inside: its edges and, above, its title */
const EDGE = 3;
const BOOT_SECONDS = 1.6;

const createAbout = (): Program => ({
  width: 180,
  height: 94,
  draw: pen => {
    pen.rect(0, 0, 180, 94, 'mist');
    pen.sprite(APPLE, 14, 10, APPLE_KEY);
    // Only what is true of it
    pen.text('iMac, a pretend one', 30, 13, 'black', true);
    pen.text('Modelled on the one from 1998', 12, 34, 'black');
    pen.text(`Screen: ${SCREEN.w} by ${SCREEN.h}, ${INKS.length} colours`, 12, 46, 'black');
    pen.text(`${TITLES.length} programs, written for this site`, 12, 58, 'black');
    pen.text('Not made by Apple.', 12, 76, 'slate');
  }
});

const APPLE = ['.....gg..', '....gg...', '.ggg.ggg.', 'ggggggggg', 'yyyyyyy..', 'yyyyyy...', 'ooooooo..', 'rrrrrrrrr', '.ppppppp.', '.bbbbbbb.', '..bb.bb..'];
const APPLE_KEY = { g: 'green', y: 'yellow', o: 'orange', r: 'red', p: 'purple', b: 'blue' } as const;

/** An icon's picture, 24 by 22 */
const icons = {
  note: (pen: Pen, x: number, y: number) => {
    pen.rect(x + 4, y + 1, 16, 20, 'black');
    pen.rect(x + 5, y + 2, 14, 18, 'white');
    pen.rect(x + 5, y + 2, 14, 4, 'yellow');
    for (let i = 0; i < 4; i++) pen.rect(x + 7, y + 8 + i * 3, i === 3 ? 6 : 10, 1, 'blue');
  },
  paint: (pen: Pen, x: number, y: number) => {
    pen.rect(x + 1, y + 2, 22, 18, 'black');
    pen.rect(x + 2, y + 3, 20, 16, 'brown');
    pen.rect(x + 4, y + 5, 16, 12, 'sky');
    pen.rect(x + 4, y + 13, 16, 4, 'green');
    pen.rect(x + 15, y + 6, 3, 3, 'yellow');
    pen.rect(x + 7, y + 9, 4, 5, 'red');
  },
  snake: (pen: Pen, x: number, y: number) => {
    pen.rect(x + 1, y + 2, 22, 18, 'black');
    for (const [dx, dy, w, h] of [[4, 5, 14, 3], [15, 5, 3, 7], [6, 9, 12, 3], [6, 9, 3, 8], [6, 14, 10, 3]]) pen.rect(x + dx, y + dy, w, h, 'lime');
    pen.rect(x + 18, y + 14, 3, 3, 'red');
  },
  bricks: (pen: Pen, x: number, y: number) => {
    pen.rect(x + 1, y + 2, 22, 18, 'black');
    (['red', 'orange', 'yellow'] as Ink[]).forEach((ink, row) => {
      for (let i = 0; i < 4; i++) if (row < 2 || i !== 2) pen.rect(x + 2 + i * 5, y + 4 + row * 3, 4, 2, ink);
    });
    pen.rect(x + 13, y + 12, 2, 2, 'white');
    pen.rect(x + 7, y + 17, 8, 2, 'silver');
  },
  mines: (pen: Pen, x: number, y: number) => {
    pen.rect(x + 6, y + 5, 12, 12, 'black');
    pen.rect(x + 11, y + 1, 2, 20, 'black');
    pen.rect(x + 2, y + 10, 20, 2, 'black');
    pen.rect(x + 8, y + 3, 8, 16, 'black');
    pen.rect(x + 4, y + 7, 16, 8, 'black');
    pen.rect(x + 9, y + 7, 3, 3, 'white');
  },
  pacman: (pen: Pen, x: number, y: number) => {
    pen.rect(x + 1, y + 2, 22, 18, 'black');
    pen.sprite(['..yyyy...', '.yyyyyyy.', 'yyyyyyy..', 'yyyyy....', 'yyyy.....', 'yyyyy....', 'yyyyyyy..', '.yyyyyyy.', '..yyyy...'], x + 4, y + 7, { y: 'yellow' });
    pen.rect(x + 14, y + 10, 2, 2, 'white');
    pen.rect(x + 18, y + 10, 2, 2, 'white');
    pen.rect(x + 2, y + 4, 20, 1, 'blue');
    pen.rect(x + 2, y + 17, 20, 1, 'blue');
  },
  tetris: (pen: Pen, x: number, y: number) => {
    pen.rect(x + 1, y + 1, 22, 20, 'black');
    for (const [dx, dy, ink] of [[1, 0, 'purple'], [0, 1, 'purple'], [1, 1, 'purple'], [2, 1, 'purple'], [0, 2, 'red'], [1, 2, 'red'], [3, 2, 'yellow'], [1, 3, 'red'], [2, 3, 'red'], [3, 3, 'yellow']] as [number, number, Ink][]) {
      pen.box(x + 2 + dx * 5, y + 1 + dy * 5, 5, 5, ink);
    }
  },
  solitaire: (pen: Pen, x: number, y: number) => {
    // Two cards, one over the other
    for (const [dx, dy, suit, ink] of [[2, 1, 0, 'black'], [9, 4, 1, 'red']] as [number, number, number, Ink][]) {
      pen.rect(x + dx, y + dy, 13, 17, 'black');
      pen.rect(x + dx + 1, y + dy + 1, 11, 15, 'white');
      pen.sprite(suitSprite(suit), x + dx + 3, y + dy + (suit ? 5 : 2), { x: ink });
    }
  },
  invaders: (pen: Pen, x: number, y: number) => {
    pen.rect(x + 1, y + 2, 22, 18, 'black');
    pen.sprite(['..x.....x..', 'x..x...x..x', 'x.xxxxxxx.x', 'xxx.xxx.xxx', 'xxxxxxxxxxx', '.xxxxxxxxx.', '..x.....x..', '.x.......x.'], x + 6, y + 4, { x: 'lime' });
    pen.rect(x + 11, y + 13, 1, 3, 'white');
    pen.rect(x + 8, y + 17, 7, 2, 'yellow');
  },
  words: (pen: Pen, x: number, y: number) => {
    // Three keys, marked as the game marks them
    ([[1, 1, 'blue', 'w'], [13, 1, 'orange', 'o'], [7, 12, 'slate', 'r']] as const).forEach(([dx, dy, ink, letter]) => {
      pen.rect(x + dx - 1, y + dy - 1, 12, 11, 'black');
      pen.box(x + dx, y + dy, 10, 9, ink);
      pen.middle(letter.toUpperCase(), x + dx + 5, y + dy + 1, ink === 'orange' ? 'black' : 'white', letter !== 'w');
    });
  },
  dictionary: (pen: Pen, x: number, y: number) => {
    // A fat book, with a ribbon
    pen.rect(x + 3, y + 1, 18, 20, 'black');
    pen.rect(x + 4, y + 2, 16, 15, 'purple');
    pen.rect(x + 4, y + 2, 2, 15, 'blue');
    pen.rect(x + 5, y + 17, 15, 3, 'white');
    pen.rect(x + 5, y + 18, 15, 1, 'silver');
    pen.rect(x + 15, y + 17, 2, 5, 'red');
    pen.text('A', x + 8, y + 5, 'yellow', true);
    pen.text('z', x + 14, y + 6, 'white');
  },
  frogger: (pen: Pen, x: number, y: number) => {
    pen.rect(x + 1, y + 2, 22, 18, 'black');
    pen.rect(x + 2, y + 3, 20, 16, 'blue');
    pen.sprite(['.xx....xx.', 'xoox..xoox', 'xxxxxxxxxx', 'xxxxxxxxxx', 'xooooooooox', '.xxxxxxxx.', 'xxxyyyyxxx', 'x.xxxxxx.x', 'xx......xx'], x + 7, y + 6, { x: 'lime', y: 'yellow', o: 'black' });
  },
  skiing: (pen: Pen, x: number, y: number) => {
    pen.rect(x + 1, y + 2, 22, 18, 'black');
    pen.rect(x + 2, y + 3, 20, 16, 'white');
    pen.sprite(['..x..', '.xxx.', '.xxx.', 'xxxxx', 'xxxxx', '..b..'], x + 3, y + 5, { x: 'green', b: 'brown' });
    pen.sprite(['....bb..', '....pp..', '..rrrr..', '.krrrrk.', '...bb.k.', '..kbbk..', '.kk.kk..', 'kk.kk...'], x + 11, y + 8, { b: 'blue', p: 'orange', r: 'red', k: 'black' });
  },
  golf: (pen: Pen, x: number, y: number) => {
    pen.rect(x + 1, y + 2, 22, 18, 'black');
    pen.rect(x + 2, y + 3, 20, 16, 'green');
    pen.rect(x + 13, y + 15, 7, 2, 'black');
    pen.rect(x + 16, y + 4, 1, 12, 'white');
    pen.sprite(['...xx', 'xxxxx', 'xxxxx', '...xx'], x + 11, y + 4, { x: 'red' });
    disc(pen, x + 7, y + 14, 2.5, 'white');
  },
  pong: (pen: Pen, x: number, y: number) => {
    pen.rect(x + 1, y + 2, 22, 18, 'black');
    for (let i = 0; i < 4; i++) pen.rect(x + 12, y + 4 + i * 4, 1, 2, 'slate');
    pen.rect(x + 4, y + 5, 2, 7, 'sky');
    pen.rect(x + 18, y + 10, 2, 7, 'orange');
    pen.rect(x + 14, y + 8, 2, 2, 'white');
  },
  checkers: (pen: Pen, x: number, y: number) => {
    pen.rect(x + 1, y, 22, 22, 'black');
    for (let i = 0; i < 4; i++) pen.rect(x + 2 + (i % 2) * 10, y + 1 + (i >> 1) * 10, 10, 10, i === 1 || i === 2 ? 'green' : 'mist');
    drawMan(pen, 1, x + 12, y + 10);
  },
  chess: (pen: Pen, x: number, y: number) => {
    pen.rect(x + 1, y, 22, 22, 'black');
    for (let i = 0; i < 4; i++) pen.rect(x + 2 + (i % 2) * 10, y + 1 + (i >> 1) * 10, 10, 10, i === 1 || i === 2 ? 'teal' : 'mist');
    drawPiece(pen, KNIGHT, x + 12, y + 11);
  },
  connect: (pen: Pen, x: number, y: number) => {
    pen.rect(x + 1, y + 1, 22, 20, 'black');
    pen.rect(x + 2, y + 2, 20, 18, 'blue');
    [0, 0, 1, 0, 2, 1, 1, 2, 2].forEach((is, i) => disc(pen, x + 6 + (i % 3) * 6, y + 5 + Math.floor(i / 3) * 6, 2.5, is ? (is > 1 ? 'yellow' : 'red') : 'black'));
  },
  cooking: (pen: Pen, x: number, y: number) => {
    // A pan, with an egg in it
    pen.rect(x + 1, y + 2, 22, 18, 'black');
    pen.rect(x + 2, y + 3, 20, 16, 'red');
    for (let i = 0; i < 6; i++) pen.rect(x + 15 + i, y + 13 + Math.floor(i * 0.7), 2, 3, 'black');
    disc(pen, x + 10, y + 11, 7, 'black');
    disc(pen, x + 10, y + 11, 6, 'slate');
    pen.sprite(['..www...', '.wwwwww.', 'wwwyywww', 'wwyyyyww', '.wwyywww', '..wwwww.'], x + 6, y + 8, { w: 'white', y: 'yellow' });
  },
  tunnel: (pen: Pen, x: number, y: number) => {
    // Down a square tunnel, with somebody in mid-air
    pen.rect(x + 1, y, 22, 22, 'black');
    (['sky', 'blue', 'sky', 'purple'] as const).forEach((ink, i) => {
      const by = [0, 4, 7, 9][i];
      pen.rect(x + 2 + by, y + 1 + by, 20 - by * 2, 20 - by * 2, ink);
      pen.frame(x + 2 + by, y + 1 + by, 20 - by * 2, 20 - by * 2, 'black');
    });
    pen.sprite(['..kkkk..', '.kwwwwk.', '.kwwwwk.', '.kkkkkk.', 'kobbbbok', 'kobbbbok', '.kokkok.', '.krkkrk.'], x + 8, y + 11, { k: 'black', w: 'white', o: 'orange', b: 'blue', r: 'red' });
  },
  chain: (pen: Pen, x: number, y: number) => {
    // Three chips in a row, linked, on a card
    pen.rect(x + 1, y + 1, 22, 20, 'black');
    pen.rect(x + 2, y + 2, 20, 18, 'purple');
    for (const [dx, dy] of [[3, 3], [13, 3], [3, 12], [13, 12]]) pen.rect(x + dx, y + dy, 8, 7, 'white');
    for (const i of [0, 1, 2]) {
      disc(pen, x + 6 + i * 6, y + 16 - i * 5, 4, 'black');
      disc(pen, x + 6 + i * 6, y + 16 - i * 5, 3, 'red');
    }
    for (let i = 0; i < 12; i++) pen.rect(x + 6 + i, y + 16 - Math.round(i * 0.84), 2, 1, 'yellow');
  },
  pool: (pen: Pen, x: number, y: number) => {
    // The 8 by a corner pocket, and the cue that put it there
    pen.rect(x + 1, y, 22, 22, 'black');
    pen.rect(x + 2, y + 1, 20, 20, 'brown');
    pen.rect(x + 5, y + 4, 17, 17, 'green');
    disc(pen, x + 6, y + 5, 4, 'black');
    for (let i = 0; i < 8; i++) pen.rect(x + 14 + i, y + 13 + i, 2, 2, i > 4 ? 'red' : i ? 'yellow' : 'blue');
    disc(pen, x + 13, y + 9, 5.5, 'black');
    disc(pen, x + 13, y + 9, 2.5, 'white');
    pen.sprite(['x', '.', 'x'], x + 12, y + 8, { x: 'black' });
    pen.rect(x + 10, y + 5, 2, 1, 'silver');
  },
  cups: (pen: Pen, x: number, y: number) => {
    // A ball on its way down into a red cup
    pen.rect(x + 1, y, 22, 22, 'black');
    pen.rect(x + 2, y + 1, 20, 14, 'sky');
    pen.rect(x + 2, y + 15, 20, 6, 'orange');
    for (const [dx, dy] of [[4, 8], [6, 5], [9, 3]]) pen.rect(x + dx, y + dy, 1, 1, 'black');
    disc(pen, x + 14, y + 5, 3.5, 'black');
    disc(pen, x + 14, y + 5, 2.5, 'white');
    pen.sprite(['kkkkkkkkkk', 'kwyyyyyywk', 'krwwwwwwrk', 'krrrrrrrrk', '.krwwwwrk.', '.krrrrrrk.', '.krrrrrrk.', '..kkkkkk..'], x + 9, y + 11, { k: 'black', w: 'white', y: 'yellow', r: 'red' });
  },
  games: (pen: Pen, x: number, y: number) => {
    // A rocket, on its way up, in a round window: every game's picture is square, and this one opens them all (Alex)
    disc(pen, x + 12, y + 11, 11.5, 'black');
    disc(pen, x + 12, y + 11, 10.5, 'purple');
    pen.sprite(['.....w.....', '....www....', '....www....', '...wwwww...', '...wbbbw...', '...wbbbw...', '...wwwww...', '..rwwwwwr..', '.rrwwwwwrr.', '.r.wwwww.r.', '....yyy....', '....yoy....', '.....o.....'], x + 7, y + 4, { w: 'white', b: 'sky', r: 'red', y: 'yellow', o: 'orange' });
    for (const [dx, dy] of [[5, 6], [19, 9], [5, 14]]) pen.rect(x + dx, y + dy, 1, 1, 'white');
  }
};

/** `short`: under its icon, where the title is too long */
interface ProgramInfo { title: string; short?: string; create: (host: Host) => Program; icon?: keyof typeof icons; at: [x: number, y: number] }
const PROGRAMS = {
  note: { title: 'Note Pad', create: createNotePad, icon: 'note', at: [18, 24] },
  paint: { title: 'Paint', create: createPaint, icon: 'paint', at: [22, 32] },
  dictionary: { title: 'Dictionary', create: createDictionary, icon: 'dictionary', at: [6, 20] },
  snake: { title: 'Snake', create: createSnake, icon: 'snake', at: [38, 34] },
  bricks: { title: 'Bricks', create: createBricks, icon: 'bricks', at: [34, 28] },
  mines: { title: 'Mines', create: host => createMines(host), icon: 'mines', at: [60, 36] },
  pacman: { title: 'Pac-Man', create: createPacMan, icon: 'pacman', at: [30, 16] },
  tetris: { title: 'Tetris', create: createTetris, icon: 'tetris', at: [40, 22] },
  solitaire: { title: 'Solitaire', create: createSolitaire, icon: 'solitaire', at: [4, 17] },
  invaders: { title: 'Space Invaders', short: 'Invaders', create: createInvaders, icon: 'invaders', at: [16, 24] },
  words: { title: 'Word Processor', short: 'Words', create: host => createWordProcessor(host), icon: 'words', at: [10, 20] },
  frogger: { title: 'Frogger', create: createFrogger, icon: 'frogger', at: [8, 19] },
  skiing: { title: 'Skiing', create: createSkiing, icon: 'skiing', at: [24, 21] },
  golf: { title: 'Mini Golf', create: createGolf, icon: 'golf', at: [6, 27] },
  pong: { title: 'Pong', create: createPong, icon: 'pong', at: [10, 30] },
  checkers: { title: 'Checkers', create: createCheckers, icon: 'checkers', at: [1, 19] },
  chess: { title: 'Chess', create: createChess, icon: 'chess', at: [1, 19] },
  connect: { title: 'Connect 4', create: createConnect, icon: 'connect', at: [3, 32] },
  cooking: { title: 'Cooking Alex', short: 'Cooking', create: host => createCooking(host), icon: 'cooking', at: [8, 24] },
  tunnel: { title: 'Tunnel Hopper', short: 'Tunnel', create: createTunnel, icon: 'tunnel', at: [16, 21] },
  chain: { title: 'Chain Reaction', short: 'Chain', create: createChain, icon: 'chain', at: [1, 15] },
  pool: { title: 'Pool', create: createPool, icon: 'pool', at: [1, 15] },
  cups: { title: 'Cups', create: createCups, icon: 'cups', at: [1, 15] },
  about: { title: 'About', create: createAbout, at: [50, 60] }
} as const satisfies Record<string, ProgramInfo>;
export type ProgramId = keyof typeof PROGRAMS;
/** Those that aren't games */
const PROPER = ['note', 'paint', 'dictionary'] as const;
/** What each is called, for the test that keeps the README and Finder's note up to date */
export const TITLES = ([...PROPER, ...GAMES] as const).map(id => PROGRAMS[id].title);
const nameOf = (id: Spot) => (id === 'games' ? 'Games' : (PROGRAMS[id] as ProgramInfo).short ?? PROGRAMS[id].title);

/**
 * What has an icon on the desktop: the games down the right, where no window
 * opens over them, and the apps in a column of their own beside them (Alex).
 * Games opens them all; under it are the ones last played.
 */
type Spot = (typeof PROPER)[number] | 'games' | GameId;
const APPS: readonly Spot[] = PROPER;
const isGame = (id: string): id is GameId => (GAMES as readonly string[]).includes(id);
const iconSpot = (column: number, i: number) => ({ x: SCREEN.w - 50 - column * 50, y: BAR + 6 + i * 43, w: 48, h: 40 });

interface OpenWindow { id: ProgramId; program: Program; x: number; y: number; paused?: boolean; /** Going on after a pause, seconds into 3, 2, 1, and the last key pressed meanwhile */ counting?: { time: number; key?: string }; /** Its level select, while that is open over it */ select?: Picker }
type TitleBox = 'close' | 'pause' | 'mute' | 'levels' | 'fill';
interface MenuItem { label: string; act: () => void }
interface Menu { title: string; items: (MenuItem | null)[]; x: number; w: number }

/** Seconds a paused game counts before it goes on */
const COUNTS = 3;
/** A finger that moves so many dots scrolls, and presses nothing */
const SCROLLS = 4;
/** The keys a level select takes */
const PICKS = /^(Arrow.*|[wasd ]|Enter)$/;
const canPick = ({ levels, worlds }: Program) => !!(levels ?? worlds);

/** What a press got hold of, until it lets go */
type Hold =
  | { kind: 'title'; dx: number; dy: number; moved?: boolean }
  | { kind: 'box'; does: TitleBox; inside: boolean }
  | { kind: 'inside'; window: OpenWindow }
  | { kind: 'level'; window: OpenWindow; target?: string | number; inside: boolean; /** Where the finger was, and whether it is scrolling */ y: number; scrolls: boolean }
  | { kind: 'icon'; id: Spot }
  | { kind: 'tile'; at: Target | undefined; inside: boolean; y: number; scrolls: boolean }
  | { kind: 'menu' };

/** What the front window is, for the buttons round the computer */
export interface Front {
  pad?: Pad;
  /** It is for writing in */
  typing: boolean;
  /** The letters a phone is to show, and how each is marked (Program.keys) */
  keys?: string;
  /** A finger types in it, on letters on the page: the view moves in on it, as the 3D keys are no use then */
  closer: boolean;
  /** Whether a game is to fill the view, which the player can change; undefined where there is nothing to choose */
  larger: boolean | undefined;
  /** Two fingers are no pinch: a game is being played, or is one for two that ever has a finger from each (Alex) */
  steady: boolean;
  loud: boolean;
  muted: boolean;
  paused: boolean;
  /** It is a game that is going on, or paused */
  canPause: boolean;
  /** It has levels, and whether its level select is open */
  canPick: boolean;
  picking: boolean;
  /** Two players have a finger on it, so a second is no pinch */
  shared: boolean;
  /** It is played by moving the mouse, and is going on */
  followed: boolean;
}

export interface Desktop {
  /** False if it was only a move over things that take no notice, so there is nothing new to draw */
  pointer: (kind: PointerKind, x: number, y: number, second?: boolean) => boolean;
  /** Where to draw an arrow, or nowhere: a visitor's own pointer over the screen needs none */
  showArrow: (at?: { x: number; y: number }) => void;
  /** A KeyboardEvent.key going down (or `repeat`ing while it stays down), and coming up */
  key: (key: string, repeat?: boolean) => void;
  keyUp: (key: string) => void;
  keysUp: () => void;
  /** Pauses the game in front, or goes on with it: whichever it isn't, unless told */
  pause: (on?: boolean) => void;
  mute: () => void;
  /** Gives games the whole screen, or not */
  larger: () => void;
  /** How many times its size the glass shows the middle of the picture: over 1 while a game has the whole screen */
  full: () => number;
  /** The wheel, in dots: false if there is nothing to scroll */
  scroll: (by: number) => boolean;
  /** Opens the level select of the game in front, or closes it */
  levels: () => void;
  step: (dt: number) => Stepped;
  /** The music under the game in front, if there is any now */
  music: () => Band | undefined;
  draw: (pen: Pen, now?: Date) => void;
  /** On, or off at once */
  setPower: (on: boolean) => void;
  isOn: () => boolean;
  /** What is showing, in a few words, for the checks: off, starting, Desktop or the front window's title */
  showing: () => string;
  about: () => Front;
  /** Where the front window is, in dots */
  frontBox: () => { x: number; y: number; w: number; h: number } | undefined;
}

const inside = (x: number, y: number, box: { x: number; y: number; w: number; h: number }) => x >= box.x && y >= box.y && x < box.x + box.w && y < box.y + box.h;
const sizeOf = (w: OpenWindow) => ({ w: w.program.width + EDGE * 2, h: w.program.height + TITLE + EDGE * 2 });

export const createDesktop = (disk: Disk, sound: (name: SoundName) => void = () => {}, finger = false, tones: (notes: readonly Note[]) => void = () => {}): Desktop => {
  const held = new Set<string>();
  const play = (name: SoundName) => { if (!disk.muted) sound(name); };
  /** What is in front is handed to whoever plays it, and nothing else is heard */
  const music = () => {
    const w = all || power !== 'on' ? undefined : front();
    return !w || disk.muted || disk.tuneless || w.paused || w.counting ? undefined : w.program.music?.();
  };
  const mute = () => {
    disk.muted = !disk.muted;
    play('hello');
  };
  let power: 'on' | 'off' | 'starting' = 'on', starting = 0;
  /** The front one last */
  let windows: OpenWindow[] = [];
  let hold: Hold | undefined;
  let open: number | undefined, picked: number | undefined;
  /** Games, while it is open */
  let all: ReturnType<typeof createLauncher> | undefined;
  let arrow: { x: number; y: number } | undefined;

  const front = () => windows.at(-1);
  /** Typed in on the page's own letters, it always is on a phone; for any other game it is the player's choice */
  const isTyped = (w: OpenWindow) => finger && !!w.program.keys;
  const isLarger = () => !!disk.larger;
  const isCloser = (w: OpenWindow | undefined) => !!w && isTyped(w) && !w.select;
  const canFill = (w: OpenWindow) => isGame(w.id) && !isTyped(w);
  /** It has the whole screen: only it is drawn, in the middle, and the glass shows that part alone (`full`) */
  const isFull = (w: OpenWindow | undefined) => !!w && power === 'on' && !all && w === front() && canFill(w) && isLarger();
  const outer = (w: OpenWindow) => {
    const { w: wide, h: high } = sizeOf(w);
    return isFull(w) ? { x: Math.floor((SCREEN.w - wide) / 2), y: Math.floor((SCREEN.h - high) / 2), w: wide, h: high } : { x: w.x, y: w.y, w: wide, h: high };
  };
  const fill = () => {
    disk.larger = !isLarger();
    play('click');
  };
  const close = (w: OpenWindow | undefined) => {
    windows = windows.filter(o => o !== w);
    play('shut');
  };
  /** Starts it again if it is paused already; only a game that is going on can be */
  const pause = (w: OpenWindow | undefined, on = !w?.paused) => {
    // It stays paused under its level select
    if (!w || (!on && w.select)) return;
    // Its finger or mouse is let go of first: a game that waits isn't told when that lifts
    if (on && hold?.kind === 'inside' && hold.window === w) {
      hold = undefined;
      toProgram(w, 'up', GONE, GONE, false);
    }
    const was = w.paused;
    w.paused = on && (w.paused || !!w.program.playing?.());
    w.counting = was && !w.paused && w.program.playing?.() && !w.program.counts?.() ? { time: 0 } : undefined;
  };
  /** The same by the player, who hears it */
  const holdOn = (w: OpenWindow | undefined) => {
    const was = !!w?.paused;
    pause(w);
    if (w && !!w.paused !== was) play(!was ? 'wait' : w.counting ? 'count' : 'onward');
  };
  /** 3, 2, 1, and then the game goes on, with whatever is still held by then (Alex) */
  const countIn = (w: OpenWindow, dt: number): Stepped => {
    const counting = w.counting!, before = Math.floor(counting.time);
    counting.time += dt;
    if (Math.floor(counting.time) === before) return 'busy';
    if (counting.time < COUNTS) play('count');
    else {
      w.counting = undefined;
      play('go');
      if (counting.key && held.has(plainKey(counting.key))) w.program.key?.(counting.key);
    }
    return 'changed';
  };
  /** The game waits under it, and is still paused once it closes, for the player to go on when ready */
  const pickLevel = (w: OpenWindow | undefined) => {
    if (!w || !(canPick(w.program) || w.program.shop)) return;
    pause(w, true);
    const { levels, worlds, shop, width, height } = w.program;
    w.select = w.select ? undefined : worlds?.() ?? shop?.() ?? gridPicker(levels!, width, height);
    play(w.select ? 'open' : 'shut');
  };
  const chosen = (w: OpenWindow, close: boolean, picked: boolean) => {
    play(w.select?.refused() ? 'nope' : 'click');
    if (!close) return;
    w.select = undefined;
    // A new game has nothing to go on with
    if (picked) w.paused = false;
  };
  const bringForward = (w: OpenWindow) => {
    // A game waits behind whatever is in front of it
    if (front() !== w) pause(front(), true);
    windows = [...windows.filter(o => o !== w), w];
  };
  const showAll = () => {
    pause(front(), true);
    all = createLauncher(GAMES.length);
    play('games');
  };
  const shutAll = () => {
    all = undefined;
    play('shut');
  };
  const start = (id: ProgramId) => {
    all = undefined;
    play('open');
    if (isGame(id)) disk.recent = [id, ...disk.recent.filter(o => o !== id)].slice(0, RECENT);
    const there = windows.find(w => w.id === id);
    if (there) {
      bringForward(there);
      return;
    }
    const { create, at } = PROGRAMS[id];
    pause(front(), true);
    const w: OpenWindow = { id, program: create({ disk, held, play, tones: notes => { if (!disk.muted) tones(notes); }, finger, pick: () => pickLevel(w), open: (other, part) => {
      start(other);
      if (part) front()?.program.turnTo?.(part);
    } }), x: at[0], y: at[1] };
    windows.push(w);
  };
  const setPower = (on: boolean) => {
    if (on === (power !== 'off')) return;
    power = on ? 'starting' : 'off';
    starting = 0;
    windows = [];
    all = hold = undefined;
    open = picked = undefined;
    held.clear();
    play(on ? 'chime' : 'goodbye');
  };

  const menus = (): Menu[] => {
    const list: { title: string; items: (MenuItem | null)[] }[] = [{
      title: '',
      items: [
        { label: 'About This Computer', act: () => start('about') },
        null,
        { label: 'Games', act: showAll },
        ...PROPER.map(id => ({ label: PROGRAMS[id].title, act: () => start(id) })),
        null,
        { label: 'Shut Down', act: () => setPower(false) }
      ]
    }];
    const w = all ? undefined : front();
    if (w) {
      const { fresh } = w.program;
      list.push({ title: PROGRAMS[w.id].title, items: [...(fresh ? [{ label: 'New', act: () => {
        w.paused = false;
        w.counting = w.select = undefined;
        fresh();
      } }] : []), ...(canPick(w.program) ? [{ label: 'Levels', act: () => pickLevel(w) }] : []), { label: 'Close', act: () => close(w) }] });
    }
    let x = 4;
    return list.map(menu => {
      const title = menu.title ? textWidth(menu.title, true) + 12 : 19;
      const at = x;
      x += title;
      return { ...menu, x: at, w: title };
    });
  };
  const menuBox = (menu: Menu) => ({
    x: menu.x, y: BAR, w: Math.max(56, ...menu.items.map(i => (i ? textWidth(i.label) + 20 : 0))),
    h: menu.items.reduce((h, i) => h + (i ? 13 : 5), 4)
  });
  /** The item at a height in an open menu */
  const itemAt = (menu: Menu, x: number, y: number) => {
    const box = menuBox(menu);
    if (!inside(x, y, box)) return undefined;
    let top = box.y + 2;
    for (const [i, item] of menu.items.entries()) {
      const h = item ? 13 : 5;
      if (y >= top && y < top + h) return item ? i : undefined;
      top += h;
    }
    return undefined;
  };
  const titleAt = (x: number, y: number) => {
    const i = y < BAR ? menus().findIndex(m => x >= m.x && x < m.x + m.w) : -1;
    return i < 0 ? undefined : i;
  };
  const spots = () => [['games' as Spot, ...disk.recent], APPS].flatMap((ids, column) => ids.map((id, i) => ({ id, at: iconSpot(column, i) })));
  const iconAt = (x: number, y: number) => spots().find(({ at }) => inside(x, y, at))?.id;
  const openSpot = (id: Spot) => { if (id === 'games') showAll(); else start(id); };
  /** The little boxes in its title: close on the left, and a game's whole screen, levels, pause and sound on the right */
  const titleBoxes = (w: OpenWindow) => {
    const { program: { loud, playing } } = w, { x, y, w: wide } = outer(w), right = x + wide - 15;
    const list: { does: TitleBox; x: number; y: number; w: number; h: number }[] = [{ does: 'close', x: x + 5, y: y + 3, w: 10, h: 10 }];
    if (loud) list.push({ does: 'mute', x: right, y: y + 3, w: 10, h: 10 });
    if (playing) list.push({ does: 'pause', x: right - 13, y: y + 3, w: 10, h: 10 });
    if (canPick(w.program)) list.push({ does: 'levels', x: right - 26, y: y + 3, w: 10, h: 10 });
    if (canFill(w)) list.push({ does: 'fill', x: Math.min(right + 13, ...list.slice(1).map(b => b.x)) - 13, y: y + 3, w: 10, h: 10 });
    return list;
  };
  /** A finger may land beside one, or just over the title */
  const boxAt = (w: OpenWindow, x: number, y: number) =>
    titleBoxes(w).find(b => inside(x, y, finger ? { x: b.x - (b.does === 'close' ? 5 : 1), y: b.y - 8, w: b.does === 'close' ? 20 : 13, h: 19 } : b))?.does;
  const levelAt = (w: OpenWindow, x: number, y: number) =>
    w.select?.targetAt(x - outer(w).x - EDGE, y - outer(w).y - TITLE - EDGE + 1);
  const toProgram = (w: OpenWindow, kind: PointerKind, x: number, y: number, second: boolean) =>
    !w.paused && !w.select && (!w.counting || w.program.steers || kind === 'up') && w.program.pointer?.(kind, x - outer(w).x - EDGE, y - outer(w).y - TITLE - EDGE + 1, second);

  /** The game in front is played by moving the mouse, and is going on */
  const isFollowed = () => {
    const w = front();
    return power === 'on' && !finger && !all && !!w && !w.paused && !w.select && !!w.program.follows?.();
  };

  const press = (x: number, y: number, second: boolean) => {
    const whole = isFull(front()) ? front() : undefined;
    if (open !== undefined || (y < BAR && !whole)) {
      const title = titleAt(x, y);
      if (open !== undefined && title === undefined && itemAt(menus()[open], x, y) === undefined) {
        open = undefined;
        return;
      }
      if (title !== undefined) {
        open = open === title ? undefined : title;
        play('tick');
      }
      hold = { kind: 'menu' };
      return;
    }
    if (all) {
      hold = { kind: 'tile', at: all.targetAt(x, y), inside: true, y, scrolls: false };
      if (hold.at === 'bar') all.slide(y);
      return;
    }
    // Nothing else shows beside one that has the whole screen
    const w = whole ?? windows.findLast(o => inside(x, y, outer(o)));
    if (!w) {
      const id = iconAt(x, y);
      if (id) hold = { kind: 'icon', id };
      return;
    }
    bringForward(w);
    const box = boxAt(w, x, y);
    if (box) hold = { kind: 'box', does: box, inside: true };
    else if (y < outer(w).y + TITLE + 1) {
      // With the view moved in on it, dragging it would take the view along, and so on
      if (!isCloser(w) && !whole) hold = { kind: 'title', dx: x - w.x, dy: y - w.y };
    }
    else if (w.select) {
      const target = levelAt(w, x, y);
      if (target !== undefined || w.select.drag) hold = { kind: 'level', window: w, target, inside: true, y, scrolls: false };
    } else if (w.paused) {
      holdOn(w);
      // It can stay down, to steer from the start
      if (w.program.steers) hold = { kind: 'inside', window: w };
    } else {
      hold = { kind: 'inside', window: w };
      toProgram(w, 'down', x, y, second);
    }
  };

  const pointer = (kind: PointerKind, x: number, y: number, second = false) => {
    if (power !== 'on') return false;
    // The other player's finger is the game's alone, whatever the first is doing
    if (second && !all && front()?.program.shared?.()) {
      toProgram(front()!, kind, x, y, true);
      return true;
    }
    let noticed = kind !== 'move' || open !== undefined || !!hold;
    if (kind === 'down') press(x, y, second);
    if (open !== undefined) {
      const title = titleAt(x, y);
      // Along the bar with a menu open, the next one opens
      if (kind === 'move' && title !== undefined && title !== open) {
        open = title;
        play('tick');
      }
      picked = itemAt(menus()[open], x, y);
    }
    if (kind === 'down') return true;
    const w = front();
    switch (hold?.kind) {
      case 'title':
        if (!w) break;
        // Put down somewhere else, not only pressed
        if (kind === 'move') hold.moved ||= Math.hypot(x - hold.dx - w.x, y - hold.dy - w.y) >= 1;
        else if (hold.moved) play('drop');
        // Its title can always be reached again
        w.x = Math.round(Math.min(SCREEN.w - 30, Math.max(30 - outer(w).w, x - hold.dx)));
        w.y = Math.round(Math.min(SCREEN.h - TITLE, Math.max(BAR, y - hold.dy)));
        break;
      case 'box':
        hold.inside = !!w && boxAt(w, x, y) === hold.does;
        if (kind !== 'up' || !hold.inside) break;
        if (hold.does === 'close') close(w);
        else if (hold.does === 'pause') holdOn(w);
        else if (hold.does === 'levels') pickLevel(w);
        else if (hold.does === 'fill') fill();
        else mute();
        break;
      case 'level': {
        const { window: over, target } = hold, select = over.select;
        if (!select) break;
        if (select.drag && Math.abs(y - hold.y) > SCROLLS) hold.scrolls = true;
        if (hold.scrolls && kind === 'move') {
          select.drag!(y - hold.y);
          hold.y = y;
        }
        hold.inside = !hold.scrolls && target !== undefined && levelAt(over, x, y) === target;
        if (kind === 'up' && hold.inside) chosen(over, select.choose(target!), target !== 'back');
        break;
      }
      case 'icon':
        if (kind === 'up' && iconAt(x, y) === hold.id) openSpot(hold.id);
        break;
      case 'tile':
        if (!all) break;
        if (hold.at === 'bar') {
          if (kind === 'move') all.slide(y);
          break;
        }
        if (hold.at !== 'back' && Math.abs(y - hold.y) > SCROLLS) hold.scrolls = true;
        if (hold.scrolls && kind === 'move') {
          all.scroll(hold.y - y);
          hold.y = y;
        }
        hold.inside = !hold.scrolls && all.targetAt(x, y) === hold.at;
        if (kind !== 'up' || !hold.inside) break;
        if (hold.at === 'back') shutAll();
        else if (hold.at !== undefined) start(GAMES[hold.at]);
        break;
      case 'inside': {
        const { window: under } = hold;
        // First, as letting go may open another program, which pauses this one
        if (kind === 'up') hold = undefined;
        toProgram(under, kind, x, y, second);
        break;
      }
      case 'menu':
        if (kind === 'up' && open !== undefined && picked !== undefined) {
          const item = menus()[open].items[picked];
          open = picked = undefined;
          item?.act();
        }
        break;
      default:
        // Nothing held: a game may follow the mouse as it passes over, and one that is played by it goes on doing so beside its window (Alex)
        if (kind === 'move' && open === undefined && !all && w && (isFollowed() || (inside(x, y, outer(w)) && y > outer(w).y + TITLE))) {
          toProgram(w, 'move', x, y, second);
          noticed = true;
        }
    }
    if (kind === 'up') hold = undefined;
    return noticed;
  };

  const drawWindow = (pen: Pen, w: OpenWindow, isFront: boolean) => {
    const box = outer(w), { title } = PROGRAMS[w.id];
    pen.rect(box.x + 2, box.y + 2, box.w, box.h, 'black');
    pen.box(box.x, box.y, box.w, box.h, 'mist');
    pen.frame(box.x, box.y, box.w, box.h, 'black');
    pen.rect(box.x + 1, box.y + 1, box.w - 2, 1, 'white');
    pen.rect(box.x + 1, box.y + 1, 1, box.h - 2, 'white');
    if (isFront) for (let i = 0; i < 5; i++) pen.rect(box.x + 4, box.y + 4 + i * 2, box.w - 8, 1, 'silver');
    const wide = textWidth(title, true) + 10;
    pen.rect(Math.round(box.x + (box.w - wide) / 2), box.y + 3, wide, 11, 'mist');
    pen.middle(title, box.x + box.w / 2, box.y + 4, isFront ? 'black' : 'slate', true);
    if (isFront) {
      for (const at of titleBoxes(w)) {
        const down = hold?.kind === 'box' && hold.does === at.does && hold.inside;
        pen.rect(at.x - 1, at.y, 12, 11, 'mist');
        pen.box(at.x, at.y, 10, 10, down ? 'slate' : 'mist', down);
        pen.frame(at.x, at.y, 10, 10, 'black');
        const sign = at.does === 'close' ? CROSS : at.does === 'mute' ? (disk.muted ? MUTED : SPEAKER) : at.does === 'levels' ? LEVELS : at.does === 'fill' ? (isFull(w) ? SHRINK : FILL) : w.paused ? GO : PAUSE;
        // Nothing to pause before it starts or once it is over
        const idle = at.does === 'pause' && (!!w.select || (!w.paused && !w.program.playing?.()));
        pen.sprite(sign, at.x + 2, at.y + 2, { x: down ? 'white' : idle ? 'silver' : 'black', r: down ? 'white' : 'red' });
      }
    }
    pen.within(box.x + EDGE, box.y + TITLE + EDGE - 1, w.program.width, w.program.height, pen => {
      if (w.select) w.select.draw(pen, hold?.kind === 'level' && hold.window === w && hold.inside ? hold.target : undefined);
      else w.program.draw(pen);
    });
    if (w.counting) {
      // An outline and no box: what it is over may be just what the player has to see
      const middle = box.x + EDGE + Math.round(w.program.middle ?? w.program.width / 2), top = Math.round(box.y + box.h / 2) - 12;
      const number = (dx: number, dy: number, ink: Ink) => drawBig(pen, `${COUNTS - Math.floor(w.counting!.time)}`, middle + 2 + dx, top + dy, 4, ink);
      for (const dx of [-2, 0, 2]) for (const dy of [-2, 0, 2]) if (dx || dy) number(dx, dy, 'black');
      number(0, 0, 'yellow');
    }
    if (!w.paused || w.select) return;
    const middle = Math.round(box.x + box.w / 2), top = Math.round(box.y + box.h / 2) - 14;
    pen.box(middle - 50, top, 100, 36, 'mist');
    pen.frame(middle - 50, top, 100, 36, 'black');
    pen.middle('Paused', middle, top + 7, 'black', true);
    pen.middle(finger ? 'Tap to go on' : 'Press P or click', middle, top + 21, 'slate');
  };

  const drawAll = (pen: Pen, list: NonNullable<typeof all>, now: Date) => {
    const today = dayOf(now);
    pen.picture(dim(), SCREEN.w, SCREEN.h, 0, 0, true);
    list.draw(pen, hold?.kind === 'tile' && hold.inside ? hold.at : undefined, (pen, i, middle, y, down) => {
      pen.box(middle - 17, y, 34, 32, down ? 'silver' : 'mist', down);
      icons[GAMES[i]](pen, middle - 12, y + 5);
      const went = DAILIES[GAMES[i]];
      if (went) drawDaily(pen, middle - 17, y, went(disk, today));
      pen.middle(nameOf(GAMES[i]), middle, y + 36, down ? 'yellow' : 'white');
    });
  };

  const drawMenus = (pen: Pen, now: Date) => {
    pen.rect(0, 0, SCREEN.w, BAR, 'white');
    pen.rect(0, BAR - 1, SCREEN.w, 1, 'black');
    const list = menus();
    list.forEach((menu, i) => {
      if (i === open) pen.rect(menu.x, 0, menu.w, BAR - 1, 'purple');
      if (menu.title) pen.text(menu.title, menu.x + 6, 3, i === open ? 'white' : 'black', true);
      else pen.sprite(APPLE, menu.x + 5, 1, APPLE_KEY);
    });
    const time = `${now.getHours() % 12 || 12}:${String(now.getMinutes()).padStart(2, '0')} ${now.getHours() < 12 ? 'AM' : 'PM'}`;
    pen.text(time, SCREEN.w - textWidth(time) - 6, 3, 'black');
    if (open === undefined) return;
    const menu = list[open], box = menuBox(menu);
    pen.rect(box.x + 2, box.y + 2, box.w, box.h, 'black');
    pen.box(box.x, box.y, box.w, box.h, 'white');
    pen.frame(box.x, box.y, box.w, box.h, 'black');
    let y = box.y + 2;
    menu.items.forEach((item, i) => {
      if (!item) {
        pen.rect(box.x + 1, y + 2, box.w - 2, 1, 'silver');
        y += 5;
        return;
      }
      if (i === picked) pen.rect(box.x + 1, y, box.w - 2, 13, 'purple');
      pen.text(item.label, box.x + 9, y + 3, i === picked ? 'white' : 'black');
      y += 13;
    });
  };

  const draw = (pen: Pen, now = new Date()) => {
    if (power === 'off') {
      pen.rect(0, 0, SCREEN.w, SCREEN.h, 'black');
      return;
    }
    if (power === 'starting') {
      pen.rect(0, 0, SCREEN.w, SCREEN.h, 'silver');
      pen.box(80, 74, 160, 84, 'mist');
      pen.frame(80, 74, 160, 84, 'black');
      pen.sprite(APPLE, 156, 86, APPLE_KEY);
      pen.middle(`Welcome to ${SYSTEM}`, 160, 106, 'black', true);
      pen.box(100, 130, 120, 9, 'white', true);
      pen.rect(101, 131, Math.round(118 * Math.min(1, starting / BOOT_SECONDS)), 7, 'purple');
      return;
    }
    if (isFull(front())) {
      pen.rect(0, 0, SCREEN.w, SCREEN.h, 'black');
      drawWindow(pen, front()!, true);
      if (arrow) drawArrow(pen, arrow.x, arrow.y);
      return;
    }
    pen.picture(wallpaper(SCREEN.w, SCREEN.h), SCREEN.w, SCREEN.h, 0, 0, true);
    spots().forEach(({ id, at: { x, y } }) => {
      const title = nameOf(id), more = id === 'games' ? 7 : 0;
      const on = hold?.kind === 'icon' && hold.id === id;
      icons[id](pen, x + 12, y);
      const wide = textWidth(title) + 4 + more;
      pen.rect(Math.round(x + 24 - wide / 2), y + 23, wide, CAPITAL + 4, on ? 'purple' : 'mist');
      pen.middle(title, x + 24 - more / 2, y + 25, on ? 'white' : 'black');
      // As a menu has where there is more behind it
      if (more) pen.sprite(['x..', 'xx.', 'xxx', 'xx.', 'x..'], x + 24 + Math.ceil((wide - more) / 2) - 1, y + 26, { x: on ? 'white' : 'black' });
    });
    windows.forEach((w, i) => drawWindow(pen, w, i === windows.length - 1));
    if (all) drawAll(pen, all, now);
    drawMenus(pen, now);
    if (arrow) drawArrow(pen, arrow.x, arrow.y);
  };

  return {
    pointer,
    showArrow: at => { arrow = at && { x: Math.floor(at.x), y: Math.floor(at.y) }; },
    key: (key, repeat = false) => {
      if (power !== 'on') return;
      const plain = plainKey(key), w = front();
      if (!repeat) held.add(plain);
      if (open !== undefined) open = picked = undefined;
      if (all) {
        const marked = all.marked();
        if (all.key(key)) play('tick');
        else if ((key === 'Enter' || key === ' ') && marked !== undefined) start(GAMES[marked]);
        else if (key === 'Backspace') shutAll();
        return;
      }
      if (!w || (repeat && !w.program.repeats)) return;
      if (plain === 'l' && canPick(w.program)) pickLevel(w);
      else if (w.select) {
        if (plain === 'm') mute();
        else if (PICKS.test(plain)) chosen(w, w.select.key(plain), true);
      } else if (plain === 'p' && w.program.playing) holdOn(w);
      else if (plain === 'm' && w.program.loud && !w.program.types) mute();
      else if (w.paused) {
        if (key === ' ' || key === 'Enter') holdOn(w);
      } else if (!w.counting) w.program.key?.(key);
      // Not a shot or a drop: that is what is pressed to go on
      else if (key !== ' ' && key !== 'Enter') {
        if (w.program.steers) w.program.key?.(key);
        else w.counting.key = key;
      }
    },
    keyUp: key => { held.delete(plainKey(key)); },
    keysUp: () => held.clear(),
    pause: on => {
      if (all) return;
      // Told to, it is because nobody is looking
      if (on === undefined) holdOn(front());
      else pause(front(), on);
    },
    mute,
    larger: fill,
    full: () => {
      const w = front();
      if (!isFull(w)) return 1;
      const box = sizeOf(w!);
      return Math.max(1, Math.min(SCREEN.w / (box.w + 2), SCREEN.h / (box.h + 2)));
    },
    scroll: by => {
      if (all) all.scroll(by);
      else if (front()?.select?.drag) front()!.select!.drag!(-by);
      else return !front()?.select && !front()?.paused && !!front()?.program.scroll?.(by);
      return true;
    },
    levels: () => { if (!all) pickLevel(front()); },
    step: dt => {
      if (power === 'off') return 'rest';
      if (power === 'on') {
        const w = front();
        if (all || !w) return 'rest';
        if (w.select) return w.select.step?.(dt) ?? 'rest';
        if (w.paused) return 'rest';
        return w.counting ? countIn(w, dt) : w.program.step?.(dt) ?? 'rest';
      }
      starting += dt;
      if (starting >= BOOT_SECONDS) power = 'on';
      return 'changed';
    },
    draw,
    setPower,
    isOn: () => power !== 'off',
    music,
    showing: () => {
      const w = front();
      return power !== 'on' ? power : all ? 'Games' : w ? PROGRAMS[w.id].title : 'Desktop';
    },
    frontBox: () => { const w = front(); return w && outer(w); },
    about: () => {
      const w = all ? undefined : front();
      return {
        pad: w?.program.pad, typing: !!w?.program.repeats && !w.program.keys?.(), keys: w?.program.keys?.(), closer: isCloser(w), larger: w && canFill(w) ? isLarger() : undefined, steady: !!w && !w.select && (!!w.program.shared || (!w.paused && !!w.program.playing?.())), loud: !!w?.program.loud, muted: disk.muted,
        paused: !!w?.paused, canPause: !!w && !w.select && (!!w.paused || !!w.program.playing?.()),
        canPick: !!w && canPick(w.program), picking: !!w?.select,
        followed: isFollowed(),
        shared: !!w && !w.paused && !w.select && !!w.program.shared?.()
      };
    }
  };
};

/** The marble with every other dot black, behind Games: worked out once */
let dark: Uint8Array | undefined;
const dim = () => (dark ??= wallpaper(SCREEN.w, SCREEN.h).map((ink, i) => ((i % SCREEN.w) + Math.floor(i / SCREEN.w)) % 2 ? ink : INKS.indexOf('black')));

/** The × in a window's close box */
const CROSS = ['x....x', '.x..x.', '..xx..', '..xx..', '.x..x.', 'x....x'];
/** Has a game take the whole screen, and gives it back */
const FILL = ['xxxxxx', 'xxxxxx', 'x....x', 'x....x', 'x....x', 'xxxxxx'];
const SHRINK = ['..xxxx', '..x..x', 'xxxx.x', 'x..xxx', 'x..x..', 'xxxx..'];
const PAUSE = ['xx..xx', 'xx..xx', 'xx..xx', 'xx..xx', 'xx..xx', 'xx..xx'];
const GO = ['xx....', 'xxxx..', 'xxxxxx', 'xxxxxx', 'xxxx..', 'xx....'];
const LEVELS = ['xx..xx', 'xx..xx', '......', '......', 'xx..xx', 'xx..xx'];
const SPEAKER = ['..x..x', '.xx.x.', 'xxx.x.', 'xxx.x.', '.xx.x.', '..x..x'];
const MUTED = ['r.x..r', '.rx.r.', 'xxrr..', 'xxrr..', '.rx.r.', 'r.x..r'];
const plainKey = (key: string) => (key.length === 1 ? key.toLowerCase() : key);
const ARROW = ['k..........', 'kk.........', 'kwk........', 'kwwk.......', 'kwwwk......', 'kwwwwk.....', 'kwwwwwk....', 'kwwwwwwk...', 'kwwwwwwwk..', 'kwwwwkkkkk.', 'kwwkwk.....', 'kwkkwwk....', 'kk..kwk....', 'k...kwwk...', '.....kk....'];
/** How big the arrow is, in dots; its point is its top left corner */
export const ARROW_SIZE = { w: ARROW[0].length, h: ARROW.length };
export const drawArrow = (pen: Pen, x: number, y: number) => pen.sprite(ARROW, x, y, { k: 'black', w: 'white' });
