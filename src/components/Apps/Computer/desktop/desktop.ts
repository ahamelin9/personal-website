// The small desktop on the 3D computer's screen: a menu bar, icons and
// windows, drawn in 320×240 pixels. It knows nothing of 3D or the page:
// scene.ts hands it the mouse and the keys and shows what it draws. Pure but
// for the pen it is given, with tests (desktop.test.ts).
import { createBricks } from './bricks';
import { suitSprite } from './cards';
import { CAPITAL, textWidth } from './font';
import { choose, chooseByKey, drawSelect, openSelect, targetAt, type Select, type Target } from './levels';
import { createMines } from './mines';
import { createNotePad } from './notepad';
import { createPacMan } from './pacman';
import { createPaint } from './paint';
import { INKS, type Ink, type Pen } from './pen';
import type { Disk, Host, Pad, PointerKind, Program, Stepped } from './program';
import { createSnake } from './snake';
import { createSolitaire } from './solitaire';
import type { SoundName } from './sounds';
import { createTetris } from './tetris';
import { wallpaper } from './wallpaper';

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
    pen.text(`${DESKTOP_ICONS.length} programs, written for this site`, 12, 58, 'black');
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
  }
};

interface ProgramInfo { title: string; create: (host: Host) => Program; icon?: keyof typeof icons; at: [x: number, y: number] }
const PROGRAMS = {
  note: { title: 'Note Pad', create: createNotePad, icon: 'note', at: [18, 24] },
  paint: { title: 'Paint', create: createPaint, icon: 'paint', at: [22, 32] },
  snake: { title: 'Snake', create: createSnake, icon: 'snake', at: [38, 34] },
  bricks: { title: 'Bricks', create: createBricks, icon: 'bricks', at: [34, 28] },
  mines: { title: 'Mines', create: createMines, icon: 'mines', at: [60, 36] },
  pacman: { title: 'Pac-Man', create: createPacMan, icon: 'pacman', at: [30, 16] },
  tetris: { title: 'Tetris', create: createTetris, icon: 'tetris', at: [40, 22] },
  solitaire: { title: 'Solitaire', create: createSolitaire, icon: 'solitaire', at: [4, 17] },
  about: { title: 'About', create: createAbout, at: [50, 60] }
} as const satisfies Record<string, ProgramInfo>;
export type ProgramId = keyof typeof PROGRAMS;
const DESKTOP_ICONS = ['note', 'paint', 'snake', 'bricks', 'mines', 'pacman', 'tetris', 'solitaire'] as const satisfies readonly ProgramId[];
/** What each is called, for the test that keeps the README and Finder's note up to date */
export const TITLES = DESKTOP_ICONS.map(id => PROGRAMS[id].title);
const ICON = { x: SCREEN.w - 50, y: BAR + 6, w: 48, h: 43 };
/** Down the right-hand side, five to a column, then the next column in */
const iconSpot = (i: number) => ({ x: ICON.x - Math.floor(i / 5) * 50, y: ICON.y + (i % 5) * ICON.h, w: ICON.w, h: ICON.h - 3 });

interface OpenWindow { id: ProgramId; program: Program; x: number; y: number; paused?: boolean; /** Its level select, while that is open over it */ select?: Select }
type TitleBox = 'close' | 'pause' | 'mute' | 'levels';
interface MenuItem { label: string; act: () => void }
interface Menu { title: string; items: (MenuItem | null)[]; x: number; w: number }

/** What a press got hold of, until it lets go */
type Hold =
  | { kind: 'title'; dx: number; dy: number }
  | { kind: 'box'; does: TitleBox; inside: boolean }
  | { kind: 'inside'; window: OpenWindow }
  | { kind: 'level'; window: OpenWindow; target: Target; inside: boolean }
  | { kind: 'icon'; id: ProgramId }
  | { kind: 'menu' };

/** What the front window is, for the buttons round the computer */
export interface Front {
  pad?: Pad;
  /** It is for writing in */
  typing: boolean;
  loud: boolean;
  muted: boolean;
  paused: boolean;
  /** It is a game that is going on, or paused */
  canPause: boolean;
  /** It has levels, and whether its level select is open */
  canPick: boolean;
  picking: boolean;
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
  /** Opens the level select of the game in front, or closes it */
  levels: () => void;
  step: (dt: number) => Stepped;
  draw: (pen: Pen, now?: Date) => void;
  /** On, or off at once */
  setPower: (on: boolean) => void;
  isOn: () => boolean;
  /** What is showing, in a few words, for the checks: off, starting, Desktop or the front window's title */
  showing: () => string;
  about: () => Front;
}

const inside = (x: number, y: number, box: { x: number; y: number; w: number; h: number }) => x >= box.x && y >= box.y && x < box.x + box.w && y < box.y + box.h;
const outer = (w: OpenWindow) => ({ x: w.x, y: w.y, w: w.program.width + EDGE * 2, h: w.program.height + TITLE + EDGE * 2 });

export const createDesktop = (disk: Disk, sound: (name: SoundName) => void = () => {}, finger = false): Desktop => {
  const held = new Set<string>();
  const play = (name: SoundName) => { if (!disk.muted) sound(name); };
  const mute = () => { disk.muted = !disk.muted; };
  let power: 'on' | 'off' | 'starting' = 'on', starting = 0;
  /** The front one last */
  let windows: OpenWindow[] = [];
  let hold: Hold | undefined;
  let open: number | undefined, picked: number | undefined;
  let arrow: { x: number; y: number } | undefined;

  const front = () => windows.at(-1);
  const close = (w: OpenWindow | undefined) => { windows = windows.filter(o => o !== w); };
  /** Starts it again if it is paused already; only a game that is going on can be */
  const pause = (w: OpenWindow | undefined, on = !w?.paused) => {
    // It stays paused under its level select
    if (w && (on || !w.select)) w.paused = on && (w.paused || !!w.program.playing?.());
  };
  /** The game waits under it, and is still paused once it closes, for the player to go on when ready */
  const pickLevel = (w: OpenWindow | undefined) => {
    if (!w?.program.levels) return;
    pause(w, true);
    w.select = w.select ? undefined : openSelect(w.program.levels);
  };
  const chosen = (w: OpenWindow, close: boolean, picked: boolean) => {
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
  const start = (id: ProgramId) => {
    const there = windows.find(w => w.id === id);
    if (there) {
      bringForward(there);
      return;
    }
    const { create, at } = PROGRAMS[id];
    pause(front(), true);
    const w: OpenWindow = { id, program: create({ disk, held, play, finger, pick: () => pickLevel(w) }), x: at[0], y: at[1] };
    windows.push(w);
  };
  const setPower = (on: boolean) => {
    if (on === (power !== 'off')) return;
    power = on ? 'starting' : 'off';
    starting = 0;
    windows = [];
    hold = undefined;
    open = picked = undefined;
    held.clear();
    if (on) play('chime');
  };

  const menus = (): Menu[] => {
    const list: { title: string; items: (MenuItem | null)[] }[] = [{
      title: '',
      items: [
        { label: 'About This Computer', act: () => start('about') },
        null,
        ...DESKTOP_ICONS.map(id => ({ label: PROGRAMS[id].title, act: () => start(id) })),
        null,
        { label: 'Shut Down', act: () => setPower(false) }
      ]
    }];
    const w = front();
    if (w) {
      const { fresh, levels } = w.program;
      list.push({ title: PROGRAMS[w.id].title, items: [...(fresh ? [{ label: 'New', act: () => {
        w.paused = false;
        w.select = undefined;
        fresh();
      } }] : []), ...(levels ? [{ label: 'Levels', act: () => pickLevel(w) }] : []), { label: 'Close', act: () => close(w) }] });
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
  const iconAt = (x: number, y: number) => DESKTOP_ICONS.find((_, i) => inside(x, y, iconSpot(i)));
  /** The little boxes in its title: close on the left, and a game's levels, pause and sound on the right */
  const titleBoxes = (w: OpenWindow) => {
    const { program: { loud, playing, levels }, x, y } = w, right = x + outer(w).w - 15;
    const list: { does: TitleBox; x: number; y: number; w: number; h: number }[] = [{ does: 'close', x: x + 5, y: y + 3, w: 10, h: 10 }];
    if (loud) list.push({ does: 'mute', x: right, y: y + 3, w: 10, h: 10 });
    if (playing) list.push({ does: 'pause', x: right - 13, y: y + 3, w: 10, h: 10 });
    if (levels) list.push({ does: 'levels', x: right - 26, y: y + 3, w: 10, h: 10 });
    return list;
  };
  const boxAt = (w: OpenWindow, x: number, y: number) => titleBoxes(w).find(b => inside(x, y, b))?.does;
  const levelAt = (w: OpenWindow, x: number, y: number) =>
    w.select && targetAt(w.program.levels!, w.select, w.program.width, w.program.height, x - w.x - EDGE, y - w.y - TITLE - EDGE + 1);
  const toProgram = (w: OpenWindow, kind: PointerKind, x: number, y: number, second: boolean) =>
    !w.paused && !w.select && w.program.pointer?.(kind, x - w.x - EDGE, y - w.y - TITLE - EDGE + 1, second);

  const press = (x: number, y: number, second: boolean) => {
    if (open !== undefined || y < BAR) {
      const title = titleAt(x, y);
      if (open !== undefined && title === undefined && itemAt(menus()[open], x, y) === undefined) {
        open = undefined;
        return;
      }
      if (title !== undefined) open = open === title ? undefined : title;
      hold = { kind: 'menu' };
      return;
    }
    const w = windows.findLast(o => inside(x, y, outer(o)));
    if (!w) {
      const id = iconAt(x, y);
      if (id) hold = { kind: 'icon', id };
      return;
    }
    bringForward(w);
    const box = boxAt(w, x, y);
    if (box) hold = { kind: 'box', does: box, inside: true };
    else if (y < w.y + TITLE + 1) hold = { kind: 'title', dx: x - w.x, dy: y - w.y };
    else if (w.select) {
      const target = levelAt(w, x, y);
      if (target !== undefined) hold = { kind: 'level', window: w, target, inside: true };
    } else if (w.paused) w.paused = false;
    else {
      hold = { kind: 'inside', window: w };
      toProgram(w, 'down', x, y, second);
    }
  };

  const pointer = (kind: PointerKind, x: number, y: number, second = false) => {
    if (power !== 'on') return false;
    let noticed = kind !== 'move' || open !== undefined || !!hold;
    if (kind === 'down') press(x, y, second);
    if (open !== undefined) {
      const title = titleAt(x, y);
      // Along the bar with a menu open, the next one opens
      if (kind === 'move' && title !== undefined) open = title;
      picked = itemAt(menus()[open], x, y);
    }
    if (kind === 'down') return true;
    const w = front();
    switch (hold?.kind) {
      case 'title':
        if (!w) break;
        // Its title can always be reached again
        w.x = Math.round(Math.min(SCREEN.w - 30, Math.max(30 - outer(w).w, x - hold.dx)));
        w.y = Math.round(Math.min(SCREEN.h - TITLE, Math.max(BAR, y - hold.dy)));
        break;
      case 'box':
        hold.inside = !!w && boxAt(w, x, y) === hold.does;
        if (kind !== 'up' || !hold.inside) break;
        if (hold.does === 'close') close(w);
        else if (hold.does === 'pause') pause(w);
        else if (hold.does === 'levels') pickLevel(w);
        else mute();
        break;
      case 'level': {
        const { window: over, target } = hold;
        hold.inside = levelAt(over, x, y) === target;
        if (kind === 'up' && hold.inside) chosen(over, choose(over.program.levels!, over.select!, target), target !== 'back');
        break;
      }
      case 'icon':
        if (kind === 'up' && iconAt(x, y) === hold.id) start(hold.id);
        break;
      case 'inside':
        toProgram(hold.window, kind, x, y, second);
        break;
      case 'menu':
        if (kind === 'up' && open !== undefined && picked !== undefined) {
          const item = menus()[open].items[picked];
          open = picked = undefined;
          item?.act();
        }
        break;
      default:
        // Nothing held: a game may follow the mouse as it passes over
        if (kind === 'move' && open === undefined && w && inside(x, y, outer(w)) && y > w.y + TITLE) {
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
        const sign = at.does === 'close' ? CROSS : at.does === 'mute' ? (disk.muted ? MUTED : SPEAKER) : at.does === 'levels' ? LEVELS : w.paused ? GO : PAUSE;
        // Nothing to pause before it starts or once it is over
        const idle = at.does === 'pause' && (!!w.select || (!w.paused && !w.program.playing?.()));
        pen.sprite(sign, at.x + 2, at.y + 2, { x: down ? 'white' : idle ? 'silver' : 'black', r: down ? 'white' : 'red' });
      }
    }
    pen.within(box.x + EDGE, box.y + TITLE + EDGE - 1, w.program.width, w.program.height, pen => {
      const { select, program: { levels, width, height } } = w;
      if (select && levels) drawSelect(pen, levels, select, width, height, hold?.kind === 'level' && hold.window === w && hold.inside ? hold.target : undefined);
      else w.program.draw(pen);
    });
    if (!w.paused || w.select) return;
    const middle = Math.round(box.x + box.w / 2), top = Math.round(box.y + box.h / 2) - 14;
    pen.box(middle - 50, top, 100, 36, 'mist');
    pen.frame(middle - 50, top, 100, 36, 'black');
    pen.middle('Paused', middle, top + 7, 'black', true);
    pen.middle(finger ? 'Tap to go on' : 'Press P or click', middle, top + 21, 'slate');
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
    pen.picture(wallpaper(SCREEN.w, SCREEN.h), SCREEN.w, SCREEN.h, 0, 0, true);
    DESKTOP_ICONS.forEach((id, i) => {
      const { title, icon } = PROGRAMS[id], { x, y } = iconSpot(i);
      const on = hold?.kind === 'icon' && hold.id === id;
      icons[icon](pen, x + 12, y);
      const wide = textWidth(title) + 4;
      pen.rect(Math.round(x + 24 - wide / 2), y + 24, wide, CAPITAL + 4, on ? 'purple' : 'mist');
      pen.middle(title, x + 24, y + 26, on ? 'white' : 'black');
    });
    windows.forEach((w, i) => drawWindow(pen, w, i === windows.length - 1));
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
      if (!w || (repeat && !w.program.repeats)) return;
      if (plain === 'l' && w.program.levels) pickLevel(w);
      else if (w.select) {
        if (plain === 'm') mute();
        else chosen(w, chooseByKey(w.program.levels!, w.select, plain), true);
      } else if (plain === 'p' && w.program.playing) pause(w);
      else if (plain === 'm' && w.program.loud) mute();
      else if (!w.paused) w.program.key?.(key);
      else if (key === ' ' || key === 'Enter') w.paused = false;
    },
    keyUp: key => { held.delete(plainKey(key)); },
    keysUp: () => held.clear(),
    pause: on => pause(front(), on),
    mute,
    levels: () => pickLevel(front()),
    step: dt => {
      if (power === 'off') return 'rest';
      if (power === 'on') return (!front()?.paused && !front()?.select && front()?.program.step?.(dt)) || 'rest';
      starting += dt;
      if (starting >= BOOT_SECONDS) power = 'on';
      return 'changed';
    },
    draw,
    setPower,
    isOn: () => power !== 'off',
    showing: () => {
      const w = front();
      return power !== 'on' ? power : w ? PROGRAMS[w.id].title : 'Desktop';
    },
    about: () => {
      const w = front();
      return {
        pad: w?.program.pad, typing: !!w?.program.repeats, loud: !!w?.program.loud, muted: disk.muted,
        paused: !!w?.paused, canPause: !!w && !w.select && (!!w.paused || !!w.program.playing?.()),
        canPick: !!w?.program.levels, picking: !!w?.select
      };
    }
  };
};

/** The × in a window's close box */
const CROSS = ['x....x', '.x..x.', '..xx..', '..xx..', '.x..x.', 'x....x'];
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
