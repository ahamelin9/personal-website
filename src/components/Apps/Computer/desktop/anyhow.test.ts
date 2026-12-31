// Every game, played by something that presses anything anyhow: fingers that never lift, a
// pause at any moment, the level select over it. Whatever is done to it, a game must go
// on, wait when it is paused, and draw only what there is (Alex, 2026-12-30: Tetris stopped
// after another app had been open).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createDesktop, SCREEN } from './desktop';
import type { Pen } from './pen';
import { createDisk, GAMES, GONE, type GameId } from './program';

/** With a mouse and with a finger, in turn. `RUNS=40 npx vitest run anyhow` looks harder */
const RUNS = Number(process.env.RUNS ?? 2), PRESSES = 150;
/** A mixed-up number from 0 to 1, the same ones each time */
const seeded = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const KEYS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' ', 'Enter', 'z', 'c', 'f', 'u', 'h', 'n', '1', '2', 'w', 's', 'Backspace', 'p', 'l', 'b'];

/** What it draws, as text; anything that isn't a number would be a mark nowhere */
const drawn = (desktop: ReturnType<typeof createDesktop>) => {
  const marks: string[] = [];
  const mark = (kind: string) => (...all: unknown[]) => {
    for (const one of all) if (typeof one === 'number' && !Number.isFinite(one)) throw new Error(`${kind} at ${all.filter(a => typeof a !== 'object').join(' ')}`);
    marks.push(`${kind} ${all.map(a => (a instanceof Uint8Array ? a.reduce((sum, n, i) => (sum * 31 + n * (i + 1)) | 0, 7) : typeof a === 'object' ? '' : a)).join(' ')}`);
  };
  const pen: Pen = {
    rect: mark('rect'), frame: mark('frame'), box: mark('box'), text: mark('text'), middle: mark('middle'), button: mark('button'), sprite: mark('sprite'), picture: mark('picture'),
    within: (x, y, w, h, draw) => { mark('within')(x, y, w, h); draw(pen); }
  };
  desktop.draw(pen, new Date(2026, 0, 1));
  return marks.join('\n');
};

const open = (id: GameId, finger: boolean, disk = createDisk()) => {
  const desktop = createDesktop(disk, () => {}, finger), at = GAMES.indexOf(id);
  const click = (x: number, y: number) => {
    desktop.pointer('down', x, y);
    desktop.pointer('up', x, y);
  };
  click(SCREEN.w - 26, 32);
  click(36 + (at % 5) * 62, 60 + Math.floor(at / 5) * 59);
  return desktop;
};

describe('any game, pressed anyhow', () => {
  let now = 0, chance = seeded(1);
  beforeEach(() => {
    now = 0;
    vi.spyOn(Math, 'random').mockImplementation(() => chance());
    // The clock runs on as it is looked at, so thinking takes few looks
    vi.spyOn(performance, 'now').mockImplementation(() => (now += 0.5));
  });
  afterEach(() => { vi.restoreAllMocks(); });

  it.each(GAMES)('%s goes on, and waits while it is paused', id => {
    for (let run = 1; run <= RUNS; run++) {
      const finger = run % 2 === 0, random = seeded(run * 7919), any = (n: number) => Math.floor(random() * n);
      chance = seeded(run);
      const desktop = open(id, finger), title = desktop.showing(), down = new Set<string>(), log: string[] = [];
      const say = (text: string) => { log.push(text); };
      const about = () => `${id}, run ${run}: ${log.slice(-12).join(', ')}`;
      try {
        for (let i = 0; i < PRESSES; i++) {
          const box = desktop.frontBox()!, x = box.x + 3 + any(box.w - 6), y = box.y + 18 + any(box.h - 22), what = any(12);
          if (what < 3) { say(`down ${x} ${y}`); desktop.pointer('down', x, y, any(12) === 0); }
          else if (what < 5) { say(`move ${x} ${y}`); desktop.pointer('move', x, y); }
          else if (what < 7) { say(`up ${x} ${y}`); desktop.pointer('up', x, y); }
          else if (what === 7) { say('gone'); desktop.pointer('up', GONE, GONE); }
          else if (what < 11) {
            const key = KEYS[any(KEYS.length)];
            say(key);
            desktop.key(key);
            if (any(3)) desktop.keyUp(key); else down.add(key);
          } else { say('left'); desktop.pause(true); desktop.keysUp(); down.clear(); }
          for (let s = any(40); s > 0; s--) desktop.step(0.016 + random() * 0.034);
          drawn(desktop);
          if (desktop.showing() !== title) throw new Error(`it is ${desktop.showing()}`);
          if (desktop.about().paused) {
            const before = drawn(desktop);
            for (let s = 0; s < 5; s++) desktop.step(0.05);
            if (!desktop.about().picking && drawn(desktop) !== before) throw new Error('it moved while it was paused');
            if (any(2) && !desktop.about().picking) { say('on'); desktop.pause(); }
          }
        }
        // Left alone, one that is going on moves by itself
        if (desktop.about().picking) desktop.levels();
        desktop.pause(true);
        desktop.keysUp();
        if (desktop.about().paused) {
          desktop.pause();
          say('at the end');
          for (let s = 0; s < 70; s++) desktop.step(0.05);
          const before = drawn(desktop);
          let moved = false;
          for (let s = 0; s < 400 && !moved; s++) { desktop.step(0.05); moved = s % 10 === 9 && drawn(desktop) !== before; }
          if (!moved) throw new Error('it stopped');
        }
      } catch (e) {
        throw new Error(`${about()}: ${(e as Error).message}`, { cause: e });
      }
    }
  }, 20000 * RUNS);

  // Paused with a finger down, or a second one landing: the bat, the ship and the skier each went off to the left
  it.each(['bricks', 'invaders', 'skiing', 'pong', 'snake', 'pacman', 'tetris', 'frogger', 'tunnel'] as const)('%s goes nowhere for a press that is given up', id => {
    for (const finger of [true, false]) {
      const after = (givenUp: boolean) => {
        chance = seeded(3);
        const desktop = open(id, finger), box = desktop.frontBox()!, middle = box.x + box.w / 2;
        // Pong first asks how many players
        if (id === 'pong') desktop.key('2');
        desktop.key('ArrowUp');
        desktop.keyUp('ArrowUp');
        for (let s = 0; s < 60; s++) desktop.step(1 / 60);
        desktop.pointer('down', middle, box.y + 60);
        desktop.pointer('up', middle, box.y + 60);
        desktop.pointer('down', middle, box.y + 60);
        if (givenUp) desktop.pointer('up', GONE, GONE);
        else desktop.pointer('up', middle, box.y + 60);
        const at = drawn(desktop);
        for (let s = 0; s < 12; s++) desktop.step(1 / 60);
        return id === 'skiing' || id === 'tunnel' ? drawn(desktop) : at;
      };
      // Two that swipe take a finger let go of as a tap, and a given up one as nothing
      if (finger && ['snake', 'pacman', 'frogger'].includes(id)) continue;
      expect(after(true), finger ? 'finger' : 'mouse').toBe(after(false));
    }
  });
});

describe('a shop that is no level select', () => {
  it('opens over the game, sells, and sends whoever was bought off', () => {
    const disk = createDisk();
    disk.tunnel.earned = 40;
    const desktop = open('tunnel', false, disk);
    expect(drawn(desktop)).toContain('Shop');
    // Nothing calls it Levels
    expect(drawn(desktop)).not.toContain('Levels');
    desktop.key('b');
    expect(drawn(desktop)).toContain('Characters');
    desktop.key('ArrowRight');
    desktop.key('Enter');
    expect(disk.tunnel).toMatchObject({ bought: ['penguin'], who: 'penguin' });
    desktop.key('Enter');
    expect(drawn(desktop)).not.toContain('Characters');
    const at = drawn(desktop);
    for (let i = 0; i < 30; i++) desktop.step(1 / 60);
    expect(drawn(desktop)).not.toBe(at);
  });
});
