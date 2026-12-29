import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { findNode } from '../../Finder/finderFiles';
import { createBricks } from './bricks';
import { createDesktop, SCREEN, TITLES } from './desktop';
import type { Pen } from './pen';
import { createDisk } from './program';
import { SOUNDS, type SoundName } from './sounds';

const make = () => {
  const heard: SoundName[] = [];
  const disk = createDisk(), desktop = createDesktop(disk, name => heard.push(name));
  const click = (x: number, y: number, second = false) => {
    desktop.pointer('down', x, y, second);
    desktop.pointer('up', x, y, second);
  };
  const icon = (n: number) => click(SCREEN.w - 26 - Math.floor(n / 5) * 50, 14 + 6 + (n % 5) * 43 + 12);
  const type = (text: string) => [...text].forEach(letter => desktop.key(letter));
  return { disk, desktop, click, icon, type, heard };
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
  it('opens each program from its icon, once', () => {
    const { desktop, icon } = make();
    for (const [i, title] of ['Note Pad', 'Paint', 'Snake', 'Bricks', 'Mines', 'Pac-Man', 'Tetris', 'Solitaire'].entries()) {
      const d = make();
      d.icon(i);
      expect(d.desktop.showing()).toBe(title);
    }
    icon(0);
    icon(0);
    desktop.pointer('down', 18 + 8, 24 + 7);
    desktop.pointer('up', 18 + 8, 24 + 7);
    expect(desktop.showing()).toBe('Desktop');
  });

  it('keeps what was written after its window closes and the power goes off', () => {
    const { disk, desktop, icon, type } = make();
    icon(0);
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
    icon(0);
    const { pen, said } = reader();
    desktop.draw(pen);
    expect(said).toContain('you');
  });

  it('works its menus by clicks and by dragging', () => {
    const { desktop, click } = make();
    click(12, 6);
    click(40, 14 + 2 + 5);
    expect(desktop.showing()).toBe('About');
    desktop.pointer('down', 12, 6);
    desktop.pointer('move', 40, 14 + 2 + 13 + 5 + 5);
    desktop.pointer('up', 40, 14 + 2 + 13 + 5 + 5);
    expect(desktop.showing()).toBe('Note Pad');
    click(40, 6);
    click(200, 200);
    expect(desktop.showing()).toBe('Note Pad');
  });

  it('drags a window by its title, never out of reach', () => {
    const { desktop, icon, click } = make();
    icon(0);
    desktop.pointer('down', 100, 30);
    desktop.pointer('move', 130, 60);
    desktop.pointer('up', 130, 60);
    click(18 + 30 + 8, 24 + 30 + 7);
    expect(desktop.showing()).toBe('Desktop');
    icon(0);
    desktop.pointer('down', 100, 30);
    desktop.pointer('move', 9000, 9000);
    desktop.pointer('up', 9000, 9000);
    click(SCREEN.w - 30 + 8, SCREEN.h - 13 + 7);
    expect(desktop.showing()).toBe('Desktop');
  });

  it('says when a move changes nothing, so it need not be drawn', () => {
    const { desktop, click, icon } = make();
    expect(desktop.pointer('move', 100, 100)).toBe(false);
    click(12, 6);
    expect(desktop.pointer('move', 100, 100)).toBe(true);
    click(100, 200);
    icon(3);
    expect(desktop.pointer('move', SCREEN.w - 5, SCREEN.h - 5)).toBe(false);
    expect(desktop.pointer('move', 100, 100)).toBe(true);
  });

  it('only moves on while something is playing', () => {
    const { desktop, icon } = make();
    expect(desktop.step(0.05)).toBe('rest');
    icon(2);
    expect(desktop.step(0.05)).toBe('rest');
    desktop.key('ArrowUp');
    expect(desktop.step(0.05)).toBe('busy');
    expect(desktop.step(0.2)).toBe('changed');
  });

  it('pauses a game with P, its button, or another window coming in front', () => {
    const { desktop, icon, click } = make();
    icon(6);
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
    expect(desktop.step(0.01)).toBe('busy');
    // Its button is second from the right of the title
    const { pen } = reader(), signs: number[][] = [];
    desktop.draw({ ...pen, sprite: (rows, x, y) => { if (rows.length === 6) signs.push([x, y]); } });
    expect(signs).toHaveLength(4);
    const [x, y] = signs[2];
    click(x + 2, y + 2);
    expect(desktop.about().paused).toBe(true);
    // A click inside goes on, and does nothing else
    click(80, 100);
    expect(desktop.about().paused).toBe(false);
    icon(0);
    expect(desktop.about()).toMatchObject({ typing: true, canPause: false });
    desktop.key('p');
    icon(6);
    expect(desktop.about().paused).toBe(true);
  });

  it('opens the level select over a game, which waits under it', () => {
    const { disk, desktop, click, icon } = make(), said = () => {
      const { pen, said } = reader();
      desktop.draw(pen);
      return said;
    };
    disk.levels.bricks = { reached: 2 };
    icon(3);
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
    icon(3);
    expect(said()).toContain('Level 1');
    expect(said()).not.toContain('Level 2');
    expect(disk.levels.bricks).toEqual({ reached: 2 });
    icon(0);
    expect(desktop.about().canPick).toBe(false);
  });

  it('is silent once the sound is off, and P and M still write in Note Pad', () => {
    const { disk, desktop, icon, heard } = make();
    icon(6);
    desktop.key('ArrowLeft');
    desktop.key(' ');
    expect(heard).toEqual(['land']);
    desktop.key('m');
    desktop.key(' ');
    expect(disk.muted).toBe(true);
    expect(heard).toHaveLength(1);
    icon(0);
    desktop.key('m');
    desktop.key('p');
    expect(disk).toMatchObject({ note: 'mp', muted: true });
  });

  it('slides a Tetris piece while a key is held, at its own pace and not the keyboard\'s', () => {
    const { desktop, icon } = make();
    icon(6);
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

  it('has sounds that are short, and none that is loud', () => {
    for (const [name, notes] of Object.entries(SOUNDS)) for (const note of notes) {
      expect(note.at + note.long, name).toBeLessThan(2.2);
      expect(note.loud, name).toBeLessThan(1);
      if (note.wave !== 'noise') expect(note.from, name).toBeGreaterThan(20);
    }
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
  // Both are there in other words: "a notepad, a paint app"
  const games = TITLES.filter(t => t !== 'Note Pad' && t !== 'Paint');
  it.each(Object.entries(places))('%s names every game', (_place, text) => {
    expect(games.filter(game => !text?.includes(game))).toEqual([]);
  });
});
