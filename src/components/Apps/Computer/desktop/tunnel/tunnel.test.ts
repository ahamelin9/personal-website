import { describe, expect, it } from 'vitest';
import { seeded } from '../crossings';
import type { Host } from '../program';
import { createDisk } from '../program';
import { keepBest, packDisk, unpackDisk } from '../save';
import { feetOf, FOE, heightOf, landingOf, newTunnel, stepTunnel, themeOf, tileAt, type Heard, type TunnelGame } from './play';
import { across, angleAt, around, farAt, roundTo, THEMES } from './themes';
import { createTrack, CRACKED, FEET, HOLE, LONG, paceAt, SPRING, TILE } from './track';
import { createTunnel } from './tunnel';

const STEP = 1 / 60;
const playing = (seed = 1, themes = THEMES): TunnelGame => Object.assign(newTunnel(seeded(seed), themes), { state: 'playing' as const });
/** Nothing but tiles from here on, as far as it goes */
const flat = (game: TunnelGame, rows = 200) => {
  for (let n = 0; n < rows; n++) {
    const row = game.track.rowAt(n);
    row.cells.fill(TILE);
    Object.assign(row, { posts: [], coins: [], foe: undefined });
  }
};
const run = (game: TunnelGame, seconds: number, way = 0) => {
  const heard: Heard[] = [];
  for (let t = 0; t < seconds; t += STEP) heard.push(...stepTunnel(game, STEP, way));
  return heard;
};

describe('the way through', () => {
  it.each([1, 2, 3, 4, 5, 6])('always has a lane that holds, never further to the next than anyone can go (%i)', seed => {
    const track = createTrack(seeded(seed));
    for (let n = 0; n < 4000; n++) {
      const { cells, posts, path } = track.rowAt(n), { theme, to } = track.tunnelAt(n), next = track.rowAt(n + 1);
      expect(cells).toHaveLength(around(theme));
      expect([TILE, SPRING]).toContain(cells[path]);
      expect(posts).not.toContain(path);
      if (n + 1 === to) continue;
      expect(Math.abs(across(theme, path, next.path))).toBeLessThanOrEqual(1);
      // Where it moves over, both are there
      expect(next.cells[path]).not.toBe(HOLE);
    }
  });
  it('begins on solid ground, and so does each tunnel', () => {
    const track = createTrack(seeded(4));
    for (const n of [...Array(14).keys(), ...[-3, -2, -1, 0, 1, 2, 3, 4].map(d => LONG + d)]) expect([...track.rowAt(n).cells].every(c => c === TILE)).toBe(true);
  });
  it('has another theme every 5,000 feet, in any order, and none again until all have been seen', () => {
    expect(LONG * FEET).toBe(5000);
    const orders = new Set<string>();
    for (let seed = 1; seed < 20; seed++) {
      const track = createTrack(seeded(seed)), seen = Array.from({ length: THEMES.length * 4 }, (_, i) => track.tunnelAt(i * LONG).theme.id);
      for (let i = 0; i < seen.length; i += THEMES.length) expect(new Set(seen.slice(i, i + THEMES.length)).size).toBe(THEMES.length);
      seen.slice(1).forEach((id, i) => expect(id).not.toBe(seen[i]));
      orders.add(seen.slice(0, THEMES.length).join());
    }
    expect(orders.size).toBeGreaterThan(3);
  });
  it('gets quicker, and has coins, springs, posts and somebody who shoots', () => {
    expect(paceAt(2000)).toBeGreaterThan(paceAt(0) * 1.6);
    const track = createTrack(seeded(9)), rows = Array.from({ length: 1000 }, (_, n) => track.rowAt(n));
    for (const has of [rows.some(r => r.cells.includes(SPRING)), rows.some(r => r.cells.includes(CRACKED)), rows.some(r => r.posts.length), rows.some(r => r.foe)]) expect(has).toBe(true);
    expect(rows.reduce((sum, r) => sum + r.coins.length, 0)).toBeGreaterThan(150);
    // Nobody shoots at anyone in their first few seconds
    expect(rows.slice(0, 100).some(r => r.foe)).toBe(false);
  });
});

describe('a tunnel', () => {
  it.each(THEMES.map(t => [t.name, t] as const))('%s: tiles and angles are the same place', (_, theme) => {
    for (let u = 0.05; u < around(theme); u += 0.3) expect(across(theme, roundTo(theme, angleAt(theme, u)), u)).toBeCloseTo(0, 5);
    expect(angleAt(theme, theme.per / 2)).toBeCloseTo(0);
    expect(farAt(theme, 0)).toBeCloseTo(theme.wide);
    expect(around(theme)).toBeLessThanOrEqual(24);
    for (const { w, h, dots } of [theme.foe]) expect(dots).toHaveLength(w * h);
  });
});

describe('hopping', () => {
  it('goes on by itself, and comes down where it said it would', () => {
    const game = playing();
    flat(game);
    const to = landingOf(game), heard: Heard[] = [];
    while (!heard.includes('hop')) heard.push(...stepTunnel(game, STEP, 0));
    expect(Math.abs(game.at - to)).toBeLessThan(0.15);
    expect(run(game, 5).filter(h => h === 'hop').length).toBeGreaterThan(6);
    expect(feetOf(game)).toBeGreaterThan(400);
    expect(game.state).toBe('playing');
  });
  it('goes all the way round, whichever way, and never stops at a corner', () => {
    for (const way of [-1, 1]) for (const theme of THEMES) {
      const game = playing(1, [theme]);
      flat(game);
      let gone = 0, last = game.u;
      for (let i = 0; i < 60 * 4; i++) {
        stepTunnel(game, STEP, way);
        gone += across(theme, last, game.u);
        last = game.u;
      }
      expect(gone * way).toBeGreaterThan(around(theme));
    }
  });
  it('goes as far as a finger does, and stops with it', () => {
    const game = playing(1, [THEMES[0]]);
    flat(game);
    const from = game.u;
    game.drag = 3;
    run(game, 1);
    expect(across(THEMES[0], from, game.u)).toBeCloseTo(3, 1);
    expect(game.v).toBe(0);
  });
  it('ends where there is nothing to land on, and holds just beside a tile', () => {
    const game = playing(1, [THEMES[0]]);
    flat(game);
    for (let n = 0; n < 30; n++) game.track.rowAt(n).cells.fill(HOLE);
    expect(run(game, 2)).toContain('lost');
    expect(game).toMatchObject({ state: 'over', lost: { how: 'fell' } });
    expect(heightOf(game)).toBeLessThan(0);
    game.track.rowAt(40).cells.fill(HOLE)[5] = TILE;
    expect(tileAt(game.track, 40.5, 5.5)).toEqual({ n: 40, u: 5 });
    expect(tileAt(game.track, 40.5, 6.2)).toEqual({ n: 40, u: 5 });
    expect(tileAt(game.track, 40.5, 6.5)).toBeUndefined();
  });
  it('flies off a spring, and barely off a tile that breaks, which is gone after', () => {
    const highest = (kind: number) => {
      const game = playing(1, [THEMES[0]]);
      flat(game);
      for (let n = 0; n < 12; n++) game.track.rowAt(n).cells.fill(kind);
      while (game.hop.t < game.hop.long - STEP) stepTunnel(game, STEP, 0);
      let most = 0;
      for (let i = 0; i < 20; i++) { stepTunnel(game, STEP, 0); most = Math.max(most, heightOf(game)); }
      return { most, holes: Array.from({ length: 12 }, (_, n) => [...game.track.rowAt(n).cells].filter(c => c === HOLE).length).reduce((a, b) => a + b) };
    };
    const [tile, spring, cracked] = [TILE, SPRING, CRACKED].map(highest);
    expect(spring.most).toBeGreaterThan(tile.most * 1.5);
    expect(cracked.most).toBeLessThan(tile.most * 0.6);
    expect([tile.holes, cracked.holes]).toEqual([0, 1]);
  });
  it('is only dazed by a first post, and over at a second straight after', () => {
    const game = playing(1, [THEMES[0]]);
    flat(game);
    Object.assign(game.track.rowAt(8), { posts: [Math.floor(game.u)] });
    expect(run(game, 1.4)).toContain('hit');
    expect(game.state).toBe('playing');
    game.safe = 0;
    Object.assign(game.track.rowAt(Math.floor(game.at) + 3), { posts: [Math.floor(game.u)] });
    expect(run(game, 1)).toContain('lost');
    expect(game.lost?.how).toBe('bumped');
  });
  it('is shot at only down a lane that was shown for most of a second, and not by standing aside', () => {
    for (const aside of [false, true]) {
      const game = playing(1, [THEMES[0]]);
      flat(game);
      Object.assign(game.track.rowAt(6), { foe: true });
      let aims = 0;
      const heard: Heard[] = [];
      for (let i = 0; i < 60 * 9; i++) {
        heard.push(...stepTunnel(game, STEP, aside && game.foe?.does === 'aims' && game.foe.since < 0.35 ? 1 : 0));
        if (game.foe?.does === 'aims' && !heard.includes('fire')) aims += STEP;
      }
      expect(aims).toBeGreaterThan(0.75);
      expect(heard.filter(h => h === 'fire').length).toBeGreaterThanOrEqual(2);
      expect(heard.includes('hit')).toBe(!aside);
      expect(game.foe).toBeUndefined();
    }
    expect(FOE.half).toBeLessThan(1);
  });
  it('comes into the next tunnel at the same side', () => {
    const game = playing(3);
    flat(game, 300);
    game.at = LONG - 2;
    game.u = around(themeOf(game)) * 0.75;
    const before = angleAt(themeOf(game), game.u), was = themeOf(game);
    expect(run(game, 1)).toContain('theme');
    expect(themeOf(game)).not.toBe(was);
    const turned = angleAt(themeOf(game), game.u) - before;
    expect(Math.abs(Math.atan2(Math.sin(turned), Math.cos(turned)))).toBeLessThan(0.01);
  });
});

describe('the game', () => {
  const open = (finger: boolean) => {
    const disk = createDisk(), heard: string[] = [], held = new Set<string>();
    const host: Host = { disk, held, finger, play: s => { heard.push(s); }, pick: () => {} };
    return { disk, heard, held, game: createTunnel(host) };
  };
  it('rests until it is begun, keeps the furthest, and waits a moment before another', () => {
    const { disk, heard, game } = open(true);
    expect(game.step!(STEP)).toBe('rest');
    game.pointer!('down', 100, 100, false);
    game.pointer!('up', 100, 100, false);
    expect(game.playing!()).toBe(true);
    for (let i = 0; i < 60 * 120 && game.playing!(); i++) game.step!(STEP);
    expect(game.playing!()).toBe(false);
    expect(disk.tunnel.far).toBeGreaterThan(100);
    expect(heard).toContain('over');
    // The finger that was steering is still at it
    game.pointer!('down', 100, 100, false);
    expect(game.playing!()).toBe(false);
    for (let i = 0; i < 90; i++) game.step!(STEP);
    expect(game.step!(STEP)).toBe('rest');
    game.pointer!('down', 100, 100, false);
    expect(game.playing!()).toBe(true);
  });
  it('keeps the furthest and the coins, whichever tab they are from', () => {
    const disk = createDisk();
    disk.tunnel = { far: 5200, earned: 31 };
    const back = unpackDisk(packDisk(disk));
    expect(back.tunnel).toEqual({ far: 5200, earned: 31 });
    const other = createDisk();
    other.tunnel = { far: 900, earned: 60 };
    keepBest(back, other);
    expect(back.tunnel).toEqual({ far: 5200, earned: 60 });
    expect(unpackDisk('{"tunnel":{"far":"x","earned":-4}}').tunnel).toEqual({ far: 0, earned: 0 });
  });
});
