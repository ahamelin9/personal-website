// The rules of Tunnel Hopper. Whoever is in it hops by themselves, on and on
// (Alex: "like a 3D Doodle Jump"), so all there is to do is to go round the
// tunnel, any way and at any moment, and to come down on something. Pure.
import { seeded, type Chance } from '../crossings';
import { scramble } from '../words/rules';
import type { Shooter } from './foes';
import type { Gift } from './people';
import { across, angleAt, around, roundTo, THEMES, type Theme } from './themes';
import { createTrack, CRACKED, FEET, hardAt, HOLE, paceAt, SPRING, type Track } from './track';

/** Seconds and height of a hop: off a tile, off a spring, and off a tile that breaks */
const HOPS = { tile: { long: 0.62, high: 0.42 }, spring: { long: 1.02, high: 0.9 }, cracked: { long: 0.4, high: 0.2 } };
/** `gift`: whose hop, and `theme`: where */
const hopOf = (off: keyof typeof HOPS, { long = 1, high = 1 }: Gift, { twist }: Theme) => ({ long: HOPS[off].long * long * (twist?.floats ?? 1), high: Math.min(1.05, HOPS[off].high * high * (twist?.floats ?? 1)) });
/** How far past the edge of a tile still holds: a landing that looks right should be (in tiles, and in rows) */
const KIND = { u: 0.28, row: 0.22 };
/** Tiles a second round the tunnel with a key held, and how quickly it gets there: less on ice. A finger goes as quick as it likes, nearly */
const TURN = { fast: 8, grip: 70, slip: 24, finger: 24, near: 20, slides: 9 };
/** What stands in the way: half its width in tiles, with whoever hops into it, and its height */
export const POST = { half: 0.36, body: 0.2, high: 0.62 };
/** Seconds: dazed after a hit, when another ends it, and safe for the first of them */
export const DAZED = 4;
const SAFE = 1.2;
/** Whoever shoots: rows ahead of you, seconds until its first shot, seconds a beam is there and half of a lane. A thrown thing goes on past you for a little */
/** Tiles beside you, past what would have hit: what goes by there, or under you as you go over it, is heard */
const CLOSE = 0.5;
export const FOE = { ahead: 9, comes: 1.5, fires: 0.32, half: 0.62, past: 0.3 };
/** What follows you stops doing so this long before it is there, or nobody could get away */
const LOCKS = 0.6;

export type How = 'fell' | 'bumped' | 'zapped';
export interface Foe { u: number; ahead: number; does: 'comes' | 'shoots' | 'goes'; since: number; /** How many shots it has taken */ taken: number; shots: Shot[] }
/** One lane of one shot: the lane, where it was thrown from, and the seconds since it was aimed */
export interface Shot { lane: number; from: number; time: number; aims: number; which: number; done?: true }
export interface TunnelGame {
  track: Track;
  /** What whoever hops does differently, and whether they have come back up already */
  gift: Gift;
  rose?: true;
  /** Rows along, tiles round, and tiles a second round */
  at: number;
  u: number;
  v: number;
  /** Tiles a finger has asked for that it hasn't gone yet */
  drag: number;
  hop: { t: number; long: number; high: number };
  /** The angle at the bottom of the screen, which follows the floor */
  roll: number;
  coins: number;
  dazed: number;
  safe: number;
  foe?: Foe;
  note?: { text: string; says?: string; left: number };
  lost?: { how: How; time: number };
  time: number;
  state: 'waiting' | 'playing' | 'over';
}
export type Heard = 'hop' | 'spring' | 'crack' | 'coin' | 'foe' | 'aim' | 'fire' | 'throw' | 'hit' | 'lost' | 'again' | 'theme' | 'near' | 'awake' | 'gone';

export const newTunnel = (chance: Chance = Math.random, themes?: readonly Theme[], gift: Gift = {}, first?: Theme): TunnelGame => {
  const track = createTrack(chance, themes, first), { theme } = track.tunnelAt(0);
  return { track, gift, at: 2.5, u: theme.per / 2, v: 0, drag: 0, hop: { t: 0, ...hopOf('tile', gift, theme) }, roll: 0, coins: 0, dazed: 0, safe: 0, time: 0, state: 'waiting' };
};
export const themeOf = (game: TunnelGame) => game.track.tunnelAt(Math.floor(game.at)).theme;
/** Rows a second, for whoever it is and where */
export const speedOf = (game: TunnelGame) => paceAt(game.at) * (game.gift.pace ?? 1) * (themeOf(game).twist?.quick ?? 1);
/** Where you are and what is different there */
/** Feet to go in a day's tunnel for its star, a whole theme, and the coins that go with it, once a day */
export const DAY = { far: 5000, coins: 25 };
/** One tunnel for the whole day, the same for everyone. It begins with another theme each day, so that all of them get their turn */
export const tunnelOf = (day: number) => newTunnel(seeded(scramble(`tunnel ${day}`)), undefined, {}, THEMES[day % THEMES.length]);
export const introduce = (game: TunnelGame) => {
  const { name, twist } = themeOf(game);
  game.note = { text: name, says: twist?.says, left: 2.4 };
};
export const feetOf = (game: TunnelGame) => Math.floor((game.at - 2.5) * FEET);
/** How high off the floor; under it once there was nothing there */
export const heightOf = ({ hop, lost }: TunnelGame) => {
  if (lost) return lost.how === 'fell' ? -2 * lost.time * lost.time - 0.3 * lost.time : 0.3 + lost.time * 0.5;
  const part = hop.t / hop.long;
  return hop.high * 4 * part * (1 - part);
};
export const halfOf = ({ half }: Shooter) => half ?? FOE.half;
/** Where what was thrown is: how much of the way it has come, and how far round. It always comes in down the lane that is marked */
export const thrownTo = ({ flies = 1, curves = 0, sways = 0 }: Shooter, theme: Theme, { lane, from, time, aims, which }: Shot) => {
  const part = (time - aims) / flies, left = Math.max(0, 1 - part);
  return { part, u: lane + (across(theme, lane, from) + curves * (which % 2 ? -1 : 1)) * left + Math.sin(part * Math.PI * 5) * sways * Math.min(left * 2, part * 3, 1) };
};
/** The row it is about to come down on */
export const landingOf = (game: TunnelGame) => game.at + speedOf(game) * (game.hop.long - game.hop.t);
/** And how far round, where the tunnel turns by itself */
export const comesRoundTo = (game: TunnelGame) => game.u + (themeOf(game).twist?.turns ?? 0) * (game.hop.long - game.hop.t);
/** The tile there is to land on: that one, or one it is only just beside */
export const tileAt = (track: Track, at: number, u: number, holds = KIND.u): { n: number; u: number } | undefined => {
  const all = around(track.tunnelAt(Math.floor(at)).theme);
  for (const dn of [0, KIND.row, -KIND.row]) for (const du of [0, holds, -holds]) {
    const n = Math.floor(at + dn), tile = ((Math.floor(u + du) % all) + all) % all;
    if (track.tunnelAt(n) === track.tunnelAt(Math.floor(at)) && track.rowAt(n).cells[tile] !== HOLE) return { n, u: tile };
  }
  return undefined;
};

/** The angle the view would like: flat on the side it is on, and over to the next one near its end */
const level = (theme: Theme, u: number) => {
  const side = Math.floor(u / theme.per), off = (u / theme.per - side) * 2 - 1, a = Math.PI / theme.sides;
  return side * 2 * a + a * (theme.sides > 8 ? off : off * Math.abs(off) ** 1.5);
};
const turnTo = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

/** `way`: how hard a key or the mouse turns, from -1 to 1 */
export const stepTunnel = (game: TunnelGame, dt: number, way: number): Heard[] => {
  const heard: Heard[] = [];
  if (game.state === 'waiting') return heard;
  const { track, hop, gift } = game;
  let theme = themeOf(game);
  const slips = theme.twist?.slips && !gift.grips;
  game.time += dt;
  if (game.note && (game.note.left -= dt) <= 0) game.note = undefined;
  const see = () => { game.roll += turnTo(game.roll, level(themeOf(game), game.u)) * Math.min(1, dt * 7); };
  if (game.lost) {
    game.lost.time += dt;
    game.at += speedOf(game) * dt * Math.max(0, 0.5 - game.lost.time * 0.5);
    see();
    return heard;
  }
  const lose = (how: How) => {
    game.lost = { how, time: 0 };
    game.state = 'over';
    game.foe = undefined;
    heard.push('lost');
  };
  /** The first only dazes: another while dazed ends it */
  const hit = (how: How) => {
    if (game.safe > 0) return;
    if (game.dazed > 0) {
      lose(how);
      return;
    }
    game.dazed = gift.dazed ?? DAZED;
    game.safe = SAFE;
    game.note = { text: how === 'zapped' ? theme.foe.hits : 'Ouch!', left: 1 };
    heard.push('hit');
  };
  if (game.dazed > 0 && game.dazed <= dt) heard.push('awake');
  game.dazed = Math.max(0, game.dazed - dt);
  game.safe = Math.max(0, game.safe - dt);

  // ---- Round
  if (way) game.drag = 0;
  if (game.drag) {
    const go = Math.max(-TURN.finger, Math.min(TURN.finger, game.drag * (slips ? TURN.slides : TURN.near)));
    const by = Math.abs(go * dt) > Math.abs(game.drag) ? game.drag : go * dt;
    game.drag = Math.abs(game.drag - by) < 0.01 ? 0 : game.drag - by;
    game.v = by / dt;
    game.u += by;
    if (!game.drag) game.v = 0;
  } else {
    const off = way * TURN.fast - game.v, most = (slips ? TURN.slip : TURN.grip) * dt;
    game.v += Math.sign(off) * Math.min(Math.abs(off), most);
    game.u += game.v * dt;
  }
  game.u += (theme.twist?.turns ?? 0) * dt;
  const wrapIn = (u: number) => ((u % around(theme)) + around(theme)) % around(theme);
  game.u = wrapIn(game.u);

  // ---- Along
  const before = game.at, tunnel = track.tunnelAt(Math.floor(before));
  game.at += speedOf(game) * dt;
  hop.t += dt;
  const high = heightOf(game);
  if (Math.floor(game.at) >= tunnel.to) {
    // The same place in the next, whatever its shape
    const angle = angleAt(theme, game.u);
    theme = themeOf(game);
    game.u = roundTo(theme, angle);
    game.foe = undefined;
    introduce(game);
    heard.push('theme');
  }
  for (let n = Math.floor(before + 0.5); n < Math.floor(game.at + 0.5); n++) {
    // The middle of row n is passed
    const row = track.rowAt(n);
    const post = Math.min(...row.posts.map(u => Math.abs(across(theme, game.u, u + 0.5))));
    if (high < POST.high && post < POST.half + POST.body) hit('bumped');
    else if (post < POST.half + POST.body + CLOSE) heard.push('near');
    const had = row.coins.length;
    row.coins = row.coins.filter(u => Math.abs(across(theme, game.u, u + 0.5)) > (gift.reach ?? 0.75));
    if (row.coins.length < had) {
      game.coins += had - row.coins.length;
      heard.push('coin');
    }
    if (track.rowAt(n).foe) {
      game.foe = { u: game.u, ahead: FOE.ahead + 16, does: 'comes', since: 0, taken: 0, shots: [] };
      game.note = { text: theme.foe.name, says: theme.foe.says, left: 1.8 };
      heard.push('foe');
    }
    if (game.lost) return heard;
  }

  // ---- Somebody who shoots
  const { foe } = game, { foe: who } = theme;
  if (foe) {
    foe.since += dt;
    if (foe.does === 'comes') {
      foe.ahead += (FOE.ahead - foe.ahead) * Math.min(1, dt * 5);
      if (foe.since > FOE.comes) Object.assign(foe, { does: 'shoots', since: who.every });
    } else if (foe.does === 'shoots') {
      if (foe.taken < who.shots.length && foe.since >= who.every) {
        for (const by of who.shots[foe.taken]) foe.shots.push({ lane: game.u + by, from: foe.u, time: 0, aims: who.aims - (who.beam ? hardAt(game.at) * 0.2 : 0), which: foe.taken });
        foe.taken++;
        foe.since = 0;
        heard.push('aim');
      } else if (foe.taken === who.shots.length && !foe.shots.length) {
        Object.assign(foe, { does: 'goes', since: 0 });
        heard.push('gone');
      }
    } else if ((foe.ahead += dt * 26) > FOE.ahead + 22) game.foe = undefined;
    for (const shot of foe.shots) {
      const was = shot.time, comes = shot.aims + (who.flies ?? 0);
      shot.time += dt;
      if (was < shot.aims && shot.time >= shot.aims && !heard.includes('fire') && !heard.includes('throw')) heard.push(who.beam ? 'fire' : 'throw');
      if (who.hunts && shot.time < comes - LOCKS) {
        const off = across(theme, shot.lane, game.u);
        shot.lane += Math.sign(off) * Math.min(Math.abs(off), who.hunts * dt);
      }
      // A beam hits for as long as it is there, and what is thrown as it goes by
      if (!shot.done && shot.time >= comes && (who.beam || was < comes) && Math.abs(across(theme, game.u, shot.lane)) < halfOf(who)) {
        shot.done = true;
        hit('zapped');
      } else if (!shot.done && !who.beam && was < comes && shot.time >= comes && Math.abs(across(theme, game.u, shot.lane)) < halfOf(who) + CLOSE * 2) heard.push('near');
      if (game.lost) return heard;
    }
    foe.shots = foe.shots.filter(s => s.time < s.aims + (who.beam ? FOE.fires : (who.flies ?? 0) + FOE.past));
    // It keeps over whoever it is after, but not while a beam is on its way
    if (foe.does !== 'goes' && !(who.beam && foe.shots.length)) foe.u = wrapIn(foe.u + across(theme, foe.u, game.u) * Math.min(1, dt * 6));
  }

  // ---- Down again
  if (hop.t >= hop.long) {
    const on = tileAt(track, game.at, game.u, gift.holds);
    if (!on && gift.again && !game.rose) {
      game.rose = true;
      Object.assign(hop, hopOf('spring', gift, theme), { t: 0 });
      game.note = { text: 'Back up!', left: 1 };
      heard.push('again');
    } else if (!on) lose('fell');
    else {
      const { cells } = track.rowAt(on.n), kind = cells[on.u], sort = kind === SPRING ? 'spring' : kind === CRACKED && !gift.light ? 'cracked' : 'tile';
      if (sort === 'cracked') cells[on.u] = HOLE;
      Object.assign(hop, hopOf(sort, gift, theme), { t: hop.t - hop.long });
      heard.push(sort === 'spring' ? 'spring' : sort === 'cracked' ? 'crack' : 'hop');
    }
  }
  see();
  return heard;
};
