import { describe, expect, it } from 'vitest';
import { BAR } from './arcade';
import { coinsOn, GEM, worthOf, xOf } from './coins';
import { crossingOf, EACH, gateLeft, isCharging, isLit, isSolid, LEVELS, POND, rowsOf, seeded, signalOf, thingsIn, TRAIN, WORLDS } from './crossings';
import { textWidth } from './font';
import { createFrogger, hop, isOpen, isTheirs, isWon, newEndless, newFrogger, rowsLeft, stepFrogger, type FroggerGame, type Heard } from './frogger';
import { ALL_ART, creatureOf, HOPPERS, lostIn, type Way } from './hoppers';
import { buy, canAfford, coinsOf, WARES } from './market';
import type { Pen } from './pen';
import { createDisk, type Disk } from './program';
import { SOUNDS, type SoundName } from './sounds';

const KEYS = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' };
const BEAT = 0.05;
/** A way to that row, or the far side: a key or none for every fifth of a second. It looks at many games at once, creatures and all */
const wayOver = (start: FroggerGame, to = Infinity, secs = 60, got = 0) => {
  type Try = { game: FroggerGame; keys: (Way | undefined)[] };
  let tries: Try[] = [{ game: { ...start }, keys: [] }];
  for (let time = 0; time < secs && tries.length; time += BEAT * 4) {
    const next = new Map<number, Try>();
    for (const { game, keys } of tries) for (const way of ['up', undefined, 'left', 'right', 'down'] as const) {
      const g: FroggerGame = { ...game, creatures: game.creatures.map(c => ({ ...c })) };
      if (way) {
        const came = hop(g, way);
        if ((came === 'home' || (came === 'hop' && g.n >= to)) && g.got >= got) return [...keys, way];
        if ((came !== 'hop' && came !== 'warp') || (got && g.n > to + 1)) continue;
      }
      for (let i = 0; i < 4 && !g.lost; i++) stepFrogger(g, BEAT);
      const at = g.n * 1000 + Math.round(g.x * 4) + (g.slide ? 0.5 : 0);
      if (!g.lost && !next.has(at)) next.set(at, { game: g, keys: [...keys, way] });
    }
    tries = [...next.values()].sort((a, b) => b.game.n - a.game.n).slice(0, 60);
  }
  return undefined;
};
const setUp = (disk: Disk, finger = false) => {
  const heard: SoundName[] = [];
  return { heard, game: createFrogger({ disk, held: new Set<string>(), play: name => heard.push(name), finger, pick: () => {} }) };
};
const said = (draw: (pen: Pen) => void) => {
  const list: string[] = [], nothing = () => {};
  const pen: Pen = { rect: nothing, frame: nothing, box: nothing, sprite: nothing, picture: nothing, text: t => { list.push(t); }, middle: t => { list.push(t); }, button: t => { list.push(t); }, within: (_x, _y, _w, _h, inside) => inside(pen) };
  draw(pen);
  return list.join(' ');
};
/** Somewhere on a crossing, already playing, with nobody after it */
const at = (level: number, n: number, x = 8): FroggerGame => ({ ...newFrogger(level), creatures: [], state: 'playing', n, x, best: n });
const rowWhere = (level: number, kind: string) => rowsOf(level).findIndex(row => row.kind === kind);

describe('Frogger', () => {
  it.each(WORLDS.map((world, i) => [world.name, i] as const))('has a way over every crossing of %s', (_, world) => {
    for (let level = world * EACH + 1; level <= (world + 1) * EACH; level++) expect(wayOver(newFrogger(level)), crossingOf(level).name).toBeDefined();
  });
  it.each([1, 2, 3])('has a way through 80 rows of endless mode, however it is laid (%i)', seed => {
    const game = newEndless(seeded(seed));
    // Laid ahead, as looking at many games at once would lay them over again
    while (game.rows.length < 100) game.rows.push(...game.more!());
    expect(wayOver({ ...game, more: undefined, endless: false }, 80, 90)).toBeDefined();
  });
  it('lays the same crossing every time, and something long enough to go round out of sight in every row', () => {
    for (let level = 1; level <= LEVELS; level++) {
      const rows = rowsOf(level);
      expect(rowsOf(level)).toEqual(rows);
      expect([rows[0].kind, rows.at(-1)!.kind, rows.filter(r => r.kind === 'goal').length]).toEqual(['safe', 'goal', 1]);
      expect(rows.length).toBeGreaterThanOrEqual(POND.h);
      for (const { squares, kind, row } of rows) {
        expect(squares).toHaveLength(POND.w);
        expect(squares).toMatch(/\./);
        if (kind !== 'road' && kind !== 'river') continue;
        // Nothing is cut in two by the ends of its row
        expect([row[0], row.at(-1)]).toContain('.');
        expect(row.length).toBeGreaterThanOrEqual(POND.w + Math.max(...[...row.matchAll(/[^.]+/g)].map(m => m[0].length)));
      }
    }
  });

  it('is home on any dry square of the far side, and in trouble on a wet one', () => {
    const level = Array.from({ length: LEVELS }, (_, i) => i + 1).find(l => rowsOf(l).at(-1)!.squares.includes('~'))!, rows = rowsOf(level), top = rows.length - 1, { squares } = rows[top];
    for (let x = 0; x < POND.w; x++) {
      const game = at(level, top, x);
      game.n = top - 1;
      expect(hop(game, 'up'), `${x} of ${squares}`).toBe(squares[x] === '~' ? 'lost' : squares[x] === '#' ? 'bump' : 'home');
      expect(game.lives).toBe(squares[x] === '~' ? 2 : 3);
    }
  });
  it('drowns off a log, rides on one, is run over, and starts again from the last grass', () => {
    const river = rowWhere(1, 'river'), game = at(1, river), row = game.rows[river], log = thingsIn(row, 0).find(t => t.x > 2 && t.x < 12)!;
    game.x = log.x + 0.5;
    stepFrogger(game, 0.1);
    expect(game.lost).toBeUndefined();
    expect(game.x).toBeCloseTo(log.x + 0.5 + row.go * 0.1);
    game.x = log.x + log.long + 0.6;
    game.safe = river - 1;
    expect(stepFrogger(game, BEAT)).toEqual(['lost']);
    expect(game).toMatchObject({ lives: 2, lost: { how: 'wet' } });
    for (let i = 0; i < 20; i++) stepFrogger(game, BEAT);
    expect(game).toMatchObject({ n: river - 1, lost: undefined });
    const road = rowWhere(1, 'road'), car = thingsIn(game.rows[road], game.time).find(t => t.x > 2 && t.x < 14)!;
    Object.assign(game, { n: road, x: car.x });
    stepFrogger(game, 0.01);
    expect(game).toMatchObject({ lives: 1, lost: { how: 'hit' } });
  });
  it('slides one square further on ice, and only one', () => {
    const level = EACH + 1, ice = rowWhere(level, 'ice'), game = at(level, ice, 4);
    hop(game, 'right');
    const heard: Heard[] = [];
    for (let i = 0; i < 20; i++) heard.push(...stepFrogger(game, BEAT));
    expect(game.x).toBe(6);
    expect(heard).toEqual(['slid']);
  });
  it('warns before every train, and dreams can be hopped through while they are faint', () => {
    const rail = rowsOf(EACH * 2 + 1).find(r => r.kind === 'rail')!;
    for (let time = 0; time < 40; time += 0.05) if (signalOf(rail, time) < TRAIN.warns) expect(thingsIn(rail, time)).toEqual([]);
    const row = Array.from({ length: EACH }, (_, i) => rowsOf(EACH * 4 + 1 + i)).flat().find(r => r.ghost)!;
    const solid = Array.from({ length: 200 }, (_, i) => isSolid(row, i * 0.1));
    expect(new Set(solid).size).toBe(2);
  });

  it('has creatures that come after you on their own grass, more slowly than you hop, and never leave it', () => {
    const level = Array.from({ length: LEVELS }, (_, i) => i + 1).find(l => rowsOf(l).some(r => r.creature !== undefined))!, game = newFrogger(level), [it] = game.creatures;
    game.state = 'playing';
    const [low, high] = it.den, spot = game.rows[low].squares.indexOf('.');
    for (let i = 0; i < 100; i++) stepFrogger(game, BEAT);
    expect(it).toMatchObject({ x: it.home.x, n: it.home.n, awake: false });
    Object.assign(game, { n: low, x: spot });
    expect(stepFrogger(game, BEAT)).toEqual(['seen']);
    let hops = 0, last = `${it.x},${it.n}`, seconds = 0;
    for (; !game.lost && seconds < 60; seconds += BEAT) {
      stepFrogger(game, BEAT);
      expect(it.n).toBeGreaterThanOrEqual(low);
      expect(it.n).toBeLessThanOrEqual(high);
      expect(game.rows[it.n].squares[it.x]).toBe('.');
      if (`${it.x},${it.n}` !== last) hops++;
      last = `${it.x},${it.n}`;
    }
    expect(game.lost).toMatchObject({ how: 'caught' });
    expect(hops / seconds).toBeLessThan(1.7);
    for (let i = 0; i < 20; i++) stepFrogger(game, BEAT);
    expect(it).toMatchObject({ x: it.home.x, n: it.home.n });
  });
  it('has some coins on every crossing, off the middle or on the move, and a gem wherever something lives', () => {
    const { plan } = crossingOf(1);
    for (let level = 1; level <= LEVELS; level++) {
      const rows = rowsOf(level), coins = coinsOn(rows, seeded(level + 500));
      expect(worthOf(coins), crossingOf(level).name).toBeGreaterThanOrEqual(4);
      expect(new Set(coins.map(c => c.n)).size).toBe(coins.length);
      expect(coins.filter(c => c.worth === GEM)).toHaveLength(rows.filter((row, n) => row.den?.[0] === n).length);
      for (const { n, x, rides } of coins) {
        expect(rows[n].kind).not.toBe('goal');
        if (!rides) expect([rows[n].squares[x], Math.abs(x - 8) > 2]).toEqual(['.', true]);
      }
    }
    expect(rowsOf(1)).toHaveLength(plan.length + 2);
  });
  it('lets every coin be reached, one crossing of each world', () => {
    for (let world = 0; world < WORLDS.length; world++) {
      const start = newFrogger(world * EACH + 3);
      for (const coin of start.coins) expect(wayOver({ ...start, coins: [coin] }, coin.n, 60, coin.worth), `${WORLDS[world].name}, row ${coin.n}`).toBeDefined();
    }
  });
  it('takes a coin that rides on a log, once, and keeps it for good', () => {
    const level = Array.from({ length: LEVELS }, (_, i) => i + 1).find(l => newFrogger(l).coins.some(c => c.rides))!, coin = newFrogger(level).coins.find(c => c.rides)!, game = at(level, coin.n - 1);
    game.rows = game.rows.map((row, n) => (n === coin.n - 1 ? { ...row, kind: 'safe', squares: '.'.repeat(POND.w) } : row));
    while (Math.abs(xOf(coin, game.rows[coin.n], game.time) - 8) > 0.3) game.time += 0.02;
    hop(game, 'up');
    expect([game.got, game.coins.includes(coin)]).toEqual([1, false]);
    stepFrogger(game, BEAT);
    expect(game).toMatchObject({ got: 1, lost: undefined, popped: { worth: 1 } });
  });
  it('has gates that stop you, open for a while, and drop on whoever is under one', () => {
    const level = EACH * 6 + 1, wall = rowWhere(level, 'gate'), game = at(level, wall - 1), row = game.rows[wall], x = row.squares.indexOf('.');
    game.x = x;
    while (gateLeft(row, x, game.time) > 0) game.time += 0.05;
    expect(hop(game, 'up')).toBe('bump');
    while (gateLeft(row, x, game.time) <= 0) game.time += 0.05;
    expect(hop(game, 'up')).toBe('hop');
    let waited = 0;
    for (; !game.lost && waited < 9; waited += BEAT) stepFrogger(game, BEAT);
    expect(game.lost).toMatchObject({ how: 'squashed' });
    expect(waited).toBeGreaterThan(1.5);
  });
  it('has lasers that flicker first, and never all of a row at once', () => {
    const row = rowsOf(EACH * 8 + 1).find(r => r.kind === 'laser')!, open = [...row.squares].flatMap((s, x) => (s === '.' ? [x] : []));
    let before = open.map(x => isCharging(row, x, 0) || isLit(row, x, 0));
    for (let time = 0; time < 20; time += 0.05) {
      expect(open.some(x => !isLit(row, x, time))).toBe(true);
      open.forEach((x, i) => { if (isLit(row, x, time)) expect(before[i]).toBe(true); });
      before = open.map(x => isCharging(row, x, time) || isLit(row, x, time));
    }
    const game = at(EACH * 8 + 1, rowWhere(EACH * 8 + 1, 'laser'), open[0]);
    while (!isLit(row, open[0], game.time)) game.time += 0.05;
    expect(stepFrogger(game, 0.01)).toEqual(['lost']);
  });
  it('has fairy rings that carry you to the next one, for the points of one row', () => {
    for (let level = EACH * 7 + 1; level <= EACH * 8; level++) {
      const rings = rowsOf(level).flatMap((row, n) => (row.ring ? [{ ...row.ring, n }] : []));
      expect(rings.length % 2).toBe(0);
      rings.forEach((ring, i) => expect(ring.to).toEqual(i % 2 ? undefined : { n: rings[i + 1].n, x: rings[i + 1].x }));
    }
    const level = EACH * 7 + 1, n = rowsOf(level).findIndex(row => row.ring), { x, to } = rowsOf(level)[n].ring!, game = at(level, n - 1, x);
    expect(hop(game, 'up')).toBe('warp');
    expect(game).toMatchObject({ ...to, score: 10, safe: to!.n, best: to!.n });
  });

  it('has nothing in the way of the first hop of endless mode, however it is laid', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const { x, n, rows } = newEndless(seeded(seed));
      expect(rows[n + 1].squares[Math.round(x)]).toBe('.');
    }
  });
  it('waits for nobody in endless mode', () => {
    const game = newEndless(seeded(5));
    for (let i = 0; i < 100; i++) stepFrogger(game, BEAT);
    expect(game.cam).toBe(0);
    Object.assign(game, { state: 'playing', best: 1, creatures: [] });
    for (let i = 0; i < 100 && !game.lost; i++) stepFrogger(game, BEAT);
    expect(game).toMatchObject({ state: 'over', lost: { how: 'behind' } });
  });

  it('wins somebody new for finishing a world, played with the keys', () => {
    const disk = createDisk(), { heard, game } = setUp(disk);
    disk.frogger.done = [true, true, true, true];
    expect([isWon(disk, 0), isWon(disk, 1), isOpen(disk, 5), isOpen(disk, 6), isOpen(disk, 7)]).toEqual([true, false, true, true, false]);
    const list = game.worlds!();
    for (const key of ['ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowRight', 'Enter']) list.key(key);
    expect(said(game.draw)).toMatch(/Creek 5.*Creek 5 The Big Creek/);
    for (const way of wayOver(newFrogger(5))!) {
      if (way) game.key!(KEYS[way]);
      for (let i = 0; i < 4; i++) game.step!(BEAT);
    }
    expect(isWon(disk, 1)).toBe(true);
    for (let i = 0; i < 40; i++) game.step!(BEAT);
    expect(said(game.draw)).toContain('Creek finished!');
    expect(said(game.draw)).toContain('You won the Duck!');
    expect(disk.bests.frogger[0]).toBeGreaterThan(300);
    expect(heard).not.toContain('miss');
    game.key!(' ');
    expect(said(game.draw)).toContain('Mountain 1');
    // And the duck can be picked now, but not the penguin
    game.key!('c');
    expect(disk.frogger.who).toBe(1);
    game.key!('c');
    expect(disk.frogger.who).toBe(1);
    expect(said(game.draw)).toContain('Finish Mountain to win the Penguin');
  });
  it('keeps the furthest row of endless mode, and leaves the worlds alone', () => {
    const disk = createDisk(), { game } = setUp(disk);
    game.key!('e');
    expect(said(game.draw)).toContain('How far can you get?');
    game.key!('ArrowUp');
    expect(disk.frogger.far).toBe(1);
    expect([disk.best.frogger, disk.bests.frogger, disk.frogger.done]).toEqual([0, [], []]);
  });
  it('sells worlds and characters for coins, and only for enough of them', () => {
    const disk = createDisk(), kept = disk.frogger, [castle] = WARES, fox = WARES.find(w => w.id === 'fox')!;
    expect(WARES.map(w => w.id)).toEqual([...new Set(WARES.map(w => w.id))]);
    kept.earned = castle.price - 1;
    expect([buy(kept, castle), isTheirs(disk, castle.world!), isOpen(disk, castle.world! * EACH + 1)]).toEqual([false, false, false]);
    kept.earned++;
    expect([canAfford(kept), buy(kept, castle), coinsOf(kept), canAfford(kept)]).toEqual([true, true, 0, false]);
    expect([isOpen(disk, castle.world! * EACH + 1), isOpen(disk, castle.world! * EACH + 2), buy(kept, castle)]).toEqual([true, false, false]);
    kept.earned += fox.price;
    expect([isWon(disk, fox.who!), buy(kept, fox), isWon(disk, fox.who!)]).toEqual([false, true, true]);
    // What was always free still is
    expect(WORLDS.slice(0, 6).some(w => w.sold)).toBe(false);
  });
  it('shows the Market from the first screen, buys with one press more than a look, and goes there', () => {
    const disk = createDisk();
    let picked = 0;
    const heard: SoundName[] = [], game = createFrogger({ disk, held: new Set<string>(), play: name => heard.push(name), finger: true, pick: () => { picked++; } });
    disk.frogger.earned = 80;
    expect(said(game.draw)).toContain('Market 80');
    // A tap in the middle of its button
    for (const kind of ['down', 'up'] as const) game.pointer!(kind, 119.3, BAR + 147.3, false);
    expect(picked).toBe(1);
    const shop = game.worlds!();
    shop.choose(0);
    expect(said(shop.draw)).toContain('Buy for 75');
    expect(disk.frogger.bought).toEqual([]);
    expect(shop.choose('do')).toBe(false);
    expect([disk.frogger.bought, heard.at(-1)]).toEqual([['castle'], 'buy']);
    shop.choose(1);
    shop.choose('do');
    expect([shop.refused(), said(shop.draw)]).toEqual([true, expect.stringContaining('95 more coins to go')]);
    shop.choose(0);
    expect(shop.choose('do')).toBe(true);
    expect(said(game.draw)).toContain('Castle 1');
    // And the next time it is the worlds again
    expect(said(game.worlds!().draw)).toContain('crossings done');
  });
  it('goes from the last world that is theirs back to the first, and never to one still to be bought', () => {
    const disk = createDisk(), { game } = setUp(disk), last = EACH * 6;
    disk.frogger.done = Array.from({ length: last - 1 }, () => true);
    game.worlds!().choose(last);
    for (const way of wayOver(newFrogger(last))!) {
      if (way) game.key!(KEYS[way]);
      for (let i = 0; i < 4; i++) game.step!(BEAT);
    }
    for (let i = 0; i < 40; i++) game.step!(BEAT);
    expect(said(game.draw)).toContain('Space finished!');
    game.key!(' ');
    expect(said(game.draw)).toContain('Creek 1');
  });
  it('hops once for a tap, and once for a swipe of any length', () => {
    const { game } = setUp(createDisk(), true);
    game.pointer!('down', 20, 150, false);
    for (let y = 145; y > 20; y -= 5) game.pointer!('move', 20, y, false);
    game.pointer!('up', 20, 20, false);
    expect(said(game.draw)).toContain('Score 10');
    game.pointer!('down', 20, 100, false);
    game.pointer!('up', 20, 100, false);
    expect(said(game.draw)).toContain('Score 20');
  });

  it('has a look, a hop and a cheer of its own for everyone, and pictures that fit a square', () => {
    for (const { rows, key } of ALL_ART) {
      expect(rows.length).toBeLessThanOrEqual(12);
      for (const row of rows) expect([row.length <= 12, row.length, [...row].filter(dot => dot !== '.' && dot !== 'b' && !key[dot])]).toEqual([true, rows[0].length, []]);
    }
    const sounds = [...HOPPERS.flatMap(h => [h.hop, h.cheer]), ...WORLDS.map((_, i) => creatureOf(i).voice)];
    expect(new Set(sounds.map(name => JSON.stringify(SOUNDS[name]))).size).toBe(sounds.length);
    expect(HOPPERS.findIndex(h => h.sold)).toBe(WORLDS.length + 1);
    expect(HOPPERS.slice(WORLDS.length + 1).every(h => h.sold)).toBe(true);
    for (const { name, says, price } of WARES) expect([name, textWidth(name) <= 72, textWidth(says) <= 190, textWidth(`${name}: ${price} coins in the Market`) <= 168]).toEqual([name, true, true, true]);
    for (let i = 0; i < WORLDS.length; i++) {
      for (const words of [creatureOf(i).says, lostIn(i)]) expect(textWidth(words, true)).toBeLessThanOrEqual(60);
      expect(textWidth(`Finish ${WORLDS[i].name} to win the ${HOPPERS[i + 1].name}`, false)).toBeLessThanOrEqual(168);
    }
  });
  it('counts the rows that are left', () => expect(rowsLeft(at(1, 3))).toBe(rowsOf(1).length - 4));
});
