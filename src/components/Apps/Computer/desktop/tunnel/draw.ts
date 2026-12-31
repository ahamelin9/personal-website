// Draws Tunnel Hopper. The tunnel itself is worked out dot by dot, the way
// demos of the time did it: each dot looks out from the eye at an angle, and a
// table made for each frame says how far away the wall is there. What stands in it
// is drawn over that, furthest first. It all goes into one picture of ink
// numbers, so a frame costs the same however much is in sight.
import { seeded } from '../crossings';
import type { Pen } from '../pen';
import type { Pose } from './people';
import { comesRoundTo, DAZED, halfOf, heightOf, landingOf, POST, thrownTo, tileAt, themeOf, type TunnelGame } from './play';
import { artOf, CLEAR, numberOf, type Art } from './art';
import { across, angleAt, around, farAt, roundTo, SKY, type Theme } from './themes';
import { CRACKED, HOLE, SPRING } from './track';

export const VIEW = { w: 238, h: 184 };
/** How strongly it is all drawn towards the middle, how far ahead whoever hops is, and the length of a row */
const LENS = 104, NEAR = 1.45, ROW = 0.62;
/** How far over the middle of the tunnel the eye is: from the middle, whoever hops would hide where they will land */
const OVER = 0.36;
/** Where it is too dark to see, and how thick a tile is */
const FAR = 15, THICK = 0.1;
const MIDDLE = { x: VIEW.w / 2, y: 80 };
/** Angles are kept as so many steps to the whole way round */
const STEPS = 2048, STEP = (Math.PI * 2) / STEPS;
/** The order in which dots of two inks are mixed, four by four */
const MIX = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(n => (n + 0.5) / 16);
const COUNT = VIEW.w * VIEW.h;

const angles = new Uint16Array(COUNT), depths = new Float32Array(COUNT);
for (let i = 0; i < COUNT; i++) {
  const x = (i % VIEW.w) + 0.5 - MIDDLE.x, y = Math.floor(i / VIEW.w) + 0.5 - MIDDLE.y;
  angles[i] = Math.round(Math.atan2(x, y) / STEP + STEPS) % STEPS;
  depths[i] = LENS / Math.max(1, Math.hypot(x, y));
}
/** A little darker on what is nearer the top */
const shades = Float32Array.from({ length: STEPS }, (_, i) => 0.3 - Math.cos(i * STEP) * 0.3);
/** What is worked out once for a theme: how many tiles round each angle is, and its inks */
interface Shape { round: Float32Array; tiles: number[][]; line: number[]; edge: number; sky: Uint8Array; /** How far there is to see, and how quickly it gets dark */ sees: number; dark: number }
const shapes = new Map<string, Shape>();
const shapeOf = (theme: Theme): Shape => {
  const had = shapes.get(theme.id);
  if (had) return had;
  const round = new Float32Array(STEPS), sky = new Uint8Array(SKY * SKY).fill(numberOf(theme.sky.ground));
  for (let i = 0; i < STEPS; i++) round[i] = roundTo(theme, i * STEP);
  theme.sky.paint((x, y, ink) => { if (x >= 0 && y >= 0 && x < SKY && y < SKY) sky[Math.round(y) * SKY + Math.round(x)] = numberOf(ink); }, seeded(theme.id.length * 31));
  const shape = { round, tiles: theme.tiles.map(t => t.map(numberOf)), line: theme.line.map(numberOf), edge: numberOf(theme.edge), sky, sees: theme.twist?.sees ?? FAR, dark: (0.27 * FAR) / (theme.twist?.sees ?? FAR) };
  shapes.set(theme.id, shape);
  return shape;
};

const COIN = artOf(['..kkkk..', '.kyyyyk.', 'kyywoyyk', 'kyywoyyk', 'kyywoyyk', 'kyywoyyk', '.kyyyyk.', '..kkkk..'], { k: 'black', y: 'yellow', w: 'white', o: 'orange' });
const EDGE_ON = artOf(['.kk.', 'kyok', 'kwok', 'kwok', 'kwok', 'kwok', 'kyok', '.kk.'], { k: 'black', y: 'yellow', w: 'white', o: 'orange' });

type Spot = { x: number; y: number };
/** From the eye, at each angle on the screen: how far the wall is, and how many tiles round */
interface Look { far: Float32Array; round: Float32Array }
const look = (theme: Theme, roll: number, { far, round }: Look) => {
  const { round: table } = shapeOf(theme), turns = Array.from({ length: theme.sides }, (_, i) => (i * Math.PI * 2) / theme.sides - roll), walls = turns.map(t => [Math.sin(t), Math.cos(t)]);
  for (let i = 0; i < STEPS; i++) {
    const dx = Math.sin(i * STEP), dy = Math.cos(i * STEP);
    let to = Infinity;
    for (const [nx, ny] of walls) {
      const facing = nx * dx + ny * dy;
      if (facing > 1e-4) to = Math.min(to, (theme.wide + ny * OVER) / facing);
    }
    far[i] = to;
    round[i] = table[(Math.round((Math.atan2(dx * to, dy * to - OVER) + roll) / STEP) + STEPS * 8) & (STEPS - 1)];
  }
};
const newLook = (): Look => ({ far: new Float32Array(STEPS), round: new Float32Array(STEPS) });
export const createView = () => {
  const marks = new Uint8Array(STEPS), blinks = new Uint8Array(STEPS), ends = new Float32Array(STEPS);
  const dots = new Uint8Array(COUNT), here = newLook(), ahead = newLook();
  const put = (x: number, y: number, ink: number) => { if (x >= 0 && y >= 0 && x < VIEW.w && y < VIEW.h) dots[y * VIEW.w + x] = ink; };
  /** A shape with four corners, none of them inward */
  const fill = (corners: readonly Spot[], ink: number, mix?: number) => {
    const ys = corners.map(c => c.y), top = Math.max(0, Math.ceil(Math.min(...ys) - 0.5)), foot = Math.min(VIEW.h - 1, Math.ceil(Math.max(...ys) - 0.5) - 1);
    for (let y = top; y <= foot; y++) {
      let from = Infinity, to = -Infinity;
      corners.forEach((a, i) => {
        const b = corners[(i + 1) % corners.length], at = y + 0.5;
        if (a.y === b.y || at < Math.min(a.y, b.y) || at > Math.max(a.y, b.y)) return;
        const x = a.x + ((b.x - a.x) * (at - a.y)) / (b.y - a.y);
        from = Math.min(from, x);
        to = Math.max(to, x);
      });
      const end = Math.min(VIEW.w - 1, Math.ceil(to - 0.5) - 1);
      for (let x = Math.max(0, Math.ceil(from - 0.5)); x <= end; x++) dots[y * VIEW.w + x] = mix !== undefined && (x + y) % 2 ? mix : ink;
    }
  };
  /** A small picture, turned and so many times its size, by its foot */
  const blit = ({ w, h, dots: art }: Art, foot: Spot, size: number, turn: number, squash = 1) => {
    const c = Math.cos(turn), s = Math.sin(turn), far = Math.ceil(Math.hypot(w, h) * size) + 1;
    const mx = Math.round(foot.x), my = Math.round(foot.y);
    for (let y = -far; y <= far; y++) for (let x = -far; x <= far; x++) {
      // Back from the screen to the picture, whose foot is in the middle of its last row
      const ax = Math.floor((x * c - y * s) / size + w / 2), ay = Math.floor((x * s + y * c) / (size * squash) + h);
      if (ax < 0 || ay < 0 || ax >= w || ay >= h) continue;
      const ink = art[ay * w + ax];
      if (ink !== CLEAR) put(mx + x, my + y, ink);
    }
  };

  /** `figure`: whoever hops, in whatever they wear */
  return (pen: Pen, game: TunnelGame, figure: (pose: Pose) => Art, x = 0, y = 0) => {
    const { track, at, roll, foe, lost, state } = game, n = Math.floor(at), theme = themeOf(game), shape = shapeOf(theme), all = around(theme);
    const tunnel = track.tunnelAt(n), eye = at - NEAR / ROW, first = Math.floor(eye), last = first + Math.ceil(FAR / ROW) + 1;
    // Behind whoever hops there may be the last tunnel still: drawn as this one, for the moment it lasts
    const next = last >= tunnel.to ? track.tunnelAt(tunnel.to).theme : theme, after = shapeOf(next), most = around(next);
    const grid = new Uint8Array((last - first + 2) * 24);
    for (let r = first; r <= last + 1; r++) {
      const { cells } = track.rowAt(Math.max(0, r));
      const of = r < tunnel.from ? undefined : cells;
      for (let u = 0; u < 24; u++) grid[(r - first) * 24 + u] = of ? of[u] ?? 1 : 1;
    }
    const down = !lost && state !== 'waiting' ? landingOf(game) : undefined;
    // On to the next tunnel it may come down in, it is only a moment until it is there
    const lands = comesRoundTo(game), shown = down !== undefined && down < tunnel.to ? { at: down, holds: !!tileAt(track, down, lands, game.gift.holds), size: 0.018 + 0.032 * (game.hop.t / game.hop.long) ** 1.5 } : undefined;
    const shade = numberOf(shown?.holds ? 'black' : 'red'), pale = numberOf('slate'), wide = (Math.PI * 2 * theme.wide) / all;
    const warn = numberOf('red'), hot = numberOf('yellow'), { foe: who } = theme;
    const spring = [numberOf('green'), numberOf('lime'), numberOf('yellow')], dark = numberOf('black'), doorway = numberOf('white'), rim = numberOf('silver');
    const cos = Math.cos(roll) * 0.82, sin = Math.sin(roll) * 0.82, drift = (at * 0.35) % SKY;

    look(theme, roll, here);
    const both = next !== theme && last >= tunnel.to;
    if (both) look(next, roll, ahead);

    // ---- The lanes about to be hit, brighter and brighter: at each angle, how far along, and how it looks
    marks.fill(0);
    for (const { lane, time, aims, done, ...shot } of foe?.shots ?? []) {
      const comes = aims + (who.flies ?? 0), half = halfOf(who), part = time / comes, fires = who.beam && time >= aims, to = who.beam ? 1 : 1 - Math.max(0, thrownTo(who, theme, { lane, time, aims, ...shot }).part);
      if (to <= 0 || (done && !fires)) continue;
      const looks = fires ? 4 : (part > 0.55 ? 2 : 1), blink = Math.floor(time * (part > 0.55 ? 14 : 8)) % 2;
      for (let a = 0; a < STEPS; a++) {
        const by = Math.abs(across(theme, lane, here.round[a]));
        if (by >= half) continue;
        const is = looks < 4 && by > half - 0.12 ? 3 : looks;
        if (is < marks[a]) continue;
        marks[a] = is;
        ends[a] = at + (foe?.ahead ?? 0) * to;
        blinks[a] = blink;
      }
    }

    // ---- The tunnel, dot by dot
    for (let i = 0, py = 0; py < VIEW.h; py++) for (let px = 0; px < VIEW.w; px++, i++) {
      const a = angles[i];
      let s = shape, sees = here, tiles = all, z = depths[i] * sees.far[a], r = eye + z / ROW, door = false;
      if (both && r >= tunnel.to) {
        s = after;
        sees = ahead;
        tiles = most;
        z = depths[i] * sees.far[a];
        r = eye + z / ROW;
        door = r < tunnel.to;
      }
      if (door) {
        // The wall round the way into the next, where the two aren't the same shape
        dots[i] = (px + py) & 1 ? rim : doorway;
        continue;
      }
      if (z > s.sees) {
        dots[i] = s.tiles[0][0];
        continue;
      }
      const row = Math.floor(r), u = sees.round[a], ui = Math.min(tiles - 1, u | 0), kind = grid[(row - first) * 24 + ui];
      let ink: number;
      if (kind === HOLE) {
        const back = eye + (depths[i] * (sees.far[a] + THICK)) / ROW, beyond = Math.floor(back);
        if (beyond > row && grid[(beyond - first) * 24 + ui] !== HOLE) ink = s.edge;
        else {
          const sx = px - MIDDLE.x, sy = py - MIDDLE.y;
          ink = s.sky[((Math.floor(sx * sin + sy * cos + SKY * 4.5)) & (SKY - 1)) * SKY + ((Math.floor(sx * cos - sy * sin + SKY * 4.5 + drift)) & (SKY - 1))];
        }
      } else {
        const fr = r - row, fu = u - ui, odd = (row + ui) & 1, mix = MIX[((py & 3) << 2) | (px & 3)];
        // Dark far away
        const light = 3.7 - z * s.dark - shades[a], lit = Math.max(0, Math.min(3, Math.floor(light + mix - 0.5)));
        ink = fr < 0.07 || fu < 0.05 ? s.line[lit] : s.tiles[odd][lit];
        if (kind === SPRING) {
          // Arrows, going up
          const v = fr * 3 + Math.abs(fu - 0.5) * 2;
          ink = fu > 0.1 && fu < 0.9 && fr > 0.08 && fr < 0.94 ? (z > 9 ? spring[0] : v % 1 < 0.45 ? spring[2] : spring[1]) : spring[0];
        } else if (kind === CRACKED && z < 9) {
          const jag = Math.abs(((fr * 4 + (ui % 3)) % 2) - 1) * 0.3 + 0.32;
          if (Math.abs(fu - jag) < 0.07 || (Math.abs(fr - 0.55) < 0.06 && fu > jag) || (Math.abs(fr - 0.3) < 0.06 && fu < jag)) ink = dark;
        }
      }
      if (s === shape && z < FAR - 2) {
        const mark = marks[a];
        if (mark && r > at - 1.5 && r < ends[a]) {
          if (mark > 2) ink = mark > 3 ? hot : warn;
          else if ((px + py + blinks[a]) % (mark > 1 ? 2 : 3) === 0) ink = warn;
        }
        // Its shadow, where it is about to land, and larger the nearer it is (Alex): every other dot, so that the tiles show through
        if (shown && (px + py) & 1 && Math.abs(r - shown.at) < 0.8 && ((r - shown.at) * ROW) ** 2 + (across(theme, lands, u) * wide) ** 2 < shown.size) ink = ink === shade ? pale : shade;
      }
      dots[i] = ink;
    }

    // ---- What is in it, furthest first
    const project = (angle: number, off: number, z: number): Spot => ({ x: MIDDLE.x + (off * LENS * Math.sin(angle - roll)) / z, y: MIDDLE.y + ((off * Math.cos(angle - roll) + OVER) * LENS) / z });
    const things: { z: number; draw: () => void }[] = [];
    for (let r = Math.max(tunnel.from, first + 1); r <= last; r++) {
      const beyond = r >= tunnel.to, is = beyond ? next : theme, { posts, coins } = track.rowAt(r), z = (r + 0.5 - eye) * ROW;
      if (z < 0.5 || z > (beyond ? after : shape).sees - 1) continue;
      for (const u of posts) things.push({ z, draw: () => {
        const { bands, top, taper } = is.post, dim = z > 9 ? numberOf(is.tiles[0][1]) : undefined, step = POST.high / bands.length;
        const corner = (side: number, high: number, depth: number) => {
          // Straight up from its own tile, so that it stands and doesn't lean
          const middle = angleAt(is, u + 0.5), far = farAt(is, middle) - high, half = POST.half * ((Math.PI * 2 * is.wide) / around(is)) * (1 - (taper * high) / POST.high) * side;
          return project(middle + Math.atan2(half, far), Math.hypot(half, far), depth);
        };
        const face = (from: number, to: number) => [corner(-1, from, z), corner(1, from, z), corner(1, to, z), corner(-1, to, z)];
        const thick = 0.24;
        fill([corner(-1, 0, z), corner(1, 0, z), corner(1, POST.high, z), corner(-1, POST.high, z)].map((c, i) => ({ x: c.x + (i % 3 ? 1.2 : -1.2) * (Math.cos(angleAt(is, u + 0.5) - roll) < 0 ? -1 : 1), y: c.y })), dark);
        bands.forEach((ink, i) => fill(face(i * step, (i + 1) * step), dim ?? numberOf(ink)));
        if (taper < 0.5) fill([corner(-1, POST.high, z), corner(1, POST.high, z), corner(1, POST.high, z + thick), corner(-1, POST.high, z + thick)], dim ?? numberOf(top));
      } });
      for (const u of coins) things.push({ z, draw: () => {
        const angle = angleAt(is, u + 0.5), size = Math.min(2, 1.9 / z);
        blit((game.time * 1.4 + r * 0.13) % 1 > 0.8 ? EDGE_ON : COIN, project(angle, farAt(is, angle) - 0.16, z), size, angle - roll);
      } });
    }
    const angle = angleAt(theme, game.u), high = heightOf(game), part = game.hop.t / game.hop.long;
    if (foe) {
      const z = (foe.ahead * ROW) + NEAR, away = angleAt(theme, foe.u), over = 0.34 + Math.sin(game.time * 4) * 0.03;
      if (z < FAR) things.push({ z, draw: () => blit(who.art, project(away, farAt(theme, away) - over, z), Math.min(2.2, 9 / z), away - roll) });
      for (const shot of foe.shots) {
        if (shot.time < shot.aims) continue;
        if (who.beam) things.push({ z: NEAR + 0.01, draw: () => {
          const beam = angleAt(theme, shot.lane), far = farAt(theme, beam), [edge, mix, middle, core] = who.beam!;
          for (const [half, ink, mixed] of [[0.15, edge, mix], [0.075, middle, undefined], [0.03, core, undefined]] as const) {
            const corner = (side: number, z: number) => project(beam + (side * half) / far, far - 0.3, z);
            fill([corner(-1, z), corner(1, z), corner(1, 0.2), corner(-1, 0.2)], numberOf(ink), mixed && numberOf(mixed));
          }
        } });
        const art = who.throws?.[shot.which % who.throws.length];
        if (!art) continue;
        const { part, u } = thrownTo(who, theme, shot), near = z + (NEAR - z) * part;
        if (near > 0.55) things.push({ z: near - 0.01, draw: () => {
          // By its middle, whichever way up it has turned
          const angle = angleAt(theme, u), size = ((who.size ?? 1) * 3.4) / near, turn = angle - roll + (who.spins ?? 0) * shot.time, middle = project(angle, farAt(theme, angle) - Math.max(0.24, (art.h * (who.size ?? 1) * 3.4) / LENS / 2), near);
          blit(art, { x: middle.x + (Math.sin(turn) * art.h * size) / 2, y: middle.y + (Math.cos(turn) * art.h * size) / 2 }, size, turn);
        } });
      }
    }
    if (!lost || lost.time < 1.1) things.push({ z: NEAR, draw: () => {
      const landed = !lost && (part < 0.1 || part > 0.95), art = figure(landed ? 'low' : lost || part > 0.5 ? 'down' : 'up');
      // It shows only now and then while nothing can hit it
      if (game.safe > 0 && Math.floor(game.safe * 12) % 2) return;
      // Left behind as it falls, but in sight: straight down it would be off the screen at once
      const deep = NEAR + (lost?.how === 'fell' ? lost.time * 1.7 : 0), foot = project(angle, farAt(theme, angle) - high - (lost && lost.how !== 'fell' ? 0.1 : 0), deep), size = (1.55 * NEAR) / deep;
      blit(art, foot, size, angle - roll + Math.max(-0.35, Math.min(0.35, game.v * -0.03)) + (lost ? lost.time * (lost.how === 'fell' ? 2 : 9) : 0));
      if (game.dazed > 0 || (lost && lost.how !== 'fell')) for (let i = 0; i < 3; i++) {
        // Stars round its head, fewer as it gets over it
        if (!lost && game.dazed < (DAZED / 3) * i) continue;
        const turn = game.time * 5 + (i * Math.PI * 2) / 3, head = project(angle, farAt(theme, angle) - high - 0.4, NEAR), x = Math.round(head.x + Math.cos(turn) * 15), y = Math.round(head.y + Math.sin(turn) * 5);
        for (const [dx, dy] of [[0, -1], [-1, 0], [0, 0], [1, 0], [0, 1]]) put(x + dx, y + dy, numberOf(dx || dy ? 'yellow' : 'white'));
      }
    } });
    things.sort((a, b) => b.z - a.z).forEach(t => t.draw());
    pen.picture(dots, VIEW.w, VIEW.h, x, y);
  };
};
