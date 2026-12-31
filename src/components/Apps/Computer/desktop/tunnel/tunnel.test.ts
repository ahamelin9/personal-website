import { describe, expect, it } from 'vitest';
import { seeded } from '../crossings';
import type { Pen } from '../pen';
import type { Host } from '../program';
import { createDisk } from '../program';
import { keepBest, packDisk, unpackDisk } from '../save';
import { DAILIES } from '../daily';
import { dayOf } from '../words/rules';
import { buy, canAfford, coinsOf, figureOf, OUTFITS, PEOPLE, personOf, WARES, type Gift } from './people';
import { comesRoundTo, DAY, DAZED, feetOf, halfOf, heightOf, landingOf, newTunnel, stepTunnel, themeOf, tileAt, tunnelOf, type Heard, type TunnelGame } from './play';
import { createShop } from './shop';
import { CLEAR } from './art';
import { across, angleAt, around, farAt, roundTo, THEMES } from './themes';
import { createTrack, CRACKED, FEET, HOLE, LONG, paceAt, SPRING, STAYS, TILE } from './track';
import { createTunnel } from './tunnel';

const STEP = 1 / 60;
const playing = (seed = 1, themes = THEMES, gift?: Gift): TunnelGame => Object.assign(newTunnel(seeded(seed), themes, gift), { state: 'playing' as const });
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
    for (const { w, h, dots } of [theme.foe.art, ...(theme.foe.throws ?? [])]) expect(dots).toHaveLength(w * h);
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
  /** One visit, on nothing but tiles, by somebody who takes a third of a second to see a mark and then goes the shortest way out of it, or by nobody at all */
  const visit = (theme: (typeof THEMES)[number], dodges: boolean, seed = 1, at = 2) => {
    const game = playing(seed, [theme]), heard: Heard[] = [], { foe: who } = theme;
    // As late as this, and it is quicker
    flat(game, at + 60);
    game.at = at + 0.5;
    Object.assign(game.track.rowAt(at + 4), { foe: true });
    let came = 0, soonest = 9;
    for (let i = 0; i < 60 * 9 && (!came || game.foe); i++) {
      for (let n = 0; n < 12; n++) { const row = game.track.rowAt(Math.floor(game.at) + n); row.cells.fill(TILE); Object.assign(row, { posts: [], coins: [] }); }
      if (game.foe) came++;
      const marks = (game.foe?.shots ?? []).filter(s => s.time > 0.33), clear = (u: number) => marks.every(s => Math.abs(across(theme, s.lane, u)) > halfOf(who) + 0.35);
      const to = [0, 0.5, -0.5, 1, -1, 1.5, -1.5, 2, -2, 2.5, -2.5, 3, -3, 3.5, -3.5, 4, -4].find(by => clear(game.u + by)) ?? 0;
      heard.push(...stepTunnel(game, STEP, dodges ? Math.sign(to) : 0));
      for (const s of game.foe?.shots ?? []) if (s.time > 0 && !s.done) soonest = Math.min(soonest, s.aims + (who.flies ?? 0));
    }
    return { game, heard, stayed: came * STEP, soonest };
  };
  it.each(THEMES)('has somebody who shoots at whoever stays put, and never at whoever moves out of the red ($name)', theme => {
    const { heard, stayed, soonest, game } = visit(theme, false);
    expect(heard).toContain('hit');
    expect(soonest).toBeGreaterThan(0.8);
    expect(stayed).toBeLessThan(STAYS + 0.9);
    expect(game.lost?.how).not.toBe('fell');
    for (const seed of [1, 2, 3]) for (const at of [2, 120]) {
      const dodged = visit(theme, true, seed, at);
      expect(dodged.heard).not.toContain('hit');
      expect(dodged.heard.filter(h => h === (theme.foe.beam ? 'fire' : 'throw'))).toHaveLength(theme.foe.shots.length);
      expect(dodged.game.foe).toBeUndefined();
    }
  });
  it('has nobody who shoots as another does', () => {
    const ways = THEMES.map(({ foe: { shots, every, aims, half, beam, flies, curves, sways, hunts } }) => JSON.stringify([shots, every, aims, half, beam, flies, curves, sways, hunts]));
    expect(new Set(ways).size).toBe(THEMES.length);
    expect(new Set(THEMES.map(t => t.foe.shots.length)).size).toBeGreaterThan(3);
  });
  it('comes into the next tunnel at the same side', () => {
    // The clock tower turns by itself
    const game = playing(3, THEMES.filter(t => !t.twist?.turns));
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
    expect(heard).toContain('tunnel-over');
    // The finger that was steering is still at it
    game.pointer!('down', 100, 100, false);
    expect(game.playing!()).toBe(false);
    for (let i = 0; i < 130; i++) game.step!(STEP);
    expect(game.step!(STEP)).toBe('rest');
    game.pointer!('down', 100, 100, false);
    expect(game.playing!()).toBe(true);
  });
  it('keeps the furthest and the coins, whichever tab they are from', () => {
    const disk = createDisk();
    disk.tunnel = { far: 5200, earned: 131, bought: ['penguin', 'cape'], who: 'penguin', wears: 'cape' };
    const back = unpackDisk(packDisk(disk));
    expect(back.tunnel).toEqual(disk.tunnel);
    const other = createDisk();
    other.tunnel = { ...other.tunnel, far: 900, earned: 160, bought: ['party'] };
    keepBest(back, other);
    expect(back.tunnel).toMatchObject({ far: 5200, earned: 160, who: 'penguin' });
    expect([...back.tunnel.bought].sort()).toEqual(['cape', 'party', 'penguin']);
    expect(unpackDisk('{"tunnel":{"far":"x","earned":-4}}').tunnel).toEqual(createDisk().tunnel);
    // Nobody and nothing that isn't theirs
    expect(unpackDisk('{"tunnel":{"far":1,"earned":9,"bought":["nobody"],"who":"cat","wears":"crown"}}').tunnel).toMatchObject({ bought: [], who: 'astronaut', wears: '' });
  });
});

describe('what is different in a tunnel', () => {
  const only = (id: string) => THEMES.filter(t => t.id === id), giftOf = (id: string) => personOf(id).gift;
  it('has ten themes, with a shooter, a post and 24 tiles round at most in each', () => {
    expect(THEMES).toHaveLength(10);
    expect(new Set(THEMES.map(t => t.id)).size).toBe(10);
    for (const theme of THEMES) {
      expect(around(theme)).toBeLessThanOrEqual(24);
      expect(Number.isInteger(around(theme))).toBe(true);
    }
  });
  it('says what it is as you come in', () => {
    const game = playing(1, [...only('space'), ...only('sea')]);
    flat(game, 300);
    game.at = LONG - 1;
    run(game, 1);
    expect(game.note).toMatchObject({ text: themeOf(game).name, says: themeOf(game).twist?.says });
    expect(game.note?.text).toMatch(/Space Station|Under the Sea/);
  });
  it('comes down where the shadow is, with everyone and in every theme', () => {
    for (const theme of THEMES) for (const { gift } of PEOPLE) {
      const game = playing(2, [theme], gift);
      flat(game);
      run(game, 0.2);
      const lands = landingOf(game), round = comesRoundTo(game);
      for (let i = 0; i < 200; i++) if (stepTunnel(game, STEP, 0).includes('hop')) break;
      expect(Math.abs(game.at - lands)).toBeLessThan(0.35);
      expect(Math.abs(across(theme, game.u, round))).toBeLessThan(0.1);
    }
  });
  it('floats, hurries and turns by itself where it says it does', () => {
    const goes = (id: string) => { const game = playing(2, only(id)); flat(game); const u = game.u, at = game.at; run(game, 0.5); return { long: game.hop.long, on: game.at - at, round: across(themeOf(game), u, game.u) }; };
    expect(goes('sea').long).toBeGreaterThan(goes('space').long * 1.2);
    expect(goes('neon').on).toBeGreaterThan(goes('space').on * 1.1);
    expect(Math.abs(goes('clock').round)).toBeGreaterThan(0.4);
    expect(goes('space').round).toBe(0);
  });
  it('has more springs in the jungle and more cracks in the volcano', () => {
    const count = (id: string, kind: number) => { const track = createTrack(seeded(4), only(id)); let n = 0, all = 0; for (let i = 0; i < 1500; i++) for (const c of track.rowAt(i).cells) { all++; if (c === kind) n++; } return n / all; };
    expect(count('jungle', SPRING)).toBeGreaterThan(count('space', SPRING) * 2);
    expect(count('volcano', CRACKED)).toBeGreaterThan(count('space', CRACKED) * 1.5);
  });
  it('has no slide for the penguin, whole tiles for the frog, and higher hops for the bunny', () => {
    const slide = (gift?: Gift) => { const game = playing(2, only('ice'), gift); flat(game); run(game, 0.4, 1); const u = game.u; run(game, 0.4); return Math.abs(across(themeOf(game), u, game.u)); };
    expect(slide(giftOf('penguin'))).toBeLessThan(slide() / 2);
    const cracks = (gift?: Gift) => { const game = playing(2, only('space'), gift); flat(game); for (let n = 0; n < 30; n++) game.track.rowAt(n).cells.fill(CRACKED); return run(game, 1.5); };
    expect(cracks()).toContain('crack');
    expect(cracks(giftOf('frog'))).not.toContain('crack');
    expect(playing(2, only('space'), giftOf('bunny')).hop.high).toBeGreaterThan(playing(2, only('space')).hop.high);
  });
  it('brings coins to the robot, and holds the cat at an edge', () => {
    const found = (gift?: Gift) => { const game = playing(2, only('space'), gift); flat(game); const n = around(themeOf(game)), lane = (Math.floor(game.u) + 1) % n; for (let i = 5; i < 30; i++) game.track.rowAt(i).coins = [lane]; run(game, 3); return game.coins; };
    expect(found()).toBe(0);
    expect(found(giftOf('robot'))).toBeGreaterThan(8);
    const track = createTrack(seeded(1), only('space'));
    track.rowAt(5).cells.fill(HOLE);
    track.rowAt(4).cells.fill(HOLE);
    track.rowAt(6).cells.fill(HOLE);
    track.rowAt(5).cells[3] = TILE;
    expect(tileAt(track, 5.5, 4.4)).toBeUndefined();
    expect(tileAt(track, 5.5, 4.4, giftOf('cat').holds)).toBeDefined();
  });
  it('dazes the turtle for less, and lets the phoenix back up once', () => {
    expect(giftOf('turtle').dazed).toBeLessThan(DAZED);
    const falls = (gift?: Gift) => { const game = playing(2, only('space'), gift); for (let n = 0; n < 200; n++) { const row = game.track.rowAt(n); row.cells.fill(HOLE); Object.assign(row, { posts: [], coins: [], foe: undefined }); } return run(game, 8); };
    expect(falls().filter(h => h === 'again' || h === 'lost')).toEqual(['lost']);
    expect(falls(giftOf('phoenix')).filter(h => h === 'again' || h === 'lost')).toEqual(['again', 'lost']);
  });
});

describe('the shop', () => {
  const shop = (earned: number) => {
    const { tunnel: kept } = createDisk(), calls: string[] = [];
    kept.earned = earned;
    return { kept, calls, picker: createShop({ wide: 238, high: 198, kept, bought: () => calls.push('bought'), worn: () => calls.push('worn'), off: () => calls.push('off') }) };
  };
  it('fits anything on anybody, whole', () => {
    expect(PEOPLE).toHaveLength(8);
    expect(OUTFITS).toHaveLength(10);
    expect(new Set(WARES.map(w => w.id)).size).toBe(WARES.length);
    for (const { id } of PEOPLE) for (const wears of [undefined, ...OUTFITS.map(o => o.id)]) for (const pose of ['up', 'down', 'low'] as const) {
      const { w, dots } = figureOf(id, wears, pose);
      expect(dots.some(d => d !== CLEAR)).toBe(true);
      // Nothing is cut off by the top of its picture
      expect([...dots.slice(0, w)].every(d => d === CLEAR)).toBe(true);
    }
  });
  it('marks first and buys second, and only what there are coins for', () => {
    const { kept, calls, picker } = shop(50), press = (x: number, y: number) => picker.choose(picker.targetAt(x, y)!);
    expect(canAfford(kept)).toBe(true);
    press(90, 80);
    expect(kept.bought).toEqual([]);
    expect(press(200, 185)).toBe(false);
    expect(kept).toMatchObject({ bought: ['penguin'], who: 'penguin' });
    expect(coinsOf(kept)).toBe(20);
    expect(buy(kept, personOf('penguin'))).toBe(false);
    press(150, 80);
    press(200, 185);
    expect(picker.refused()).toBe(true);
    expect(kept.bought).toEqual(['penguin']);
    // An outfit goes on, and comes off again
    press(180, 34);
    press(20, 80);
    press(200, 185);
    expect(kept.wears).toBe('party');
    press(200, 185);
    expect(kept.wears).toBe('');
    // Whoever hops already is off to do it
    press(60, 34);
    press(90, 80);
    expect(press(200, 185)).toBe(true);
    expect(calls).toEqual(['bought', 'bought', 'worn', 'off']);
    expect(press(20, 185)).toBe(true);
  });
  it('goes by keys alone', () => {
    const { kept, picker } = shop(500);
    picker.key('ArrowRight');
    picker.key('ArrowDown');
    picker.key(' ');
    expect(kept.who).toBe('bunny');
    // Off the end of the characters are the outfits
    picker.key('ArrowDown');
    picker.key('Enter');
    expect(kept.wears).toBe('party');
  });
  it('is opened from the first screen, where the arrows show everyone', () => {
    const disk = createDisk();
    let picked = 0;
    disk.tunnel.earned = 60;
    disk.tunnel.bought = ['penguin'];
    const game = createTunnel({ disk, held: new Set(), finger: true, play: () => {}, pick: () => { picked++; } }), press = (x: number, y: number) => { game.pointer!('down', x, y, false); game.pointer!('up', x, y, false); };
    press(120, 154);
    expect(picked).toBe(1);
    expect(game.playing!()).toBe(false);
    press(195, 69);
    expect(disk.tunnel.who).toBe('penguin');
    // The next isn't theirs, so the penguin is still who goes
    press(195, 69);
    expect(disk.tunnel.who).toBe('penguin');
    press(120, 69);
    expect(game.playing!()).toBe(true);
  });
});

describe('the tunnel of the day', () => {
  const NOON = new Date(2027, 2, 4, 12), TODAY = dayOf(NOON);
  const rowsOf = (day: number, looks: (track: TunnelGame['track'], n: number) => void = () => {}) => {
    const { track } = tunnelOf(day);
    return Array.from({ length: 900 }, (_, n) => {
      looks(track, n);
      const { cells, posts, coins, foe } = track.rowAt(n);
      return `${track.tunnelAt(n).theme.id} ${cells.join('')} ${posts} ${coins} ${foe}`;
    });
  };
  it('is the same however far ahead anyone looks, and another the next day', () => {
    const plain = rowsOf(TODAY);
    expect(rowsOf(TODAY, (track, n) => { if (n % 7 === 0) track.tunnelAt(n + 40 + (n % 90)); if (n % 11 === 0) track.rowAt(n + 25); })).toEqual(plain);
    expect(rowsOf(TODAY + 1)).not.toEqual(plain);
    expect(new Set(Array.from({ length: 60 }, (_, i) => rowsOf(TODAY + i).slice(16, 80).join())).size).toBe(60);
    // All ten themes get to be the first, one after another
    expect(new Set(Array.from({ length: 10 }, (_, i) => themeOf(tunnelOf(TODAY + i)).id)).size).toBe(10);
  });
  const open = () => {
    let now = NOON, picked = 0;
    const disk = createDisk(), heard: string[] = [];
    const game = createTunnel({ disk, held: new Set(), finger: true, play: s => { heard.push(s); }, pick: () => { picked++; } }, () => now);
    const press = (x: number, y: number) => { game.pointer!('down', x, y, false); game.pointer!('up', x, y, false); };
    const said = () => {
      const all: string[] = [], pen = { rect: () => {}, frame: () => {}, box: () => {}, text: (t: string) => all.push(t), middle: (t: string) => all.push(t), button: (t: string) => all.push(t), sprite: () => {}, picture: () => {}, within: (_x: number, _y: number, _w: number, _h: number, draw: (p: Pen) => void) => draw(pen) } as unknown as Pen;
      game.draw(pen);
      return all.join('|');
    };
    /** Until it is over, and its last screen is there */
    const end = () => { for (let i = 0; i < 60 * 200 && game.step!(STEP) !== 'rest'; i++); };
    return { disk, heard, game, press, said, end, picked: () => picked, on: (days: number) => { now = new Date(2027, 2, 4 + days, 12); } };
  };
  it('keeps a best of its own, new each day, and leaves the furthest alone', () => {
    const { disk, game, press, said, end, on, picked } = open();
    expect(said()).toContain('How far can you get?');
    press(170, 34);
    expect(game.playing!()).toBe(false);
    expect(said()).toContain('Reach 5,000 ft');
    press(120, 69);
    expect(game.playing!()).toBe(true);
    end();
    const far = disk.daily.tunnel!.best!;
    expect(disk.daily.tunnel!.day).toBe(TODAY);
    expect(far).toBeGreaterThan(100);
    expect(disk.tunnel.far).toBe(0);
    // The shop is on the right now, and the other way to play on the left
    press(170, 154);
    expect(picked()).toBe(1);
    press(60, 154);
    expect(said()).toContain('How far can you get?');
    press(170, 34);
    expect(said()).toContain(`Today ${far}`);
    // Left open overnight, it is tomorrow's that is begun
    on(1);
    press(120, 69);
    end();
    expect(disk.daily.tunnel!.day).toBe(TODAY + 1);
  });
  it('gives its star and its coins for getting far enough, once', () => {
    const { disk, game, heard, press, said, end } = open();
    /** The same tunnel beside it, to see the way by: whatever is done in one is done in the other */
    const goFar = () => {
      const way = Object.assign(tunnelOf(TODAY), { state: 'playing' as const });
      for (let i = 0; i < 60 * 90 && way.state === 'playing' && feetOf(way) < DAY.far + 100; i++) {
        const theme = themeOf(way), by = across(theme, way.u, way.track.rowAt(Math.floor(landingOf(way))).path + 0.5) - way.drag;
        way.drag += by;
        game.pointer!('down', 100, 100, false);
        game.pointer!('move', 100 + by * 15, 100, false);
        game.pointer!('up', 100 + by * 15, 100, false);
        stepTunnel(way, STEP, 0);
        game.step!(STEP);
      }
      return way;
    };
    press(170, 34);
    press(120, 69);
    const way = goFar();
    expect(way.state).toBe('playing');
    expect(disk.daily.tunnel).toEqual({ day: TODAY, best: feetOf(way) });
    expect(disk.tunnel.earned).toBe(way.coins + DAY.coins);
    expect(heard.filter(h => h === 'best')).toHaveLength(1);
    expect(DAILIES.tunnel!(disk, TODAY)).toBe('got');
    expect(DAILIES.tunnel!(disk, TODAY + 1)).toBeUndefined();
    end();
    // As far again brings only what is found on the way
    const had = disk.tunnel.earned;
    for (let i = 0; i < 130; i++) game.step!(STEP);
    press(120, 80);
    const again = goFar();
    expect(disk.tunnel.earned).toBe(had + again.coins);
    game.fresh!();
    expect(said()).toContain("Done! Today's best");
  });
  it('is kept, and the furthest of the later day wins between two tabs', () => {
    const disk = createDisk(), other = createDisk();
    disk.daily.tunnel = { day: TODAY, best: 700 };
    expect(unpackDisk(packDisk(disk)).daily.tunnel).toEqual(disk.daily.tunnel);
    other.daily.tunnel = { day: TODAY, best: 5400 };
    keepBest(disk, other);
    expect(disk.daily.tunnel.best).toBe(5400);
    other.daily.tunnel = { day: TODAY - 1, best: 9000 };
    keepBest(disk, other);
    expect(disk.daily.tunnel).toEqual({ day: TODAY, best: 5400 });
  });
});
