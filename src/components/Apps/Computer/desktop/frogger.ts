// Frogger: over roads and rivers to the far side, with the view going along.
// Any of the far side will do but its water (Alex). A creature lives on some of
// the grass and comes hopping after whoever is on it. Six worlds of five
// crossings and three more to buy, somebody new to hop as for finishing each,
// coins off the easy way, a Market for them (market.ts) and an endless mode.
// crossings.ts lays the rows and hoppers.ts draws them. A swipe or a key is one hop.
import { BAR, drawBar, drawWords, LIVES, type State } from './arcade';
import { artOf, COIN_KEY, coinsOn, GEM, inSight, strewCoins, worthOf, xOf, type Coin } from './coins';
import { createEndless, crossingOf, dived, DIVE, EACH, gateLeft, isLit, isSolid, numberOf, paceOf, POND, rowsOf, seeded, signalOf, thingsIn, worldAt, WORLDS, type Chance, type Row } from './crossings';
import { CELL, creatureOf, drawCreature, drawHopper, drawRow, drawSmall, HOPPERS, lostIn, sceneOf, type Way } from './hoppers';
import { textWidth } from './font';
import { createLevels, pays, short, worth } from './levels';
import { canAfford, coinsOf, coinsWide, createMarket, drawCoins, type Ware } from './market';
import type { Pen } from './pen';
import type { Disk, Host, Program } from './program';
import type { SoundName } from './sounds';
import { createSwipes } from './swipe';
import { createWorldList, SMALL } from './worldlist';

const MIDDLE = 8;
/** The worlds that are there from the start */
const FREE = WORLDS.flatMap(({ sold }, world) => (sold ? [] : [world]));
/** Points on a world's first crossing: each new row, the far side, and more for being quick, which runs out after so many seconds a row */
const POINTS = { row: 10, home: 100, bonus: 100, lasts: 1.6 };
/** Seconds: a fall is shown, getting home is enjoyed, and ice carries on */
const SHOWN = { lost: 0.9, home: 1.3, slide: 0.13, coin: 0.7 };
/** Rows a second the view goes on by itself in endless mode, at first and at most */
const CREEP = { least: 0.35, most: 0.95 };
/** How many rows show below whoever hops */
const BEHIND = 4;

export interface Creature { x: number; n: number; world: number; den: readonly [number, number]; home: { x: number; n: number }; awake: boolean; wait: number; every: number; left: boolean; hopped: number; was: { x: number; n: number } }
export type How = 'wet' | 'hit' | 'squashed' | 'zapped' | 'caught' | 'behind';
export interface FroggerGame {
  level: number;
  endless: boolean;
  rows: Row[];
  /** Lays more, in endless mode, and what it strews coins on them by */
  more?: () => Row[];
  chance?: Chance;
  /** The left edge, in squares, anywhere along a row once it has floated; and which row, up from 0 */
  x: number;
  n: number;
  /** The way it faces, and how long since it hopped */
  way: Way;
  hopped: number;
  /** On ice, on its way one square further */
  slide?: { way: Way; left: number };
  time: number;
  since: number;
  /** The furthest row, and the last grass with nobody living on it, where it goes back to */
  best: number;
  safe: number;
  /** The row along the bottom of the window */
  cam: number;
  creatures: Creature[];
  /** Those not taken yet, what those taken on this crossing were worth, all there was, and the last one, on its way up */
  coins: Coin[];
  got: number;
  worth: number;
  popped?: { x: number; n: number; worth: number; age: number };
  lost?: { x: number; n: number; how: How; world: number; left: number };
  home: number;
  /** What getting there was worth */
  bonus: number;
  lives: number;
  score: number;
  state: State | 'home' | 'won';
}

const creaturesIn = (rows: readonly Row[], from: number): Creature[] => rows.flatMap((row, i): Creature[] => {
  if (row.creature === undefined || !row.den) return [];
  const at = { x: row.creature, n: from + i };
  // Slower than anyone hops, always
  return [{ ...at, world: row.world, den: row.den, home: at, awake: false, wait: 0, every: 1.05 - row.hard * 0.42, left: at.x > MIDDLE, hopped: 1, was: at }];
});
/** The free square of a row nearest its middle */
const landing = (row: Row) => [...row.squares].map((s, x) => ({ s, x })).filter(q => q.s === '.').sort((a, b) => Math.abs(a.x - MIDDLE) - Math.abs(b.x - MIDDLE))[0]?.x ?? MIDDLE;
const enter = (level: number) => {
  // A seed of their own, so that the rows are as they were before there were coins
  const rows = rowsOf(level), coins = coinsOn(rows, seeded(level + 500));
  return { coins, got: 0, worth: worthOf(coins), popped: undefined, level, rows, x: MIDDLE, n: 0, way: 'up' as Way, hopped: 1, slide: undefined, time: 0, since: 0, best: 0, safe: 0, cam: 0, creatures: creaturesIn(rows, 0), lost: undefined, home: 0, bonus: 0 };
};
export const newFrogger = (level = 1): FroggerGame => ({ ...enter(level), endless: false, lives: LIVES, score: 0, state: 'waiting' });
/** `worlds`: those that are open, where it goes by turns */
export const newEndless = (chance: Chance, worlds: readonly number[] = FREE): FroggerGame => {
  const game: FroggerGame = { ...enter(1), endless: true, rows: [], creatures: [], coins: [], chance, more: createEndless(chance, worlds), lives: 1, score: 0, state: 'waiting' };
  layMore(game);
  return game;
};
const layMore = (game: FroggerGame) => {
  while (game.more && game.chance && game.rows.length < Math.max(game.n, game.cam) + POND.h * 2) {
    const rows = game.more();
    game.creatures.push(...creaturesIn(rows, game.rows.length));
    game.coins = [...game.coins, ...strewCoins(rows, game.rows.length, game.chance)];
    game.rows.push(...rows);
  }
};
export const rowsLeft = (game: FroggerGame) => game.rows.length - 1 - game.n;

const lose = (game: FroggerGame, how: How) => {
  game.lost = { x: game.x, n: game.n, how, world: game.rows[game.n].world, left: SHOWN.lost };
  game.slide = undefined;
  if (!--game.lives) game.state = 'over';
};
/** Whether there is something under it on the water */
const floats = (game: FroggerGame, row: Row) => {
  const middle = game.x + 0.5, there = thingsIn(row, game.time).find(t => middle > t.x - 0.12 && middle < t.x + t.long + 0.12);
  return !!there && (there.kind !== 'd' || dived(game.time) < DIVE.under);
};

/** Takes what lies where it is. A new list each time, so that a copy of a game keeps its own */
const gather = (game: FroggerGame) => {
  const coin = game.coins.find(c => c.n === game.n && Math.abs(xOf(c, game.rows[c.n], game.time) - game.x) < 0.65);
  if (!coin) return;
  game.coins = game.coins.filter(c => c !== coin);
  game.got += coin.worth;
  game.popped = { x: game.x, n: game.n, worth: coin.worth, age: 0 };
};

/** What a hop came to: nowhere, for one into something solid */
export type Hopped = 'hop' | 'warp' | 'bump' | 'lost' | 'home' | undefined;
export const hop = (game: FroggerGame, way: Way, slid = false): Hopped => {
  if (game.state === 'waiting') game.state = 'playing';
  if (game.state !== 'playing' || game.lost) return undefined;
  const n = game.n + (way === 'up' ? 1 : way === 'down' ? -1 : 0), row = game.rows[n];
  game.way = way;
  if (!row || (game.endless && n < Math.floor(game.cam))) return 'bump';
  const across = Math.min(POND.w - 1, Math.max(0, game.x + (way === 'left' ? -1 : way === 'right' ? 1 : 0)));
  // On anything but the water it stands in the squares again
  const x = row.kind === 'river' ? across : Math.round(across);
  game.slide = undefined;
  if (row.squares[x] === '#' || (n === game.n && x === game.x) || (row.kind === 'gate' && gateLeft(row, x, game.time) <= 0)) return 'bump';
  const carried = row.ring?.x === x ? row.ring.to : undefined;
  Object.assign(game, { x, n, hopped: 0 }, carried);
  if (game.n > game.best) {
    // A ring is worth one row, however far it goes
    game.score += game.endless ? game.n - game.best : worth(POINTS.row, numberOf(game.level));
    game.best = game.n;
  }
  if (row.kind === 'safe' && !row.den) game.safe = Math.max(game.safe, game.n);
  if (carried) return 'warp';
  gather(game);
  if (row.kind === 'ice' && !slid) game.slide = { way, left: SHOWN.slide };
  if (row.kind !== 'goal') return 'hop';
  if (row.squares[x] === '~') {
    lose(game, 'wet');
    return 'lost';
  }
  game.bonus = worth(POINTS.home + Math.ceil(POINTS.bonus * Math.max(0, 1 - game.since / (game.rows.length * POINTS.lasts))), numberOf(game.level));
  game.score += game.bonus;
  game.state = 'home';
  return 'home';
};

/** One square towards whoever is there, round what is in the way, and never off its own grass */
const chase = (game: FroggerGame, it: Creature) => {
  const dx = Math.round(game.x) - it.x, dn = game.n - it.n, side = Math.sign(dx), up = Math.sign(dn);
  const free = (x: number, n: number) => x >= 0 && x < POND.w && n >= it.den[0] && n <= it.den[1] && game.rows[n].squares[x] === '.' && !game.creatures.some(o => o !== it && o.x === x && o.n === n);
  const over: [number, number][] = side ? [[side, 0]] : [], along: [number, number][] = up ? [[0, up]] : [];
  const step = [...(Math.abs(dx) >= Math.abs(dn) ? [...over, ...along] : [...along, ...over]), ...(up ? [] : [[0, 1], [0, -1]]), ...(side ? [] : [[1, 0], [-1, 0]])].find(([a, b]) => free(it.x + a, it.n + b));
  if (!step) return;
  it.was = { x: it.x, n: it.n };
  it.x += step[0];
  it.n += step[1];
  it.hopped = 0;
  if (side) it.left = side < 0;
};

/** What there is to hear of a moment */
export type Heard = 'seen' | 'train' | 'slid' | 'lost' | 'next' | 'won';
export const stepFrogger = (game: FroggerGame, dt: number): Heard[] => {
  const heard: Heard[] = [];
  if (game.state === 'waiting' || game.state === 'won') return heard;
  game.time += dt;
  game.hopped += dt;
  for (const it of game.creatures) it.hopped += dt;
  if (game.popped && (game.popped.age += dt) > SHOWN.coin) game.popped = undefined;
  // The view goes along with it, and in endless mode never waits long
  const top = game.endless ? Infinity : game.rows.length - POND.h, to = Math.min(top, Math.max(0, game.n - BEHIND));
  const eased = game.cam + (to - game.cam) * Math.min(1, dt * 7);
  if (!game.endless) game.cam = Math.abs(to - game.cam) < 0.02 ? to : eased;
  else {
    game.cam = Math.max(game.cam, eased);
    if (game.state === 'playing' && !game.lost && game.best > 0) game.cam += dt * Math.min(CREEP.most, CREEP.least + game.best * 0.0025);
    layMore(game);
  }
  if (game.lost) {
    if ((game.lost.left -= dt) > 0) return heard;
    game.lost = undefined;
    if (game.state === 'playing') {
      Object.assign(game, { n: game.safe, x: landing(game.rows[game.safe]), way: 'up', hopped: 1 });
      for (const it of game.creatures) Object.assign(it, { ...it.home, was: it.home, awake: false });
    }
    return heard;
  }
  if (game.state === 'home') {
    if ((game.home += dt) < SHOWN.home) return heard;
    if (numberOf(game.level) === EACH) {
      game.state = 'won';
      return ['won'];
    }
    Object.assign(game, enter(game.level + 1), { state: 'ready', lives: Math.min(LIVES, game.lives + 1) });
    return ['next'];
  }
  if (game.state !== 'playing') return heard;
  game.since += dt;
  const fall = (how: How) => {
    lose(game, how);
    heard.push('lost');
    return heard;
  };
  for (let n = Math.max(0, game.n - 1); n < Math.min(game.rows.length, game.n + 6); n++) if (game.rows[n].kind === 'rail' && signalOf(game.rows[n], game.time) < dt) heard.push('train');
  if (game.slide && (game.slide.left -= dt) <= 0) {
    if (hop(game, game.slide.way, true) === 'hop') heard.push('slid');
  }
  const row = game.rows[game.n];
  if (row.kind === 'river') {
    if (!floats(game, row)) return fall('wet');
    game.x += paceOf(row, game.time) * dt;
    // Carried off the edge
    if (game.x < -0.6 || game.x > POND.w - 0.4) return fall('wet');
  } else if ((row.kind === 'road' || row.kind === 'rail') && isSolid(row, game.time) && thingsIn(row, game.time).some(t => game.x + 0.8 > t.x + 0.05 && game.x + 0.2 < t.x + t.long - 0.05)) return fall('hit');
  else if (row.kind === 'gate' && gateLeft(row, game.x, game.time) <= 0) return fall('squashed');
  else if (row.kind === 'laser' && isLit(row, game.x, game.time)) return fall('zapped');
  for (const it of game.creatures) {
    const near = game.n >= it.den[0] && game.n <= it.den[1];
    if (near && !it.awake) {
      it.wait = Math.min(0.8, it.every);
      heard.push('seen');
    }
    it.awake = near;
    if (!near) continue;
    if (it.n === game.n && Math.abs(it.x - game.x) < 0.6) return fall('caught');
    if ((it.wait -= dt) > 0) continue;
    it.wait += it.every;
    chase(game, it);
  }
  if (game.endless && game.n < game.cam - 0.6) return fall('behind');
  return heard;
};

// ---- Who can be hopped as, and where to
const levelsOf = (world: number) => Array.from({ length: EACH }, (_, i) => world * EACH + i + 1);
export const isDone = ({ frogger }: Pick<Disk, 'frogger'>, level: number) => !!frogger.done[level - 1];
/** Free, or bought */
export const isTheirs = ({ frogger }: Pick<Disk, 'frogger'>, world: number) => !WORLDS[world].sold || frogger.bought.includes(WORLDS[world].sold!.id);
/** The first of a world, one after a crossing that is done, or one done already */
export const isOpen = (disk: Pick<Disk, 'frogger'>, level: number) => isTheirs(disk, worldAt(level)) && (numberOf(level) === 1 || isDone(disk, level) || isDone(disk, level - 1));
/** The frog always, one more for each world finished, and those that were bought */
export const isWon = (disk: Pick<Disk, 'frogger'>, who: number) => HOPPERS[who].sold ? disk.frogger.bought.includes(HOPPERS[who].sold!.id) : !who || levelsOf(who - 1).every(level => isDone(disk, level));

const TUNES: readonly SoundName[] = ['goFrogger', 'snow', 'west', 'sea', 'dream', 'space', 'castle', 'wood', 'neon'];
const HOPS: Record<string, Way> = { ArrowUp: 'up', w: 'up', ArrowDown: 'down', s: 'down', ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right' };
const W = POND.w * CELL, H = POND.h * CELL;
/** The first screen, in dots from the top of the game: its plate, who hops between two arrows, and the two buttons */
const PLATE = { x: 33, y: 10, w: 172, h: 102 }, WHO = { y: 41, h: 28, before: 42, after: 170, w: 26 }, BUTTONS = { y: 118, w: 84, h: 17, endless: W / 2 + 4 }, MARKET = { x: PLATE.x, y: 139, w: PLATE.w, h: 17 };

export const createFrogger = ({ disk, play, finger, pick }: Host): Program => {
  const kept = disk.frogger, levels = createLevels(disk, 'frogger', W / 2 - 46, BAR + BUTTONS.y, pick, () => 'Worlds');
  let game = newFrogger(levels.begin()), wait = 0, toBeat = 0, banked = 0;
  /** Who is shown on the first screen, won yet or not; and who was won just now */
  let shown = isWon(disk, kept.who) ? kept.who : 0, prize: number | undefined;
  /** What `pick` opens: the Market, or the worlds */
  let shopping = false;
  const swipes = createSwipes(true);
  const theirs = () => WORLDS.map((_, world) => world).filter(world => isTheirs(disk, world));
  const endless = () => newEndless(Math.random, theirs());
  /** Theirs at once, even if the crossing is lost after */
  const bank = () => {
    if (game.got > banked) {
      play(game.got - banked >= GEM ? 'gem' : 'coin');
      kept.earned += game.got - banked;
    }
    banked = game.got;
  };
  const bestOf = () => (game.endless ? kept.far : disk.bests.frogger[worldAt(game.level)] ?? 0);
  const isBest = () => toBeat > 0 && game.score > toBeat;
  const begin = (next: FroggerGame) => {
    game = next;
    wait = banked = 0;
    prize = undefined;
    toBeat = bestOf();
  };
  const fresh = () => begin(game.endless ? endless() : newFrogger(levels.begin()));
  const keepScore = () => {
    if (game.endless) {
      kept.far = Math.max(kept.far, game.score);
      return;
    }
    const { best, bests: { frogger } } = disk, world = worldAt(game.level);
    while (frogger.length <= world) frogger.push(0);
    frogger[world] = Math.max(frogger[world], game.score);
    best.frogger = Math.max(best.frogger, game.score);
  };
  const lostSound = () => play(!game.lives ? (isBest() ? 'best' : 'over') : game.lost?.how === 'wet' ? 'splash' : game.lost?.how === 'caught' ? creatureOf(game.lost.world).voice : 'miss');
  const turnTo = (by: number) => {
    shown = (shown + by + HOPPERS.length) % HOPPERS.length;
    const won = isWon(disk, shown);
    if (won) kept.who = shown;
    play(won ? HOPPERS[shown].cheer : 'nope');
  };
  const setEndless = (on: boolean) => {
    begin(on ? endless() : newFrogger(levels.begin()));
    play('click');
  };
  const go = (way: Way) => {
    if (game.state === 'won') {
      // On to the next world, and round to the first
      const open = theirs(), world = open[(open.indexOf(worldAt(game.level)) + 1) % open.length];
      levels.startAt(world * EACH + 1);
      shown = kept.who;
      fresh();
      return;
    }
    if (game.state === 'over') {
      if (game.lost) return;
      // The same crossing again, not the whole world
      if (!game.endless) levels.startAt(game.level);
      fresh();
      return;
    }
    const first = game.state === 'waiting', came = hop(game, way);
    if (!came) return;
    keepScore();
    if (first) {
      shown = kept.who;
      play(TUNES[game.endless ? 0 : worldAt(game.level)]);
    } else if (came === 'hop') play(HOPPERS[kept.who].hop);
    else if (came === 'warp') play('warp');
    else if (came === 'bump') play('bump');
    else if (came === 'lost') lostSound();
    else {
      const world = worldAt(game.level), had = isWon(disk, world + 1);
      while (kept.done.length < game.level) kept.done.push(false);
      kept.done[game.level - 1] = true;
      if (!had && isWon(disk, world + 1)) prize = world + 1;
      play(HOPPERS[kept.who].cheer);
    }
    bank();
  };
  const shop = () => {
    shopping = true;
    pick();
  };
  /** A press on the first screen that is for something on it */
  const pressed = (x: number, y: number) => {
    if (levels.press(x, y)) return true;
    const dy = y - BAR;
    if (dy >= BUTTONS.y - 3 && dy < BUTTONS.y + BUTTONS.h + 3 && x >= BUTTONS.endless - 2 && x < BUTTONS.endless + BUTTONS.w + 3) setEndless(!game.endless);
    else if (dy >= MARKET.y - 2 && dy < MARKET.y + MARKET.h + 4 && x >= MARKET.x - 2 && x < MARKET.x + MARKET.w + 2) shop();
    else if (dy >= WHO.y - 5 && dy < WHO.y + WHO.h + 5 && x >= PLATE.x && x < PLATE.x + PLATE.w) turnTo(x < W / 2 ? -1 : 1);
    else return false;
    return true;
  };

  const goTo = (level: number) => {
    levels.startAt(level);
    begin(newFrogger(levels.begin()));
  };
  const wear = (who: number) => { shown = kept.who = who; };
  const market = () => {
    shopping = false;
    return createMarket({
      wide: W, high: H + BAR, kept,
      bought: ({ who }: Ware) => {
        play('buy');
        if (who !== undefined) wear(who);
      },
      chosen: ({ who, world }) => {
        if (world !== undefined) goTo(world * EACH + 1);
        else wear(who!);
      }
    });
  };

  const drawFirst = (pen: Pen) => {
    const { name, sold } = HOPPERS[shown], won = isWon(disk, shown), world = worldAt(game.level);
    pen.box(PLATE.x, PLATE.y, PLATE.w, PLATE.h, 'mist');
    pen.middle(game.endless ? 'Endless' : `${WORLDS[world].name} ${numberOf(game.level)}`, W / 2, PLATE.y + 6, 'black', true);
    pen.middle(game.endless ? (kept.far ? `Furthest ${kept.far}` : 'How far can you get?') : crossingOf(game.level).name, W / 2, PLATE.y + 18, 'purple');
    for (const [x, art] of [[WHO.before, ['...x', '..xx', '.xxx', 'xxxx', '.xxx', '..xx', '...x']], [WHO.after, ['x...', 'xx..', 'xxx.', 'xxxx', 'xxx.', 'xx..', 'x...']]] as const) {
      pen.box(x, WHO.y, WHO.w, WHO.h, 'mist');
      pen.sprite(art, x + 11, WHO.y + 11, { x: 'black' });
    }
    pen.box(W / 2 - 18, WHO.y - 2, 36, 32, won ? 'green' : 'silver', true);
    drawHopper(pen, shown, W / 2 - CELL, WHO.y, 'up', { gone: !won, big: true });
    pen.middle(won ? name : sold ? `${name}: ${sold.price} coins in the Market` : `Finish ${WORLDS[shown - 1].name} to win the ${name}`, W / 2, WHO.y + 35, won ? 'black' : 'slate', won);
    pen.middle(finger ? 'Tap to hop, swipe to turn' : 'Hop with the arrow keys', W / 2, WHO.y + 50, 'slate');
    pen.button('Endless', BUTTONS.endless, BUTTONS.y, BUTTONS.w, BUTTONS.h, game.endless);
    // Yellow when there is something in it to buy
    const mine = coinsOf(kept), left = Math.floor(W / 2 - (textWidth('Market', true) + 8 + coinsWide(mine)) / 2);
    pen.box(MARKET.x, MARKET.y, MARKET.w, MARKET.h, canAfford(kept) ? 'yellow' : 'mist');
    pen.text('Market', left, MARKET.y + 5, 'black', true);
    drawCoins(pen, mine, left + textWidth('Market', true) + 8, MARKET.y + 5);
  };
  const draw = (pen: Pen) => {
    const { rows, cam, time, lost, state } = game, first = Math.floor(cam), yOf = (n: number) => Math.round((POND.h - 1 - (n - cam)) * CELL);
    for (let n = first; n <= first + POND.h && n < rows.length; n++) {
      drawRow(pen, rows[n], n, yOf(n), time, () => {
        for (const coin of game.coins) {
          const x = coin.n === n ? xOf(coin, rows[n], time) : -9, art = artOf(coin.worth, time + coin.n * 0.3);
          if (inSight(x)) pen.sprite(art, Math.round(x * CELL + (CELL - art[0].length) / 2), Math.round(yOf(n) + (CELL - art.length) / 2), COIN_KEY);
        }
      });
    }
    const slid = (from: number, at: number, hopped: number, takes: number) => at + (from - at) * Math.max(0, 1 - hopped / takes);
    for (const it of game.creatures) {
      if (it.n < cam - 2 || it.n > cam + POND.h + 1) continue;
      const n = slid(it.was.n, it.n, it.hopped, 0.18), up = Math.sin(Math.min(1, it.hopped / 0.18) * Math.PI) * 3;
      drawCreature(pen, it.world, Math.round(slid(it.was.x, it.x, it.hopped, 0.18) * CELL), Math.round(yOf(n) - up), it.left, it.awake && state === 'playing');
    }
    if (lost) {
      const x = Math.round(lost.x * CELL), y = Math.min(H - CELL, yOf(lost.n));
      if (lost.how === 'wet') for (const r of [2, 5]) pen.frame(x + 7 - r, y + 7 - r, r * 2, r * 2, 'white');
      else pen.sprite(['x..xx..x', '.x.xx.x.', '..xxxx..', 'xxxxxxxx', '..xxxx..', '.x.xx.x.', 'x..xx..x'], x + 3, y + 3, { x: 'red' });
      const said = lost.how === 'wet' ? lostIn(lost.world) : lost.how === 'caught' ? creatureOf(lost.world).says : lost.how === 'behind' ? 'Too slow!' : lost.how === 'squashed' ? 'Clang!' : lost.how === 'zapped' ? 'Zzap!' : 'Ouch!';
      const middle = Math.min(W - 34, Math.max(34, x + 7)), top = Math.max(2, y - 15);
      pen.box(middle - 32, top, 64, 13, 'white');
      pen.middle(said, middle, top + 3, 'black', true);
    } else if (state !== 'over') {
      // It slides into the square, so the eye can follow, and jumps for joy when it is home
      const back = Math.max(0, 1 - game.hopped / 0.07) * CELL, { way } = game, joy = state === 'home' ? Math.abs(Math.sin(game.home * 9)) * 6 : 0;
      drawHopper(pen, kept.who, Math.round(game.x * CELL + (way === 'left' ? back : way === 'right' ? -back : 0)), Math.round(yOf(game.n) + (way === 'up' ? back : way === 'down' ? -back : 0) - joy), way);
    }
    if (game.popped) pen.text(`+${game.popped.worth}`, Math.round(game.popped.x * CELL) + 1, Math.round(yOf(game.popped.n) - 8 - game.popped.age * 14), 'yellow', true);
    if (state === 'playing' || state === 'ready') {
      const mine = coinsOf(kept), wide = coinsWide(mine) + 6;
      pen.rect(W - wide, 0, wide, 11, 'black');
      drawCoins(pen, mine, W - wide + 3, 2, 'white');
    }
    if (state === 'waiting') drawFirst(pen);
    else if (state === 'home') drawWords(pen, W / 2, 76, 'Made it!', `+${game.bonus} points`, `Coins: ${game.got} of ${game.worth}`);
    else if (state === 'ready') drawWords(pen, W / 2, 70, `${WORLDS[worldAt(game.level)].name} ${numberOf(game.level)}`, crossingOf(game.level).name, ...(numberOf(game.level) > 1 ? [`Points ×${pays(numberOf(game.level))}`] : []));
    else if (state === 'won') {
      const world = WORLDS[worldAt(game.level)].name, on = finger ? 'Tap to go on' : 'Space or a click to go on';
      if (prize === undefined) drawWords(pen, W / 2, 62, `${world} finished!`, `${game.score} points`, on);
      else {
        drawWords(pen, W / 2, 42, `${world} finished!`, `${game.score} points`, '', '', '', `You won the ${HOPPERS[prize].name}!`, on);
        drawHopper(pen, prize, W / 2 - CELL, 72, 'up', { big: true });
      }
    } else if (state === 'over' && !lost) drawWords(pen, W / 2, 70, isBest() ? 'New best!' : 'Game over', game.endless ? `${game.score} rows` : `${game.score} points`, finger ? 'Tap to play again' : 'Space or a click to play again');
  };
  return {
    width: W,
    height: H + BAR,
    fresh,
    worlds: () => (shopping ? market() : createWorldList({
      wide: W, high: H + BAR, each: EACH, things: 'crossings', at: game.level, picture: (pen, level) => drawSmall(pen, rowsOf(level), SMALL.w, SMALL.h),
      worlds: WORLDS.map(({ name, about }, world) => ({ name, about, scene: sceneOf(world), locked: !isTheirs(disk, world) })),
      isOpen: level => isOpen(disk, level),
      isDone: level => isDone(disk, level),
      title: level => `${numberOf(level)}. ${crossingOf(level).name}`,
      asks: level => (isTheirs(disk, worldAt(level)) ? `Finish crossing ${numberOf(level) - 1} first` : 'Buy it in the Market first'),
      note: () => '',
      best: world => (!isTheirs(disk, world) ? `${WORLDS[world].sold!.price} coins` : !isWon(disk, world + 1) ? `Wins the ${HOPPERS[world + 1].name}` : `Best ${short(disk.bests.frogger[world] ?? 0)}`),
      start: goTo
    })),
    loud: true,
    playing: () => game.state === 'playing' || game.state === 'ready' || game.state === 'home',
    pad: { ways: ['Left', 'Right', 'Up', 'Down'], acts: [{ label: 'Hop', key: ' ' }] },
    key: key => {
      const plain = key.length === 1 ? key.toLowerCase() : key;
      if (game.state === 'waiting') {
        if (plain === 'e') {
          setEndless(!game.endless);
          return;
        }
        if (plain === 'b') {
          shop();
          return;
        }
        if (plain === 'c') {
          turnTo(1);
          return;
        }
      }
      const way = HOPS[plain] ?? (key === ' ' || key === 'Enter' ? 'up' : undefined);
      if (way) go(way);
    },
    // As in Crossy Road (Alex): a tap is one hop on, and a swipe one hop that way,
    // however long it is. A click hops towards where it lands
    pointer: (kind, x, y) => {
      if (finger) {
        const swiped = swipes(kind, x, y);
        if (!swiped) return;
        if (swiped !== 'tap') go(swiped.x ? (swiped.x < 0 ? 'left' : 'right') : swiped.y < 0 ? 'up' : 'down');
        else if (game.state !== 'waiting' || !pressed(x, y)) go('up');
        return;
      }
      if (kind !== 'down' || (game.state === 'waiting' && pressed(x, y))) return;
      const dx = x / CELL - game.x - 0.5, dy = (y - BAR) / CELL - (POND.h - 1 - (game.n - game.cam)) - 0.5;
      go(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0.5 ? 'up' : 'down');
    },
    step: dt => {
      if (game.state === 'waiting' || game.state === 'won' || (game.state === 'over' && !game.lost)) return 'rest';
      if (game.state === 'ready' && (wait += dt) > 1.6) {
        wait = 0;
        game.state = 'playing';
        play('go');
      }
      const heard = stepFrogger(game, dt);
      bank();
      if (heard.length) keepScore();
      for (const what of heard) {
        if (what === 'lost') lostSound();
        else if (what === 'seen') play(creatureOf(game.rows[game.n].world).voice);
        else if (what === 'train') play('crossing');
        else if (what === 'slid') play('slide');
        else if (what === 'next') play('level');
        else play(isBest() ? 'best' : 'four');
      }
      return 'changed';
    },
    draw: pen => {
      const on = game.state !== 'waiting' && game.state !== 'over' && game.state !== 'won', left = rowsLeft(game);
      if (game.endless) drawBar(pen, W, { score: `Row ${game.score}`, said: '', unit: 'Best', level: kept.far });
      else drawBar(pen, W, { score: `Score ${game.score}`, said: on ? (left ? `${left} row${left === 1 ? '' : 's'}` : '') : `Best ${bestOf()}`, unit: WORLDS[worldAt(game.level)].name, level: numberOf(game.level), lives: game.lives });
      pen.within(0, BAR, W, H, draw);
      if (game.state === 'waiting') levels.draw(pen);
    }
  };
};
