// The rules of Tunnel Hopper. Whoever is in it hops by themselves, on and on
// (Alex: "like a 3D Doodle Jump"), so all there is to do is to go round the
// tunnel, any way and at any moment, and to come down on something. Pure.
import type { Chance } from '../crossings';
import { across, angleAt, around, roundTo, type Theme } from './themes';
import { createTrack, CRACKED, FEET, hardAt, HOLE, paceAt, SPRING, STAYS, type Track } from './track';

/** Seconds and height of a hop: off a tile, off a spring, and off a tile that breaks */
const HOPS = { tile: { long: 0.62, high: 0.42 }, spring: { long: 1.02, high: 0.9 }, cracked: { long: 0.4, high: 0.2 } };
/** How far past the edge of a tile still holds: a landing that looks right should be (in tiles, and in rows) */
const KIND = { u: 0.28, row: 0.22 };
/** Tiles a second round the tunnel with a key held, and how quickly it gets there: less on ice. A finger goes as quick as it likes, nearly */
const TURN = { fast: 8, grip: 70, slip: 16, finger: 24, near: 20, slides: 7 };
/** What stands in the way: half its width in tiles, with whoever hops into it, and its height */
export const POST = { half: 0.36, body: 0.2, high: 0.62 };
/** Seconds: dazed after a hit, when another ends it, and safe for the first of them */
export const DAZED = 4;
const SAFE = 1.2;
/** A foe: rows ahead of you, and seconds it rests, aims and fires. Its aim is shown on the floor all along */
export const FOE = { ahead: 9, comes: 0.9, rests: 0.75, aims: 1.05, fires: 0.32, half: 0.62 };

export type How = 'fell' | 'bumped' | 'zapped';
export interface Foe { u: number; ahead: number; time: number; does: 'comes' | 'rests' | 'aims' | 'fires' | 'goes'; since: number; /** The lane it is aiming down */ lane: number; hit?: true }
export interface TunnelGame {
  track: Track;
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
  note?: { text: string; left: number };
  lost?: { how: How; time: number };
  time: number;
  state: 'waiting' | 'playing' | 'over';
}
export type Heard = 'hop' | 'spring' | 'crack' | 'coin' | 'foe' | 'aim' | 'fire' | 'hit' | 'lost' | 'theme';

export const newTunnel = (chance: Chance = Math.random, themes?: readonly Theme[]): TunnelGame => {
  const track = createTrack(chance, themes), { theme } = track.tunnelAt(0);
  return { track, at: 2.5, u: theme.per / 2, v: 0, drag: 0, hop: { t: 0, ...HOPS.tile }, roll: 0, coins: 0, dazed: 0, safe: 0, time: 0, state: 'waiting' };
};
export const themeOf = (game: TunnelGame) => game.track.tunnelAt(Math.floor(game.at)).theme;
export const feetOf = (game: TunnelGame) => Math.floor((game.at - 2.5) * FEET);
/** How high off the floor; under it once there was nothing there */
export const heightOf = ({ hop, lost }: TunnelGame) => {
  if (lost) return lost.how === 'fell' ? -2 * lost.time * lost.time - 0.3 * lost.time : 0.3 + lost.time * 0.5;
  const part = hop.t / hop.long;
  return hop.high * 4 * part * (1 - part);
};
/** The row it is about to come down on */
export const landingOf = ({ at, hop }: TunnelGame) => at + paceAt(at) * (hop.long - hop.t);
/** The tile there is to land on: that one, or one it is only just beside */
export const tileAt = (track: Track, at: number, u: number): { n: number; u: number } | undefined => {
  const all = around(track.tunnelAt(Math.floor(at)).theme);
  for (const dn of [0, KIND.row, -KIND.row]) for (const du of [0, KIND.u, -KIND.u]) {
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
  const { track, hop } = game;
  let theme = themeOf(game);
  game.time += dt;
  if (game.note && (game.note.left -= dt) <= 0) game.note = undefined;
  const see = () => { game.roll += turnTo(game.roll, level(themeOf(game), game.u)) * Math.min(1, dt * 7); };
  if (game.lost) {
    game.lost.time += dt;
    game.at += paceAt(game.at) * dt * Math.max(0, 0.5 - game.lost.time * 0.5);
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
    game.dazed = DAZED;
    game.safe = SAFE;
    game.note = { text: how === 'zapped' ? 'Zapped!' : 'Ouch!', left: 1 };
    heard.push('hit');
  };
  game.dazed = Math.max(0, game.dazed - dt);
  game.safe = Math.max(0, game.safe - dt);

  // ---- Round
  if (way) game.drag = 0;
  if (game.drag) {
    const go = Math.max(-TURN.finger, Math.min(TURN.finger, game.drag * (theme.slippery ? TURN.slides : TURN.near)));
    const by = Math.abs(go * dt) > Math.abs(game.drag) ? game.drag : go * dt;
    game.drag = Math.abs(game.drag - by) < 0.01 ? 0 : game.drag - by;
    game.v = by / dt;
    game.u += by;
    if (!game.drag) game.v = 0;
  } else {
    const off = way * TURN.fast - game.v, most = (theme.slippery ? TURN.slip : TURN.grip) * dt;
    game.v += Math.sign(off) * Math.min(Math.abs(off), most);
    game.u += game.v * dt;
  }
  const wrapIn = (u: number) => ((u % around(theme)) + around(theme)) % around(theme);
  game.u = wrapIn(game.u);

  // ---- Along
  const before = game.at, tunnel = track.tunnelAt(Math.floor(before));
  game.at += paceAt(game.at) * dt;
  hop.t += dt;
  const high = heightOf(game);
  if (Math.floor(game.at) >= tunnel.to) {
    // The same place in the next, whatever its shape
    const angle = angleAt(theme, game.u);
    theme = themeOf(game);
    game.u = roundTo(theme, angle);
    game.foe = undefined;
    game.note = { text: theme.name, left: 2.2 };
    heard.push('theme');
  }
  for (let n = Math.floor(before + 0.5); n < Math.floor(game.at + 0.5); n++) {
    // The middle of row n is passed
    const row = track.rowAt(n);
    if (high < POST.high && row.posts.some(u => Math.abs(across(theme, game.u, u + 0.5)) < POST.half + POST.body)) hit('bumped');
    const had = row.coins.length;
    row.coins = row.coins.filter(u => Math.abs(across(theme, game.u, u + 0.5)) > 0.75);
    if (row.coins.length < had) {
      game.coins += had - row.coins.length;
      heard.push('coin');
    }
    if (track.rowAt(n).foe) {
      game.foe = { u: game.u, ahead: FOE.ahead + 16, time: 0, does: 'comes', since: 0, lane: 0 };
      heard.push('foe');
    }
    if (game.lost) return heard;
  }

  // ---- Somebody who shoots
  const { foe } = game;
  if (foe) {
    const next = (does: Foe['does']) => Object.assign(foe, { does, since: 0 });
    foe.time += dt;
    foe.since += dt;
    if (foe.does === 'comes') {
      foe.ahead += (FOE.ahead - foe.ahead) * Math.min(1, dt * 5);
      if (foe.since > FOE.comes) next('rests');
    } else if (foe.does === 'rests') {
      if (foe.time > STAYS - 0.9) next('goes');
      else if (foe.since > FOE.rests) {
        next('aims');
        foe.lane = foe.u;
        heard.push('aim');
      }
    } else if (foe.does === 'aims') {
      if (foe.since > FOE.aims - hardAt(game.at) * 0.25) {
        next('fires');
        foe.hit = undefined;
        heard.push('fire');
      }
    } else if (foe.does === 'fires') {
      if (!foe.hit && Math.abs(across(theme, game.u, foe.lane)) < FOE.half) {
        foe.hit = true;
        hit('zapped');
      }
      if (foe.since > FOE.fires) next('rests');
    } else if ((foe.ahead += dt * 26) > FOE.ahead + 22) game.foe = undefined;
    // It keeps over whoever it is after, but for while it aims and fires
    if (foe.does === 'comes' || foe.does === 'rests') foe.u = wrapIn(foe.u + across(theme, foe.u, game.u) * Math.min(1, dt * 6));
    if (game.lost) return heard;
  }

  // ---- Down again
  if (hop.t >= hop.long) {
    const on = tileAt(track, game.at, game.u);
    if (!on) lose('fell');
    else {
      const { cells } = track.rowAt(on.n), kind = cells[on.u], sort = kind === SPRING ? 'spring' : kind === CRACKED ? 'cracked' : 'tile';
      if (kind === CRACKED) cells[on.u] = HOLE;
      Object.assign(hop, HOPS[sort], { t: hop.t - hop.long });
      heard.push(sort === 'spring' ? 'spring' : sort === 'cracked' ? 'crack' : 'hop');
    }
  }
  see();
  return heard;
};
