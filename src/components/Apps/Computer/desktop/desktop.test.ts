import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { findNode } from '../../Finder/finderFiles';
import { createBricks } from './bricks';
import { createDesktop, SCREEN, TITLES } from './desktop';
import type { Pen } from './pen';
import { createDisk, GAMES, type GameId } from './program';
import { packDisk, unpackDisk } from './save';
import { SOUNDS, type SoundName } from './sounds';

const make = () => {
  const heard: SoundName[] = [];
  const disk = createDisk(), desktop = createDesktop(disk, name => heard.push(name));
  const click = (x: number, y: number, second = false) => {
    desktop.pointer('down', x, y, second);
    desktop.pointer('up', x, y, second);
  };
  /** Down the right: Games, and the three games last played. Beside them, where a window can be on top: Note Pad and Paint */
  const icon = (n: number, column = 0) => click(SCREEN.w - 26 - column * 50, 32 + n * 43);
  /** From the apple menu, whatever is open */
  const app = (title: 'Note Pad' | 'Paint') => {
    click(12, 6);
    click(40, title === 'Paint' ? 65 : 52);
  };
  const tile = (id: GameId) => click(36 + (GAMES.indexOf(id) % 5) * 62, 60 + Math.floor(GAMES.indexOf(id) / 5) * 59);
  /** A game by way of Games, wherever its icon is */
  const game = (id: GameId) => {
    icon(0);
    tile(id);
  };
  const type = (text: string) => [...text].forEach(letter => desktop.key(letter));
  return { disk, desktop, click, icon, app, tile, game, type, heard };
};
/** Writes down what it is asked to print */
const reader = () => {
  const said: string[] = [];
  const nothing = () => {};
  const pen: Pen = {
    rect: nothing, frame: nothing, box: nothing, sprite: nothing, picture: nothing,
    text: t => { said.push(t); }, middle: t => { said.push(t); }, button: t => { said.push(t); },
    within: (_x, _y, _w, _h, draw) => draw(pen)
  };
  return { pen, said };
};

describe('the small desktop', () => {
  it('opens each program from its icon, once, and every game from Games', () => {
    const { desktop, app } = make();
    for (const [i, title] of ['Games', 'Snake', 'Tetris', 'Pac-Man', 'Note Pad', 'Paint', 'Dictionary'].entries()) {
      const d = make();
      d.icon(i % 4, i < 4 ? 0 : 1);
      expect(d.desktop.showing()).toBe(title);
    }
    expect(GAMES.map(id => {
      const d = make();
      d.game(id);
      return d.desktop.showing();
    })).toEqual(TITLES.slice(3));
    app('Note Pad');
    app('Note Pad');
    desktop.pointer('down', 18 + 8, 24 + 7);
    desktop.pointer('up', 18 + 8, 24 + 7);
    expect(desktop.showing()).toBe('Desktop');
  });

  it('keeps the three games last played on the desktop, the latest first, clear of every window', () => {
    const { disk, desktop, icon, app, game } = make();
    game('chess');
    expect(disk.recent).toEqual(['chess', 'snake', 'tetris']);
    game('golf');
    game('chess');
    expect(disk.recent).toEqual(['chess', 'golf', 'snake']);
    icon(2);
    expect(desktop.showing()).toBe('Mini Golf');
    app('Note Pad');
    expect(disk.recent).toEqual(['golf', 'chess', 'snake']);
    // Its own window never covers an icon
    for (const id of GAMES) {
      const d = make();
      d.game(id);
      d.icon(0);
      expect(d.desktop.showing(), id).toBe('Games');
    }
  });

  it('goes from the Dictionary to Word Processor by Play', () => {
    const { desktop, icon, click } = make();
    icon(2, 1);
    expect(desktop.showing()).toBe('Dictionary');
    // The button at the top right of its window
    click(6 + 3 + 210, 20 + 16 + 12);
    expect(desktop.showing()).toBe('Word Processor');
  });

  it('goes back from Games by its button and not by a press beside them, and works it by keys, with the game in front waiting', () => {
    const { desktop, icon, click, game } = make();
    game('invaders');
    desktop.key(' ');
    expect(desktop.about().canPause).toBe(true);
    icon(0);
    expect(desktop.about()).toMatchObject({ canPause: false, loud: false, pad: undefined });
    expect(desktop.step(0.1)).toBe('rest');
    click(160, 26);
    expect(desktop.showing()).toBe('Games');
    click(30, 28);
    expect(desktop.showing()).toBe('Space Invaders');
    expect(desktop.about().paused).toBe(true);
    icon(0);
    for (const key of ['ArrowRight', 'ArrowRight', 'ArrowDown', 'Enter']) desktop.key(key);
    expect(desktop.showing()).toBe('Frogger');
  });

  it('gives a game the whole screen by the button in its title and not before, and remembers', () => {
    const disk = createDisk();
    const begin = (finger: boolean) => {
      const desktop = createDesktop(disk, () => {}, finger);
      const press = (x: number, y: number) => {
        desktop.pointer('down', x, y);
        desktop.pointer('up', x, y);
      };
      const button = () => {
        const { x, y, w } = desktop.frontBox()!;
        press(x + w - 15 - 34, y + 7);
      };
      press(SCREEN.w - 26, 32);
      // Not while they all show
      expect(desktop.about().larger).toBeUndefined();
      expect(desktop.full()).toBe(1);
      press(98, 60);
      return { desktop, press, button };
    };
    const { desktop: phone, button: onPhone } = begin(true);
    expect(phone.about().larger).toBe(false);
    expect(phone.full()).toBe(1);
    onPhone();
    expect(phone.about().larger).toBe(true);
    expect(phone.full()).toBeGreaterThan(1.2);
    // In the middle, as that is the part shown
    const box = phone.frontBox()!;
    expect(Math.abs(box.x * 2 + box.w - SCREEN.w)).toBeLessThan(2);
    expect(Math.abs(box.y * 2 + box.h - SCREEN.h)).toBeLessThan(2);

    onPhone();

    const { desktop, press, button } = begin(false), before = desktop.frontBox()!;
    expect(desktop.full()).toBe(1);
    button();
    expect(desktop.full()).toBeGreaterThan(1.2);
    expect(unpackDisk(packDisk(disk)).larger).toBe(true);
    // The icons beside it and the menus over it don't show, so they do nothing
    press(SCREEN.w - 26, 32);
    press(30, 5);
    expect(desktop.showing()).toBe('Bricks');
    button();
    expect(desktop.frontBox()).toEqual(before);
    expect(begin(true).desktop.full()).toBe(1);
  });

  it('has every button of every game in its title, none over another, and all of a game in the picture when it is full', () => {
    for (const [i, id] of GAMES.entries()) {
      const desktop = createDesktop(createDisk(), () => {}, false);
      const press = (x: number, y: number) => {
        desktop.pointer('down', x, y);
        desktop.pointer('up', x, y);
      };
      press(SCREEN.w - 26, 32);
      press(36 + (i % 5) * 62, 60 + Math.floor(i / 5) * 59);
      desktop.larger();
      const { w, h } = desktop.frontBox()!, full = desktop.full();
      expect(w * full, id).toBeLessThanOrEqual(SCREEN.w);
      expect(h * full, id).toBeLessThanOrEqual(SCREEN.h);
      expect(full, id).toBeGreaterThan(1.05);
      // Each is pressed where it is drawn: its frame is the only black one of its size
      const places: number[] = [], { pen } = reader();
      desktop.draw({ ...pen, frame: (x, _y, wide, high) => { if (wide === 10 && high === 10) places.push(x); } });
      places.sort((a, b) => a - b);
      expect(places.length, id).toBeGreaterThanOrEqual(3);
      places.slice(1).forEach((x, at) => expect(x - places[at], id).toBeGreaterThanOrEqual(13));
    }
  });

  it('takes two fingers for a pinch only while nothing is being played, and at Pong never', () => {
    const { desktop, game } = make(), steady = () => desktop.about().steady;
    game('bricks');
    expect(steady()).toBe(false);
    desktop.key(' ');
    expect(steady()).toBe(true);
    desktop.key('p');
    expect(steady()).toBe(false);
    game('pong');
    expect(steady()).toBe(true);
    desktop.key('2');
    desktop.key('p');
    expect(steady()).toBe(true);
  });

  it('gives each of two players at Pong a finger of their own', () => {
    const { desktop, game } = make();
    game('pong');
    expect(desktop.about().shared).toBe(false);
    desktop.key('2');
    expect(desktop.about().shared).toBe(true);
    const bats = () => {
      const list: number[] = [], { pen } = reader();
      desktop.draw({ ...pen, rect: (_x, y, w, h) => { if (w === 5 && h === 30) list.push(y + 15); }, within: (_x, _y, _w, _h, draw) => draw({ ...pen, within: (_a, _b, _c, _d, inner) => inner({ ...pen, rect: (_e, y, w, h) => { if (w === 5 && h === 30) list.push(y + 15); } }) }) });
      return list;
    };
    const top = 30 + 13 + 3 - 1 + 14;
    desktop.pointer('down', 40, top + 40);
    desktop.pointer('down', 230, top + 120, true);
    expect(bats()).toEqual([40, 120]);
    desktop.pointer('move', 60, top + 90);
    desktop.pointer('move', 200, top + 50, true);
    expect(bats()).toEqual([90, 50]);
    desktop.pointer('up', 60, top + 90);
    desktop.pointer('move', 200, top + 70, true);
    expect(bats()).toEqual([90, 70]);
    desktop.key('p');
    expect(desktop.about().shared).toBe(false);
  });

  it('keeps what was written after its window closes and the power goes off', () => {
    const { disk, desktop, app, type } = make();
    app('Note Pad');
    type('Hi');
    desktop.key('Enter');
    type('you!');
    desktop.key('Backspace');
    expect(disk.note).toBe('Hi\nyou');
    desktop.setPower(false);
    expect(desktop.showing()).toBe('off');
    type('lost');
    desktop.setPower(true);
    for (let i = 0; i < 100; i++) desktop.step(0.05);
    app('Note Pad');
    const { pen, said } = reader();
    desktop.draw(pen);
    expect(said).toContain('you');
  });

  it('works its menus by clicks and by dragging', () => {
    const { desktop, click } = make();
    click(12, 6);
    click(40, 14 + 2 + 5);
    expect(desktop.showing()).toBe('About');
    click(12, 6);
    click(40, 14 + 2 + 13 + 5 + 5);
    expect(desktop.showing()).toBe('Games');
    desktop.pointer('down', 12, 6);
    desktop.pointer('move', 40, 14 + 2 + 13 + 5 + 13 + 5);
    desktop.pointer('up', 40, 14 + 2 + 13 + 5 + 13 + 5);
    expect(desktop.showing()).toBe('Note Pad');
    click(40, 6);
    click(200, 200);
    expect(desktop.showing()).toBe('Note Pad');
  });

  it('drags a window by its title, never out of reach', () => {
    const { desktop, app, click } = make();
    app('Note Pad');
    desktop.pointer('down', 100, 30);
    desktop.pointer('move', 130, 60);
    desktop.pointer('up', 130, 60);
    click(18 + 30 + 8, 24 + 30 + 7);
    expect(desktop.showing()).toBe('Desktop');
    app('Note Pad');
    desktop.pointer('down', 100, 30);
    desktop.pointer('move', 9000, 9000);
    desktop.pointer('up', 9000, 9000);
    click(SCREEN.w - 30 + 8, SCREEN.h - 13 + 7);
    expect(desktop.showing()).toBe('Desktop');
  });

  it('says when a move changes nothing, so it need not be drawn', () => {
    const { desktop, click, game } = make();
    expect(desktop.pointer('move', 100, 100)).toBe(false);
    click(12, 6);
    expect(desktop.pointer('move', 100, 100)).toBe(true);
    click(100, 200);
    game('bricks');
    expect(desktop.pointer('move', SCREEN.w - 5, SCREEN.h - 5)).toBe(false);
    expect(desktop.pointer('move', 100, 100)).toBe(true);
  });

  it('only moves on while something is playing', () => {
    const { desktop, game } = make();
    expect(desktop.step(0.05)).toBe('rest');
    game('snake');
    expect(desktop.step(0.05)).toBe('rest');
    desktop.key('ArrowUp');
    expect(desktop.step(0.05)).toBe('busy');
    expect(desktop.step(0.2)).toBe('changed');
  });

  it('pauses a game with P, its button, or another window coming in front', () => {
    const { desktop, click, app, game } = make();
    game('tetris');
    expect(desktop.about()).toMatchObject({ canPause: false, paused: false, loud: true });
    desktop.key('p');
    expect(desktop.about().paused).toBe(false);
    desktop.key('ArrowLeft');
    desktop.key('p');
    expect(desktop.about()).toMatchObject({ canPause: true, paused: true });
    expect(desktop.step(5)).toBe('rest');
    desktop.key('ArrowLeft');
    expect(desktop.about().paused).toBe(true);
    desktop.key('p');
    expect(desktop.about().paused).toBe(false);
    // Its button is second from the right of the title
    const { pen } = reader(), signs: number[][] = [];
    desktop.draw({ ...pen, sprite: (rows, x, y) => { if (rows.length === 6) signs.push([x, y]); } });
    expect(signs).toHaveLength(5);
    const [x, y] = signs[2];
    click(x + 2, y + 2);
    expect(desktop.about().paused).toBe(true);
    // A click inside goes on, and does nothing else
    click(80, 100);
    expect(desktop.about().paused).toBe(false);
    app('Note Pad');
    expect(desktop.about()).toMatchObject({ typing: true, canPause: false });
    desktop.key('p');
    game('tetris');
    expect(desktop.about().paused).toBe(true);
  });

  it('counts 3, 2, 1 before a paused game goes on', () => {
    const { desktop, game, heard } = make();
    const numbers = () => {
      // Left of the icons, some of which are yellow too
      let big = false;
      desktop.draw({ ...reader().pen, rect: (x, _y, _w, h, ink) => { big ||= x < 200 && h === 4 && ink === 'yellow'; }, within: () => {} });
      return big;
    };
    game('tetris');
    desktop.key('ArrowUp');
    desktop.key('p');
    heard.length = 0;
    desktop.key('p');
    expect(numbers()).toBe(true);
    for (let i = 0; i < 29; i++) desktop.step(0.1);
    // A turn would be heard, and a drop would land: neither is taken yet
    desktop.key('ArrowUp');
    desktop.keyUp('ArrowUp');
    desktop.key(' ');
    expect(heard).toEqual(['count', 'count', 'count']);
    desktop.step(0.2);
    expect(heard).toEqual(['count', 'count', 'count', 'go']);
    expect(numbers()).toBe(false);
    // What is held as it ends is
    desktop.key('p');
    desktop.key('p');
    desktop.key('ArrowUp');
    heard.length = 0;
    for (let i = 0; i < 31; i++) desktop.step(0.1);
    expect(heard).toEqual(['count', 'count', 'go', 'turn']);
    // Paused again while it counts, it starts over
    desktop.key('p');
    desktop.key('p');
    desktop.step(2);
    desktop.pause(true);
    expect(desktop.about().paused).toBe(true);
    expect(desktop.step(5)).toBe('rest');
    expect(numbers()).toBe(false);
  });

  it('takes the way to go while it counts, for a game that is steered', () => {
    const { desktop, game } = make();
    const inks = () => {
      const all: string[] = [], pen: Pen = { ...reader().pen, rect: (...of) => { all.push(of.join()); }, box: (...of) => { all.push(of.join()); }, within: (_x, _y, _w, _h, draw) => draw(pen) };
      desktop.draw(pen);
      return all.join();
    };
    game('bricks');
    desktop.key(' ');
    desktop.key('p');
    desktop.key('p');
    const before = inks();
    desktop.key('ArrowLeft');
    expect(inks()).not.toBe(before);
  });

  it('lets go of a game’s own button as it pauses, though the finger lifts later', () => {
    const { desktop, game } = make();
    const dots = () => {
      const all: string[] = [], pen: Pen = { ...reader().pen, button: (label, _x, _y, _w, _h, down) => { if (down) all.push(label); }, within: (_x, _y, _w, _h, draw) => draw(pen) };
      desktop.draw(pen);
      return all;
    };
    game('tetris');
    desktop.key('ArrowUp');
    // Down until its Left button is under it, wherever the window opened
    let at: [number, number] | undefined;
    const box = desktop.frontBox()!;
    for (let y = box.y + 100; y < box.y + box.h && !at; y += 6) for (let x = box.x + 100; x < box.x + box.w && !at; x += 8) {
      desktop.pointer('down', x, y);
      if (dots().includes('Left')) at = [x, y];
      else desktop.pointer('up', x, y);
    }
    expect(at).toBeDefined();
    desktop.pause(true);
    expect(dots()).toEqual([]);
    desktop.pointer('up', ...at!);
    desktop.key('p');
    expect(desktop.about().paused).toBe(false);
    expect(dots()).toEqual([]);
  });

  it('opens the level select over a game, which waits under it', () => {
    const { disk, desktop, click, app, game } = make(), said = () => {
      const { pen, said } = reader();
      desktop.draw(pen);
      return said;
    };
    disk.levels.bricks = { reached: 2 };
    game('bricks');
    expect(desktop.about()).toMatchObject({ canPick: true, picking: false });
    desktop.key(' ');
    desktop.step(0.1);
    // Its button in the title: the third from the right
    const { width } = createBricks({ disk, held: new Set(), play: () => {}, finger: false, pick: () => {} });
    const right = 34 + width + 6;
    click(right - 36, 36);
    expect(desktop.about()).toMatchObject({ picking: true, canPause: false });
    expect(said()).toContain('Pick a level');
    expect(desktop.step(0.1)).toBe('rest');
    // Back to the same game, which waits until the player goes on
    desktop.levels();
    expect(desktop.about()).toMatchObject({ picking: false, paused: true });
    expect(said()).toContain('Paused');
    desktop.key('l');
    desktop.key('ArrowRight');
    desktop.key('ArrowRight');
    desktop.key(' ');
    expect(said()).toContain('Not reached yet');
    desktop.key('ArrowLeft');
    desktop.key(' ');
    expect(desktop.about()).toMatchObject({ picking: false, paused: false, canPause: false });
    expect(said()).toContain('Level 2');
    // And from the first screen's own button
    click(34 + 3 + width / 2, 170);
    expect(desktop.about().picking).toBe(true);
    desktop.levels();
    // Closed and opened again, it is back at level 1, with level 2 still there to pick
    click(34 + 8, 36);
    expect(desktop.about().canPick).toBe(false);
    game('bricks');
    expect(said()).toContain('Level 1');
    expect(said()).not.toContain('Level 2');
    expect(disk.levels.bricks).toEqual({ reached: 2 });
    app('Note Pad');
    expect(desktop.about().canPick).toBe(false);
  });

  it('is silent once the sound is off, and P and M still write in Note Pad', () => {
    const { disk, desktop, heard, app, game } = make();
    game('tetris');
    desktop.key('ArrowLeft');
    heard.length = 0;
    desktop.key(' ');
    expect(heard).toEqual(['land']);
    desktop.key('m');
    desktop.key(' ');
    expect(disk.muted).toBe(true);
    expect(heard).toHaveLength(1);
    app('Note Pad');
    desktop.key('m');
    desktop.key('p');
    expect(disk).toMatchObject({ note: 'mp', muted: true });
  });

  it('slides a Tetris piece while a key is held, at its own pace and not the keyboard\'s', () => {
    const { desktop, game } = make();
    game('tetris');
    desktop.key('ArrowUp');
    const moves = (seconds: number) => {
      let changes = 0;
      for (let t = 0; t < seconds; t += 0.01) if (desktop.step(0.01) === 'changed') changes++;
      return changes;
    };
    desktop.key('ArrowLeft');
    for (let i = 0; i < 9; i++) desktop.key('ArrowLeft', true);
    expect(moves(0.12)).toBe(0);
    expect(moves(0.25)).toBeGreaterThanOrEqual(2);
    desktop.keyUp('ArrowLeft');
    desktop.key('ArrowRight');
    desktop.keyUp('ArrowRight');
    expect(moves(0.3)).toBe(0);
  });

  it('says so when something opens, closes, waits or is locked', () => {
    const { desktop, click, icon, app, game, heard } = make();
    const now = () => heard.splice(0);
    icon(0);
    expect(now()).toEqual(['games']);
    desktop.key('ArrowRight');
    desktop.key('Backspace');
    expect(now()).toEqual(['tick', 'shut']);
    app('Paint');
    expect(now()).toEqual(['tick', 'open']);
    click(22 + 8, 32 + 7);
    expect(now()).toEqual(['shut']);
    game('snake');
    now();
    desktop.key('ArrowUp');
    desktop.key('p');
    desktop.key(' ');
    expect(now()).toEqual(['goSnake', 'wait', 'count']);
    // Told to wait by the page, as nobody is looking, it says nothing
    desktop.pause(true);
    expect(now()).toEqual([]);
    desktop.key('l');
    desktop.key('ArrowRight');
    desktop.key('Enter');
    expect(now()).toEqual(['open', 'click', 'nope']);
    desktop.mute();
    desktop.key('l');
    expect(now()).toEqual([]);
    desktop.mute();
    desktop.setPower(false);
    desktop.setPower(true);
    expect(now()).toEqual(['hello', 'goodbye', 'chime']);
  });

  it('writes with a typewriter, and paints with a note for each colour', () => {
    const { desktop, click, app, heard } = make();
    app('Note Pad');
    heard.length = 0;
    desktop.key('a');
    desktop.key('Enter');
    desktop.key('Backspace');
    desktop.key('Home');
    expect(heard).toEqual(['tap', 'bell', 'rub']);
    app('Paint');
    heard.length = 0;
    // The first colour, a dab of it, and the fill
    click(22 + 3 + 30, 32 + 15 + 2 + 126 + 8);
    click(120, 110);
    click(22 + 3 + 10, 32 + 15 + 75);
    click(120, 130);
    expect(heard).toEqual(['ink-black', 'ink-black', 'click', 'pour']);
  });

  it('has sounds that are short, and none that is loud', () => {
    for (const [name, notes] of Object.entries(SOUNDS)) for (const note of notes) {
      expect(note.at + note.long, name).toBeLessThan(2.2);
      expect(note.loud, name).toBeLessThan(1);
      if (note.wave !== 'noise') expect(note.from, name).toBeGreaterThan(20);
    }
  });

  it('goes on following the mouse beside the window of a game played by it, only while it is going on', () => {
    const { desktop, game } = make(), drawn = () => {
      const bars: number[] = [], { pen } = reader();
      const at = (left: number): Pen => ({ ...pen, box: (x, y) => { if (y > 100) bars.push(left + x); }, rect: (x, y, w) => { if (w > 20 && w < 60 && y > 100) bars.push(left + x); }, within: (x, _y, _w, _h, draw) => draw(at(left + x)) });
      desktop.draw(at(0));
      return bars.join();
    };
    game('bricks');
    expect(desktop.about().followed).toBe(false);
    desktop.key(' ');
    expect(desktop.about().followed).toBe(true);
    // Under the window, and off the screen altogether
    desktop.pointer('move', 120, SCREEN.h - 2);
    const left = drawn();
    expect(desktop.pointer('move', 190, SCREEN.h - 2)).toBe(true);
    const right = drawn();
    expect(right).not.toBe(left);
    desktop.pointer('move', 120, SCREEN.h + 300);
    expect(drawn()).toBe(left);
    desktop.pause(true);
    expect(desktop.about().followed).toBe(false);
  });
});

describe('what is written about it', () => {
  const read = (path: string) => readFileSync(new URL(`../../../../../${path}`, import.meta.url), 'utf8');
  const finder = findNode('project-computer');
  const places = {
    'README.md, the Computer row': read('README.md').split('\n').find(l => l.startsWith('| Computer |')),
    "Finder's note (finderFiles.ts)": finder?.kind === 'app' ? finder.about : undefined,
    'computer-games.md, its description': read('.claude/skills/system-map/computer-games.md').split('\n').find(l => l.startsWith('description:'))
  };
  // Both are there in other words: "a notepad, a paint app, a dictionary"
  const games = TITLES.filter(t => !['Note Pad', 'Paint', 'Dictionary'].includes(t));
  it.each(Object.entries(places))('%s names every game', (_place, text) => {
    expect(games.filter(game => !text?.includes(game))).toEqual([]);
  });

  it('plays music only for the window in front, and not while it is paused, counting in or muted', () => {
    const { desktop, game } = make();
    expect(desktop.music()).toBeUndefined();
    game('tunnel');
    expect(desktop.music()).toBeDefined();
    desktop.key(' ');
    expect(desktop.music()).toBeDefined();
    desktop.key('p');
    expect(desktop.music()).toBeUndefined();
    desktop.key('p');
    expect(desktop.music()).toBeUndefined();
    for (let i = 0; i < 60 * 3 + 5; i++) desktop.step(1 / 60);
    expect(desktop.music()).toBeDefined();
    desktop.mute();
    expect(desktop.music()).toBeUndefined();
    expect(unpackDisk(packDisk({ ...createDisk(), tuneless: true })).tuneless).toBe(true);
  });

  it('passes on what a game makes up as it goes, unless it is muted', () => {
    const disk = createDisk(), sung: number[] = [], desktop = createDesktop(disk, () => {}, false, notes => { sung.push(notes.length); });
    for (const [x, y] of [[SCREEN.w - 26, 32], [36 + (GAMES.indexOf('tunnel') % 5) * 62, 60 + Math.floor(GAMES.indexOf('tunnel') / 5) * 59]]) {
      desktop.pointer('down', x, y);
      desktop.pointer('up', x, y);
    }
    desktop.key(' ');
    const hop = () => { for (let i = 0; i < 50; i++) desktop.step(1 / 60); };
    hop();
    const before = sung.length;
    expect(before).toBeGreaterThan(0);
    disk.muted = true;
    hop();
    expect(sung).toHaveLength(before);
  });
});
