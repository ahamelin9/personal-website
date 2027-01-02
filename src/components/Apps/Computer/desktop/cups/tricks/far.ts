// Trick Shots, the places far from here, and then those out of this world (Alex,
// 2027-01-02): the northern lights, a reef, a space station, the Moon, a jungle
// where everything glows, and the edge of a black hole. Pure but for the pen.
import type { Ink, Pen } from '../../pen';
import { disc, line } from '../../shapes';
import { blend, chance, down, mix, mixed, rough, round, type Sheet } from '../paint';
import { block, ground, peak, pine, shadow } from './near';
import type { Stop } from './stop';
import { VIEW } from './view';

const { w: W, h: H } = VIEW;
const stars = (s: Sheet, many: number, to: number, seed = 0) => {
  for (let i = 0; i < many; i++) {
    const x = Math.floor(chance(i, seed) * W), y = Math.floor(chance(i, seed + 1) * to), kind = chance(i, seed + 2), ink = kind < 0.14 ? 'yellow' : kind < 0.24 ? 'sky' : 'white';
    s.dot(x, y, ink);
    if (kind > 0.94) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) s.dot(x + dx, y + dy, 'silver');
  }
};
/** Some of them, every now and then */
const twinkle = (pen: Pen, time: number, many: number, to: number, seed = 0) => {
  for (let i = 0; i < many; i++) if (Math.floor(time * 2 + chance(i, 5) * 9) % 5 === 0) pen.rect(Math.floor(chance(i, seed) * W), Math.floor(chance(i, seed + 1) * to), 1, 1, 'slate');
};
const earth = (s: Sheet, x: number, y: number, r: number) => {
  s.oval(x, y, r + 2, r + 2, (px, py) => (mixed(px, py, 0.5) ? 'sky' : undefined));
  s.oval(x, y, r, r, (px, py) => {
    const dx = (px - x) / r, dy = (py - y) / r, bulge = 1 / Math.sqrt(Math.max(0.12, 1 - dx * dx - dy * dy)), u = dx * bulge * 1.5 + 4, v = dy * bulge * 1.5 + 6, land = rough(u, v) > 0.54, cloud = rough(u * 1.7 + 20 + v, v * 3.2) > 0.6, dark = dx * 0.8 + dy * 0.6;
    if (dark > 0.62 || (dark > 0.4 && mixed(px, py, (dark - 0.4) * 4.5))) return mixed(px, py, 0.1) ? 'blue' : 'black';
    return cloud ? 'white' : land ? (rough(u * 3, v * 3) > 0.52 ? 'lime' : 'green') : mixed(px, py, 0.3 - dark * 0.3) ? 'sky' : 'blue';
  });
};

// ---- Under the northern lights
const north: Stop = {
  name: 'Northern Lights', says: 'Mittens off for this one', drink: 'brown', wind: 5, blows: 'Wind', air: { inks: ['white', 'white', 'mist'], many: 34, falls: 20, size: 2 },
  paint: s => {
    s.rect(0, 0, W, 112, down(0, 108, 'black', 'black', 'black', 'blue', 'teal'));
    stars(s, 110, 84, 3);
    for (const [x, top, wide] of [[30, 66, 54], [112, 74, 46], [176, 62, 58], [246, 70, 48]]) peak(s, x, top, 112, wide, 80, { light: 'sky', dark: 'blue', snow: 'mist', shade: 'blue' }, x);
    for (let i = 0; i < 46; i++) pine(s, i * 6 + chance(i, 8) * 5, 113 + chance(i, 2) * 4, 12 + chance(i, 5) * 13, i % 4 ? 'black' : 'teal', i % 3 ? undefined : 'sky');
    // The lake, frozen, with all of it in there again
    s.rect(0, 112, W, 34, (x, y) => { const t = (y - 112) / 34, glow = Math.sin(x / 19 + Math.sin(y / 3) * 0.5) * 0.5 + 0.5; return Math.sin(y * 1.9 + x / 40) > 0.94 ? 'white' : mixed(x, y, glow * 0.75 * (1 - t * 0.5)) ? (x % 90 < 52 ? 'green' : 'teal') : mixed(x, y, 0.3) ? 'sky' : 'blue'; });
    for (const [x, y, dx, dy] of [[90, 120, 40, 6], [130, 126, 22, -9], [112, 123, -9, 14], [30, 128, 34, -5]]) s.line(x, y, x + dx, y + dy, 'white');
    // Snow, blue in its hollows
    s.ridge(x => 136 + Math.sin(x / 31 + 1) * 6 + rough(x / 14) * 4 - (x < 76 ? 10 : 0) * Math.min(1, (76 - x) / 30), H, (x, y, deep) => (deep < 2 ? 'white' : mixed(x, y, Math.max(0, rough(x / 32 + 3, y / 9) - 0.34) * 1.9) ? 'sky' : mixed(x, y, 0.08) ? 'mist' : 'white'));
    // A cabin with somebody home
    shadow(s, 218, 148, 46, 6, 'blue', 0.6);
    s.rect(182, 92, 62, 54, (x, y) => (y % 8 === 0 ? 'black' : y % 8 === 1 ? 'orange' : mixed(x, y, 0.22) ? 'black' : 'brown')); for (let y = 96; y < 146; y += 8) for (const x of [182, 243]) { s.oval(x, y, 4, 4, 'black'); s.oval(x, y, 3, 3, 'orange'); }
    s.rect(230, 52, 11, 24, 'slate'); s.rect(228, 50, 15, 4, 'white');
    s.poly([[172, 94], [212, 62], [254, 94]], 'black'); s.poly([[174, 91], [212, 59], [252, 91], [246, 93], [212, 68], [180, 93]], 'white'); s.poly([[188, 92], [212, 72], [238, 92]], 'brown');
    s.rect(190, 104, 20, 18, 'black'); s.rect(192, 106, 16, 14, 'yellow'); s.rect(199, 106, 1, 14, 'black'); s.rect(192, 112, 16, 1, 'black'); s.rect(188, 121, 24, 3, 'white'); s.rect(219, 106, 17, 40, 'black'); s.rect(221, 108, 13, 38, 'red'); s.rect(231, 126, 2, 3, 'yellow'); s.oval(227, 115, 4, 4, 'green'); s.oval(227, 115, 2, 2, 'red');
    // A house of snow, a stump, and a friend without a hat
    shadow(s, 46, 160, 48, 6, 'blue', 0.6);
    s.ridge(x => 158 - 43 * Math.sqrt(Math.max(0, 1 - ((x - 44) / 42) ** 2)), 159, (x, y) => { const r = Math.round((158 - y) / 9), brick = (x + (r % 2) * 8 + Math.round((x - 44) * (158 - y) * 0.004)) % 16 === 0 || (158 - y) % 9 === 0; return brick ? 'sky' : x > 66 && mixed(x, y, 0.5) ? 'sky' : 'white'; }, 2, 87);
    s.oval(58, 148, 17, 19, 'sky'); s.oval(58, 149, 14, 17, 'mist'); s.oval(58, 151, 11, 15, 'black'); s.rect(40, 159, 38, 12, (x, y) => (mixed(x, y, 0.3) ? 'sky' : 'white'));
    shadow(s, 124, 161, 22, 4, 'blue', 0.6); s.oval(122, 148, 17, 14, 'silver'); s.oval(122, 148, 16, 13, round(122, 148, 16, ['white', 'white', 'mist', 'sky'])); s.oval(122, 129, 12, 11, 'silver'); s.oval(122, 129, 11, 10, round(122, 129, 11, ['white', 'white', 'mist', 'sky'])); s.rect(117, 126, 2, 3, 'black'); s.rect(125, 126, 2, 3, 'black'); s.poly([[122, 129], [122, 133], [113, 132]], 'orange'); for (const [x, y] of [[117, 135], [121, 136], [125, 135]]) s.dot(x, y, 'black'); s.rect(111, 137, 23, 4, 'red'); s.rect(129, 140, 5, 11, 'red'); s.rect(129, 148, 5, 1, 'white'); s.line(138, 146, 150, 136, 'brown', 2); s.line(107, 146, 95, 139, 'brown', 2);
    shadow(s, 172, 172, 20, 4, 'blue', 0.6); s.rect(158, 156, 28, 15, (x, y) => (x % 5 === 0 ? 'black' : mixed(x, y, 0.3) ? 'orange' : 'brown')); s.oval(172, 156, 14, 4, 'black'); s.oval(172, 156, 13, 3, 'yellow'); s.oval(172, 156, 8, 2, 'orange'); s.oval(172, 156, 5, 1, 'yellow');
  },
  live: (pen, time) => {
    twinkle(pen, time, 110, 60, 3);
    // Curtains of light, each its own way
    for (const [base, ink, edge, quick, n] of [[34, 'purple', 'pink', 0.5, 0], [46, 'teal', 'green', 0.7, 2.2], [56, 'green', 'lime', 0.9, 4.1]] as const) for (let x = 0; x < W; x += 3) {
      const a = x / 27 + n + time * quick * 0.5, y = base + Math.sin(a) * 9 + Math.sin(a * 2.3 + time * 0.4) * 5, strong = Math.sin(x / 13 + n * 3 - time * quick) * 0.5 + Math.sin(x / 41 + time * 0.3 + n) * 0.5, high = 15 + strong * 17;
      if (high < 5) continue;
      pen.rect(x, Math.round(y), 2, 2, edge);
      for (let d = 3; d < high; d += d < high * 0.5 ? 2 : 4) pen.rect(x + ((d >> 1) % 2), Math.round(y - d), d < high * 0.4 ? 2 : 1, 1, ink);
    }
    for (let i = 0; i < 6; i++) { const t = (time * 0.28 + i / 6) % 1; disc(pen, 236 + Math.sin(t * 5 + i) * 4 + t * 9, 48 - t * 34, 2 + t * 4, t > 0.6 ? 'slate' : 'silver'); }
  },
  spots: [{ x: 44, y: 116, s: 1.15, wide: 16 }, { x: 122, y: 121, s: 1.2, wide: 9 }, { x: 172, y: 157, s: 1.45, wide: 13 }, { x: 212, y: 63, s: 1, wide: 9 }, { x: 236, y: 54, s: 1, wide: 7 }, { x: 98, y: 166, s: 1.45 }],
  ride: {
    name: 'A sled, and who pulls it', x: 126, y: 129, s: 1.1, by: 52, every: 6.6, bobs: 1,
    draw: (pen, x, y, way, time) => {
      const go = Math.sin(time * 13) * 4, f = (dx: number) => x + dx * way, dog = (dx: number) => { const at = f(dx); for (const [leg, d] of [[-7, go], [-5, -go], [5, go], [7, -go]]) line(pen, at + leg * way, y + 5, at + leg * way + d, y + 12, 'black'); pen.rect(at - 9, y - 3, 18, 9, 'black'); pen.rect(at - 8, y - 2, 16, 4, 'slate'); pen.rect(at - 8, y + 2, 16, 3, 'white'); disc(pen, at + 10 * way, y - 5, 5, 'black'); disc(pen, at + 10 * way, y - 5, 4, 'slate'); pen.rect(way > 0 ? at + 11 : at - 15, y - 5, 4, 3, 'white'); pen.rect(at + 15 * way, y - 5, 1, 1, 'black'); pen.rect(at + 11 * way, y - 7, 1, 1, 'sky'); pen.rect(at + 7 * way, y - 12, 2, 4, 'black'); pen.rect(at + 11 * way, y - 12, 2, 4, 'black'); disc(pen, at - 10 * way, y - 6, 3, 'black'); disc(pen, at - 10 * way, y - 6, 2, 'white'); };
      line(pen, f(18), y + 2, f(34), y, 'red');
      dog(44);
      pen.rect(x - 21, y - 1, 42, 5, 'black'); pen.rect(x - 20, y, 40, 3, 'orange'); pen.rect(x - 20, y, 40, 1, 'yellow');
      for (const dx of [-13, 0, 13]) pen.rect(x + dx, y + 4, 2, 7, 'brown');
      pen.rect(x - 22, y + 10, 44, 2, 'black'); line(pen, f(21), y + 10, f(25), y + 4, 'black');
      for (let i = 0; i < 6; i++) pen.rect(Math.round(f(-23 - ((time * 40 + i * 5) % 18))), y + 9 - ((i * 7 + Math.floor(time * 12)) % 7), 2, 2, 'white');
    }
  }
};

// ---- The reef
const fan = (s: Sheet, x: number, y: number, size: number, ink: Ink, shade: Ink) => {
  const grow = (x0: number, y0: number, a: number, long: number, n: number) => {
    const x1 = x0 + Math.cos(a) * long, y1 = y0 + Math.sin(a) * long;
    s.line(x0, y0, x1, y1, n > 2 ? shade : ink, Math.max(1, n));
    if (n > 0) for (const d of [-0.42, 0.05, 0.46]) grow(x1, y1, a + d * (1 + chance(x1, n) * 0.4), long * 0.72, n - 1);
  };
  grow(x, y, -Math.PI / 2, size, 4);
};
const reef: Stop = {
  name: 'Coral Reef', says: 'Hold your breath and throw', drink: 'yellow', wind: 6, blows: 'Current', weighs: 0.5, air: { inks: ['white', 'sky'], many: 12, falls: -22, size: 2 },
  paint: s => {
    s.rect(0, 0, W, 130, down(-4, 124, 'white', 'sky', 'sky', 'teal', 'blue', 'blue'));
    // The light comes down in beams
    for (const [x, w, lean] of [[30, 16, 34], [88, 24, 20], [150, 15, -6], [206, 26, -30]]) s.poly([[x, 0], [x + w, 0], [x + w * 1.8 + lean, 128], [x + lean - w * 0.5, 128]], (px, py) => (mixed(px, py, 0.5 - py / 300) ? 'sky' : undefined));
    for (let y = 0; y < 9; y++) s.rect(0, y, W, 1, (x, py) => (Math.sin(x / 9 + py * 1.7) + Math.sin(x / 5 - py) > 0.7 ? 'white' : undefined));
    // Cliffs, far and nearer, and a ship that came too close
    s.ridge(x => 70 + rough(x / 28, 5) * 46 + Math.abs(x - 140) * -0.12, 130, (x, y) => (mixed(x, y, 0.55) ? 'purple' : 'blue'));
    s.poly([[92, 82], [180, 62], [190, 74], [184, 112], [110, 118], [98, 104]], mix('black', 'brown', 0.45)); for (let i = 0; i < 4; i++) s.line(96 + i * 3, 90 + i * 8, 188 - i, 74 + i * 9, 'black'); s.line(92, 82, 180, 62, 'brown', 3); for (let i = 0; i < 4; i++) { s.oval(118 + i * 18, 94 - i * 3, 4, 4, 'black'); s.oval(118 + i * 18, 94 - i * 3, 3, 3, 'teal'); }
    s.line(140, 72, 126, 22, 'black', 4); s.line(140, 72, 126, 22, 'brown', 2); s.line(112, 42, 148, 32, 'brown', 2); s.poly([[116, 42], [130, 38], [133, 58], [126, 52], [121, 62]], (x, y) => (mixed(x, y, 0.4) ? 'silver' : 'mist'));
    // Sand in ripples
    ground(s, 118, (x, z, _, px, py) => { const wave = Math.sin(z / 5 + rough(x / 30, z / 40) * 9); return wave > 0.82 ? 'orange' : mixed(px, py, Math.max(0, 0.72 - (py - 118) / 50)) ? 'teal' : mixed(px, py, wave > 0.3 ? 0.3 : 0.1) ? 'orange' : 'yellow'; });
    s.ridge(x => 112 + rough(x / 11, 2) * 16 + Math.min(18, Math.abs(Math.abs(x - 128) - 128) * -0.1 + 10), 134, (x, y, deep) => (deep < 2 ? 'pink' : rough(x / 4, y / 4) > 0.58 ? 'purple' : mixed(x, y, 0.4) ? 'black' : 'purple'), 0, 92);
    s.ridge(x => 104 + rough(x / 9, 7) * 18, 140, (x, y, deep) => (deep < 2 ? 'orange' : rough(x / 4, y / 4) > 0.58 ? 'red' : mixed(x, y, 0.4) ? 'black' : 'brown'), 200);
    fan(s, 20, 122, 18, 'pink', 'red'); fan(s, 74, 126, 11, 'orange', 'red'); fan(s, 238, 116, 19, 'yellow', 'orange'); fan(s, 204, 122, 10, 'pink', 'purple');
    for (const [x, high, ink] of [[44, 34, 'lime'], [50, 46, 'green'], [56, 28, 'lime'], [216, 40, 'green'], [222, 26, 'lime']] as const) for (let i = 0; i < high; i++) s.rect(x + Math.sin(i / 6 + x) * 3, 128 - i, 3, 1, i % 5 ? ink : 'teal');
    // A brain of coral, a clam, a jar, and a chest left open
    shadow(s, 48, 170, 36, 6, 'brown', 0.6); s.ridge(x => 168 - 34 * Math.sqrt(Math.max(0, 1 - ((x - 46) / 32) ** 2)), 169, (x, y) => { const d = Math.hypot((x - 36) / 32, (y - 144) / 30), a = Math.sin(x / 2.1 + Math.sin(y / 3.1 + x / 11) * 2.4) > 0.25; return d > 1.05 ? (a ? 'purple' : 'red') : a ? 'red' : mixed(x, y, 0.5 - d * 0.4) ? 'white' : 'pink'; }, 14, 79); s.rect(36, 134, 22, 2, 'pink');
    shadow(s, 206, 164, 42, 6, 'brown', 0.6); s.rect(172, 134, 62, 28, 'black'); s.rect(173, 135, 60, 26, (x, y) => (y % 9 === 0 ? 'black' : mixed(x, y, 0.25) ? 'orange' : 'brown')); s.poly([[172, 128], [166, 110], [226, 104], [234, 128]], 'black'); s.poly([[174, 127], [168, 112], [225, 106], [232, 127]], mix('brown', 'black', 0.3)); s.rect(172, 126, 62, 9, 'black');
    for (let i = 0; i < 44; i++) s.oval(176 + chance(i) * 54, 131 - chance(i, 1) * 6 * (1 - Math.abs(chance(i) - 0.5)), 2.4, 1.6, i % 5 ? (i % 2 ? 'yellow' : 'orange') : 'white'); s.oval(196, 126, 3, 3, 'red'); s.oval(213, 127, 3, 3, 'lime'); for (const x of [178, 226]) s.rect(x, 134, 4, 27, 'yellow'); s.rect(199, 138, 9, 10, 'yellow'); s.rect(202, 141, 3, 4, 'black');
    shadow(s, 124, 174, 26, 4, 'brown', 0.6); s.ridge(x => 158 + Math.abs(Math.sin((x - 100) / 7.6)) * -4 + Math.abs(x - 124) * 0.16, 172, (x, y, deep) => (deep < 2 ? 'white' : Math.abs(Math.sin((x - 100) / 7.6)) < 0.22 ? 'purple' : mixed(x, y, deep / 22) ? 'purple' : 'sky'), 101, 148);
    for (const [x, y, ink] of [[92, 186, 'red'], [176, 184, 'orange']] as const) for (let a = 0; a < 5; a++) s.line(x, y, x + Math.cos(a * 1.257 - 1.57) * 8, y + Math.sin(a * 1.257 - 1.57) * 5, ink, 3);
  },
  live: (pen, time) => {
    const fish = (x: number, y: number, k: number, way: number, ink: Ink, mark: Ink) => { const tail = Math.round(Math.sin(time * 9 + x) * k * 0.3); disc(pen, x, y, k, ink); disc(pen, x - way * k * 0.8, y, k * 0.75, ink); for (let i = 0; i < k; i++) pen.rect(Math.round(x - way * (k * 1.3 + i * 0.7)), Math.round(y - i * 0.7 + tail), 1, Math.round(i * 1.4) + 1, ink); pen.rect(Math.round(x - way * k * 0.3), Math.round(y - k * 0.8), Math.max(1, Math.round(k / 3)), Math.round(k * 1.6), mark); pen.rect(Math.round(x + way * k * 0.55), Math.round(y - k * 0.3), 1, 1, 'black'); };
    for (let i = 0; i < 9; i++) fish(((time * 14 + i * 9 + (i % 3) * 5) % 330) - 30, 50 + (i % 3) * 8 + Math.sin(time + i) * 3, 2.5, 1, 'yellow', 'blue');
    for (let i = 0; i < 3; i++) fish(280 - ((time * 10 + i * 24) % 330), 88 + Math.sin(time * 1.2 + i * 2) * 5 + i * 4, 5, -1, 'orange', 'white');
    // Somebody lives in there
    for (let i = 0; i < 9; i++) { const lean = Math.sin(time * 1.4 + i * 0.5) * 4; for (let d = 0; d < 11; d++) pen.rect(Math.round(146 + i * 3 + (lean * d * d) / 110), 131 - d, 2, 1, d > 8 ? 'white' : i % 2 ? 'pink' : 'purple'); }
  },
  spots: [{ x: 46, y: 136, s: 1.25, wide: 17 }, { x: 214, y: 109, s: 1.15, wide: 22 }, { x: 124, y: 159, s: 1.4, wide: 18 }, { x: 152, y: 69, s: 0.9, wide: 24 }, { x: 156, y: 156, s: 1.3 }, { x: 88, y: 150, s: 1.21 }],
  ride: {
    name: 'A sea turtle', x: 126, y: 92, s: 1.15, by: 62, every: 8, bobs: 6,
    draw: (pen, x, y, way, time) => {
      const stroke = Math.sin(time * 2.4), f = (dx: number) => x + dx * way;
      for (const [dx, long, k] of [[11, 17, 1], [-13, 9, 0.6]]) for (let i = 0; i < long; i++) { const px = f(dx - i * 0.5), py = y + 9 + i * (0.35 + stroke * 0.75 * k); pen.rect(Math.round(px) - 3, Math.round(py), 6, 3, 'black'); pen.rect(Math.round(px) - 2, Math.round(py), 4, 2, i % 3 ? 'lime' : 'green'); }
      disc(pen, f(26), y + 4, 6, 'black'); disc(pen, f(26), y + 4, 5, 'lime'); pen.rect(f(28), y + 2, 2, 2, 'black'); pen.rect(Math.min(f(27), f(30)), y + 7, 4, 1, 'green');
      for (let i = 0; i < 14; i++) { const half = Math.round(22 * Math.sqrt(1 - ((i - 13) / 14.5) ** 2)); pen.rect(x - half - 1, y - 1 + i, half * 2 + 2, 1, 'black'); pen.rect(x - half, y - 1 + i, half * 2, 1, i < 2 ? 'orange' : 'brown'); }
      pen.rect(x - 20, y + 12, 40, 3, 'yellow'); pen.rect(x - 18, y + 15, 36, 1, 'black');
      for (const dx of [-12, 0, 12]) { pen.rect(x + dx - 4, y + 3, 8, 6, 'orange'); pen.rect(x + dx - 3, y + 4, 6, 4, 'green'); }
    }
  }
};

// ---- The station
const station: Stop = {
  name: 'Space Station', says: 'Everything falls more slowly', drink: 'lime', wind: 3, blows: 'Air vent', wall: 126, weighs: 0.45,
  paint: s => {
    // Panels all round, bending away
    s.rect(0, 0, W, 127, (x, y) => blend(['silver', 'mist', 'white', 'mist', 'silver'], 0.5 + Math.sin(((x - 128) / 128) * 1.3) * 0.5, x, y));
    s.rect(0, 0, W, 14, 'slate'); for (let i = 0; i < 5; i++) { s.rect(14 + i * 50, 4, 30, 6, 'black'); s.rect(15 + i * 50, 5, 28, 4, 'white'); }
    s.rect(0, 14, W, 2, 'black');
    // The window, and everybody you know
    s.oval(128, 62, 57, 47, 'slate'); s.oval(128, 62, 55, 45, 'mist'); s.oval(128, 62, 50, 40, 'black');
    const inside = s.small(W, H); stars(s, 260, 110, 9); earth(s, 146, 96, 44);
    for (let i = 0; i < inside.length; i++) { const x = i % W, y = Math.floor(i / W); if (((x + 0.5 - 128) / 50) ** 2 + ((y + 0.5 - 62) / 40) ** 2 >= 1) s.dots[i] = inside[i]; }
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; s.oval(128 + Math.cos(a) * 53, 62 + Math.sin(a) * 43, 1.6, 1.6, 'slate'); }
    s.line(128, 22, 128, 102, 'silver', 3); s.line(78, 62, 178, 62, 'silver', 3); s.line(129, 22, 129, 102, 'slate'); s.line(78, 63, 178, 63, 'slate');
    // To the left a rack of things not to touch, to the right a garden
    s.rect(4, 22, 58, 96, 'black'); s.rect(5, 23, 56, 94, 'slate'); for (const y of [26, 48, 70]) { s.rect(8, y, 50, 19, 'black'); s.rect(9, y + 1, 48, 17, 'silver'); }
    s.rect(12, 30, 22, 12, 'black'); s.rect(13, 31, 20, 10, 'teal'); for (let i = 0; i < 20; i++) s.dot(13 + i, 36 + Math.round(Math.sin(i * 0.9) * (i > 7 && i < 13 ? 4 : 1)), 'lime'); for (let i = 0; i < 12; i++) s.rect(38 + (i % 4) * 4.5, 31 + Math.floor(i / 4) * 4, 3, 2, (['red', 'yellow', 'lime', 'mist'] as const)[(i * 7) % 4]);
    for (let i = 0; i < 4; i++) { s.oval(17 + i * 11, 57, 4, 4, 'black'); s.oval(17 + i * 11, 57, 3, 3, 'white'); s.line(17 + i * 11, 57, 19 + i * 11, 55 + (i % 3), 'red'); } for (let i = 0; i < 9; i++) s.rect(12 + i * 5, 73 + (i % 3) * 3, 3, 8 - (i % 3) * 2, i % 2 ? 'slate' : 'red');
    s.rect(8, 92, 50, 22, 'mist'); s.text('NO SPILLS', 10, 95, 'red'); s.text('PLEASE', 20, 104, 'black');
    s.rect(196, 24, 56, 92, 'black'); s.rect(197, 25, 54, 90, mix('purple', 'pink', 0.35)); for (const y of [50, 82, 113]) { s.rect(197, y, 54, 4, 'silver'); s.rect(197, y, 54, 1, 'white'); } s.rect(200, 26, 48, 2, 'white');
    for (const [y, ink] of [[50, 'lime'], [82, 'green'], [113, 'lime']] as const) for (let i = 0; i < 9; i++) { const x = 201 + i * 6, high = 6 + chance(i, y) * 13; s.line(x, y, x + Math.sin(i) * 2, y - high, 'green'); s.oval(x, y - high, 3, 2, ink); if (i % 3 === 1) s.oval(x + 1, y - high * 0.5, 2, 2, y === 82 ? 'red' : y === 50 ? 'yellow' : 'orange'); }
    // A floor of plates, lit from under its edges
    s.rect(0, 118, W, 9, 'slate'); s.rect(0, 118, W, 1, 'white'); for (let x = 6; x < W; x += 24) s.rect(x, 121, 14, 3, 'sky');
    ground(s, 127, (x, z, _, px, py) => (Math.abs(x % 46) < 1 || Math.abs(z % 50) < 1.8 ? 'black' : Math.abs(Math.abs(x) - 69) < 5 ? (mixed(px, py, 0.5) ? 'yellow' : 'black') : Math.abs((x + 23) % 46) < 2 && Math.abs((z + 25) % 50) < 2.5 ? 'slate' : mixed(px, py, 0.25) ? 'slate' : 'silver'));
    // A desk with a wheel nobody is holding, a crate, and a hatch
    shadow(s, 218, 168, 40, 6); block(s, 180, 122, 76, 10, 36, { top: 'white', front: 'mist', edge: 'slate' }, 6); s.rect(184, 138, 68, 22, 'slate'); s.rect(187, 141, 24, 16, 'black'); s.rect(188, 142, 22, 14, 'blue'); s.oval(199, 149, 5, 5, 'sky'); s.line(190, 154, 208, 144, 'lime'); for (let i = 0; i < 12; i++) s.rect(216 + (i % 6) * 6, 142 + Math.floor(i / 6) * 8, 4, 4, (['red', 'lime', 'yellow', 'sky', 'white'] as const)[(i * 3) % 5]);
    shadow(s, 38, 172, 34, 6); block(s, 8, 134, 58, 8, 30, { top: 'yellow', front: 'orange', edge: 'white' }, 4); s.rect(8, 142, 58, 4, (x, y) => ((x + y) % 10 < 5 ? 'black' : 'yellow')); s.rect(8, 168, 58, 4, (x, y) => ((x + y) % 10 < 5 ? 'black' : 'yellow')); s.text('SNACKS', 17, 152, 'black', true); s.rect(66, 142, 1, 30, 'black');
    s.oval(128, 174, 34, 11, 'black'); s.oval(128, 173, 32, 10, 'slate'); s.oval(128, 173, 26, 7.6, 'silver'); s.rect(112, 172, 32, 2, 'black'); s.oval(128, 173, 5, 2.4, 'red');
  },
  live: (pen, time, wind) => {
    for (let i = 0; i < 12; i++) if (Math.floor(time * 3 + chance(i) * 11) % 4 === 0) pen.rect(216 + (i % 6) * 6, 142 + Math.floor(i / 6) * 8, 4, 4, 'black');
    for (let i = 0; i < 8; i++) if (Math.floor(time * 2 + chance(i, 3) * 9) % 3 === 0) pen.rect(Math.round(38 + (i % 4) * 4.5), 31 + Math.floor(i / 4) * 4, 3, 2, 'white');
    // A pen and an apple, adrift, and ribbons on the vent
    const x = 86 + Math.sin(time * 0.35) * 12, y = 118 + Math.sin(time * 0.5) * 7, a = time * 0.6;
    line(pen, x - Math.cos(a) * 6, y - Math.sin(a) * 6, x + Math.cos(a) * 6, y + Math.sin(a) * 6, 'blue');
    disc(pen, 176 + Math.cos(time * 0.3) * 8, 112 + Math.sin(time * 0.45) * 6, 4, 'black'); disc(pen, 176 + Math.cos(time * 0.3) * 8, 112 + Math.sin(time * 0.45) * 6, 3, 'red');
    const from = wind < 0 ? 190 : 66, way = wind < 0 ? -1 : 1;
    pen.rect(from - 4, 20, 9, 12, 'black'); for (let i = 0; i < 3; i++) { pen.rect(from - 3, 22 + i * 3, 7, 1, 'silver'); if (wind) for (let d = 0; d < 6 + Math.abs(wind) * 2; d++) pen.rect(from + way * (5 + d), Math.round(22 + i * 3 + Math.sin(d / 2 - time * 14 + i) * 1.5), 1, 1, i % 2 ? 'red' : 'yellow'); }
  },
  spots: [{ x: 38, y: 139, s: 1.3, wide: 27 }, { x: 202, y: 128, s: 1.25, wide: 16 }, { x: 236, y: 128, s: 1.25, wide: 16 }, { x: 128, y: 174, s: 1.58 }, { x: 92, y: 156, s: 1.3 }, { x: 166, y: 160, s: 1.36 }],
  ride: {
    name: 'The robot that tidies up', x: 126, y: 96, s: 1.1, by: 50, every: 7, bobs: 9,
    draw: (pen, x, y, way, time) => {
      pen.rect(x - 14, y - 1, 28, 4, 'black'); pen.rect(x - 13, y, 26, 2, 'yellow');
      disc(pen, x, y + 15, 14, 'black'); disc(pen, x, y + 15, 13, 'white'); pen.rect(x - 12, y + 19, 24, 2, 'silver');
      pen.rect(x - 9, y + 9, 18, 9, 'black'); const shut = Math.floor(time * 4) % 13 === 0; for (const dx of [-5, 3]) pen.rect(x + dx + way, y + (shut ? 13 : 11), 3, shut ? 1 : 5, 'sky');
      for (const d of [-1, 1]) { const arm = Math.sin(time * 2 + d) * 4; line(pen, x + d * 13, y + 15, x + d * 20, y + 15 + arm, 'black'); disc(pen, x + d * 21, y + 15 + arm, 3, 'black'); disc(pen, x + d * 21, y + 15 + arm, 2, 'orange'); }
      for (let i = 0; i < 4; i++) pen.rect(Math.round(x - 6 + i * 4 + Math.sin(time * 9 + i)), y + 30 + Math.floor((time * 30 + i * 5) % 9), 2, 2, i % 2 ? 'sky' : 'white');
    }
  }
};

// ---- The Moon
const crater = (s: Sheet, x: number, y: number, r: number) => { const ry = r * 0.3; s.oval(x, y, r + 2, ry + 1.5, 'white'); s.oval(x, y + 0.6, r + 1, ry + 1, 'slate'); s.oval(x, y + 1, r, ry, (px, py) => blend(['black', 'slate', 'silver'], (px - x) / r / 2 + 0.5 + (py - y) / 20, px, py)); };
const moon: Stop = {
  name: 'The Moon', says: 'No air up here, so no wind', drink: 'sky', wind: 0, weighs: 0.3,
  paint: s => {
    s.rect(0, 0, W, 112, 'black');
    s.rect(0, 0, W, 112, (x, y) => { const way = Math.abs(y - 78 + x * 0.34) / 34, much = rough(x / 20, y / 12) * (1 - way); return much > 0.34 && mixed(x, y, much - 0.2) ? (much > 0.5 ? 'purple' : 'blue') : undefined; });
    stars(s, 190, 104, 14); earth(s, 66, 40, 25);
    // Hills with nothing to soften them
    s.ridge(x => 88 + rough(x / 34, 3) * 26 + Math.sin(x / 40) * 7, 126, (x, y, deep) => (deep < 2 ? 'mist' : rough(x / 12 + y / 7, 4) > 0.5 ? (mixed(x, y, 0.4) ? 'black' : 'slate') : mixed(x, y, 0.3) ? 'slate' : 'silver'));
    ground(s, 116, (x, z, _, px, py) => { const t = rough(x / 34 + 5, z / 44); return t > 0.62 ? (mixed(px, py, 0.5) ? 'slate' : 'silver') : mixed(px, py, t * 0.3) ? 'white' : mixed(px, py, 0.22) ? 'silver' : 'mist'; });
    for (const [x, y, r] of [[92, 122, 15], [186, 126, 20], [24, 130, 13], [150, 146, 27], [62, 184, 30], [226, 188, 24], [112, 166, 9], [120, 128, 7]]) crater(s, x, y, r);
    // How they got here, and what they left
    shadow(s, 214, 150, 42, 6); for (const d of [-1, 1]) { s.line(214 + d * 16, 116, 214 + d * 36, 148, 'black', 4); s.line(214 + d * 16, 116, 214 + d * 36, 148, 'yellow', 2); s.line(214 + d * 18, 134, 214 + d * 28, 136, 'black', 2); s.oval(214 + d * 37, 149, 7, 2.6, 'black'); s.oval(214 + d * 37, 148, 6, 2, 'silver'); }
    s.poly([[190, 104], [238, 104], [242, 112], [242, 128], [186, 128], [186, 112]], 'black'); s.poly([[191, 105], [237, 105], [241, 112], [241, 127], [187, 127], [187, 112]], (x, y) => (rough(x / 3, y / 3) > 0.55 ? 'orange' : rough(x / 2, y / 4) > 0.5 ? 'yellow' : 'brown'));
    s.poly([[196, 74], [232, 74], [240, 86], [236, 104], [192, 104], [188, 86]], 'black'); s.poly([[197, 75], [231, 75], [239, 86], [235, 103], [193, 103], [189, 86]], (x, y) => blend(['white', 'mist', 'silver', 'slate'], (x - 189) / 52, x, y)); s.poly([[198, 82], [208, 82], [204, 92]], 'black'); s.poly([[220, 82], [230, 82], [224, 92]], 'black'); s.rect(207, 94, 14, 10, 'slate'); s.rect(208, 95, 12, 9, 'black'); s.rect(202, 70, 24, 5, 'silver'); s.rect(202, 70, 24, 1, 'white'); s.line(232, 74, 242, 60, 'silver', 1); s.oval(243, 58, 5, 3, 'white'); s.poly([[206, 128], [222, 128], [226, 136], [202, 136]], 'black');
    for (let y = 106; y < 146; y += 5) s.rect(210, y, 9, 1, 'black'); s.rect(210, 104, 1, 42, 'black'); s.rect(218, 104, 1, 42, 'black');
    shadow(s, 128, 139, 9, 2); s.rect(126, 84, 2, 55, 'silver'); s.rect(128, 85, 32, 1, 'silver'); s.rect(128, 86, 31, 19, (x, y) => (y > 89 && y < 102 && Math.abs(x - 143.5) < 5.6 - (y - 90) * 0.17 ? (y < 92 ? 'white' : y === 95 || y === 98 ? 'brown' : 'red') : (x + Math.round(Math.sin(y / 3) * 1.4)) % 11 < 2 ? 'blue' : 'sky'));
    for (let i = 0; i < 9; i++) s.oval(196 - i * 9, 158 + i * 3 + (i % 2) * 5, 3, 1.4, 'slate');
    // Rocks, and a box of samples
    for (const [x, y, rx, ry] of [[40, 162, 31, 25], [108, 152, 12, 8], [168, 182, 12, 7]]) { shadow(s, x + rx * 0.3, y, rx * 1.1, ry * 0.2 + 2); s.ridge(px => y - ry * Math.sqrt(Math.max(0, 1 - ((px - x) / rx) ** 2)) + rough(px / 5, x) * 4, y + 1, (px, py) => { const t = (px - x) / rx * 0.5 + 0.4 + (py - y + ry) / ry * 0.3 + (rough(px / 5, py / 5) - 0.5) * 0.5; return blend(['white', 'mist', 'silver', 'slate', 'black'], t, px, py); }, Math.round(x - rx), Math.round(x + rx)); } s.rect(22, 139, 34, 3, 'white');
  },
  live: (pen, time) => {
    twinkle(pen, time, 190, 86, 14);
    if (Math.floor(time * 1.5) % 2) disc(pen, 243, 54, 1.5, 'red');
    // One goes by every so often
    const t = (time % 7) / 0.7; if (t < 1) line(pen, 250 - t * 90, 6 + t * 34, 262 - t * 90, 1 + t * 34, 'white');
  },
  spots: [{ x: 39, y: 140, s: 1.3, wide: 18 }, { x: 214, y: 71, s: 1, wide: 12 }, { x: 150, y: 150, s: 1.24 }, { x: 110, y: 160, s: 1.38 }, { x: 78, y: 141, s: 1.08 }, { x: 178, y: 166, s: 1.45 }],
  ride: {
    name: 'The moon buggy', x: 124, y: 128, s: 1.2, by: 60, every: 6, bobs: 2,
    draw: (pen, x, y, way, time) => {
      const f = (dx: number) => x + dx * way;
      pen.rect(x - 24, y - 1, 48, 5, 'black'); pen.rect(x - 23, y, 46, 3, 'yellow'); pen.rect(x - 20, y + 4, 40, 3, 'slate');
      line(pen, f(18), y, f(22), y - 15, 'silver'); disc(pen, f(23), y - 17, 5, 'black'); disc(pen, f(23), y - 17, 4, 'white'); pen.rect(f(23), y - 17, 1, 1, 'red');
      pen.rect(Math.min(f(-20), f(-14)), y - 12, 7, 12, 'black'); pen.rect(Math.min(f(-20), f(-14)) + 1, y - 11, 5, 10, 'red');
      for (const dx of [-18, 18]) { disc(pen, x + dx, y + 10, 8, 'black'); disc(pen, x + dx, y + 10, 6, 'silver'); disc(pen, x + dx, y + 10, 2, 'black'); for (let i = 0; i < 4; i++) { const a = time * 5 * way + (i * Math.PI) / 2; pen.rect(Math.round(x + dx + Math.cos(a) * 4), Math.round(y + 10 + Math.sin(a) * 4), 2, 2, 'slate'); } }
      for (let i = 0; i < 7; i++) pen.rect(Math.round(f(-26 - ((time * 26 + i * 4) % 20))), Math.round(y + 15 - Math.abs(Math.sin(time * 2 + i * 1.7)) * 11), 2, 1, 'mist');
    }
  }
};

// ---- A jungle that glows
const toadstool = (s: Sheet, x: number, top: number, foot: number, wide: number, cap: readonly Ink[], spot: Ink) => {
  const high = wide * 0.52;
  s.ridge(() => top + high * 0.7, foot, (px, py) => { const t = (py - top) / (foot - top), half = wide * (0.17 + t * t * 0.1); return Math.abs(px - x) > half ? undefined : Math.abs(px - x) > half - 1 ? 'black' : blend(['white', 'mist', 'sky', 'purple'], (px - x) / half / 2 + 0.5, px, py); }, Math.round(x - wide * 0.4), Math.round(x + wide * 0.4));
  s.oval(x, top + high * 0.86, wide, high * 0.26, 'black'); s.oval(x, top + high * 0.86, wide - 2, high * 0.2, (px, py) => (Math.round((px - x) * 1.2) % 4 === 0 ? 'purple' : mixed(px, py, 0.5) ? 'pink' : 'white'));
  const dome = (r: number, h: number, fill: Ink | ((px: number, py: number) => Ink)) => s.ridge(px => top + high * 0.9 - h * Math.sqrt(Math.max(0, 1 - ((px - x) / r) ** 2)), Math.round(top + high * 0.9), fill, Math.round(x - r), Math.round(x + r));
  dome(wide + 1, high * 0.9 + 1, 'black');
  dome(wide, high * 0.9, (px, py) => blend(cap, Math.hypot((px - x) / wide + 0.35, (py - top) / high - 0.12) / 1.45, px, py));
  for (const [dx, dy, r] of [[-0.5, 0.52, 0.13], [0.1, 0.36, 0.16], [0.56, 0.6, 0.12], [-0.14, 0.72, 0.09], [0.34, 0.76, 0.07], [-0.75, 0.78, 0.07]]) s.oval(x + dx * wide, top + dy * high, r * wide, r * wide * 0.7, spot);
};
const jungle: Stop = {
  name: 'Glow Jungle', says: 'The plants are watching, kindly', drink: 'pink', wind: 6, blows: 'Breeze', weighs: 0.7, air: { inks: ['lime', 'yellow', 'sky'], many: 26, falls: -7, size: 2 },
  paint: s => {
    s.rect(0, 0, W, 124, down(0, 112, 'black', 'purple', 'purple', 'pink', 'teal'));
    stars(s, 70, 46, 30);
    // Two moons, one with a ring
    s.oval(194, 32, 20, 20, round(194, 32, 20, ['yellow', 'orange', 'red', 'purple', 'black'])); for (let i = 0; i < 3; i++) s.rect(176, 26 + i * 6, 34, 1, (x, y) => (Math.hypot(x - 194, y - 32) < 19 && mixed(x, y, 0.6) ? 'red' : undefined));
    for (let a = 0; a < 400; a++) { const t = (a / 400) * Math.PI * 2, back = Math.sin(t) < 0; for (const r of [31, 33, 35]) { const x = 194 + Math.cos(t) * r, y = 32 + Math.sin(t) * r * 0.24 + Math.cos(t) * r * 0.2; if (!back || Math.hypot(x - 194, y - 32) > 20) s.dot(Math.round(x), Math.round(y), r === 33 ? 'white' : 'pink'); } }
    s.oval(54, 24, 9, 9, round(54, 24, 9, ['white', 'sky', 'teal', 'black']));
    // Trees like nobody has seen
    for (const [x, top, w] of [[18, 48, 26], [70, 64, 18], [112, 54, 21], [152, 68, 16], [238, 52, 27]]) { s.ridge(() => top + 6, 126, (px, py) => (Math.abs(px - x - Math.sin(py / 9 + x) * 2) < 2.4 + (py - top) * 0.03 ? 'black' : undefined), x - 9, x + 9); for (let i = 0; i < 7; i++) s.oval(x + Math.cos(i * 0.9) * w * 0.6, top + 5 + Math.sin(i * 0.9) * 6, w * 0.55, 6, i % 2 ? mix('black', 'teal', 0.4) : mix('black', 'purple', 0.3)); for (let i = 0; i < 9; i++) { const vx = Math.round(x - w + i * (w / 4)), long = 8 + chance(i, x) * 24; for (let d = 0; d < long; d++) s.dot(vx, top + 8 + d, d % 3 ? 'teal' : 'black'); s.rect(vx - 1, top + 8 + long, 2, 2, i % 2 ? 'lime' : 'yellow'); } }
    s.ridge(x => 106 + rough(x / 9, 6) * 15, 132, (x, y, deep) => (deep < 2 ? 'lime' : rough(x / 3, y / 5) > 0.58 ? 'teal' : mixed(x, y, 0.5) ? 'black' : 'teal'));
    // Moss, and a pool with a light in it
    ground(s, 124, (x, z, _, px, py) => { const t = rough(x / 22 + 4, z / 26); return t > 0.64 ? (mixed(px, py, 0.5) ? 'lime' : 'green') : t < 0.36 ? (mixed(px, py, 0.5) ? 'black' : 'purple') : mixed(px, py, 0.35) ? 'black' : mixed(px, py, t * 0.5) ? 'green' : 'teal'; });
    s.oval(128, 138, 40, 8, 'black'); s.oval(128, 138, 38, 7, (x, y) => blend(['white', 'sky', 'teal', 'blue'], Math.hypot((x - 128) / 38, (y - 138) / 7), x, y));
    shadow(s, 48, 172, 34, 6); toadstool(s, 46, 106, 170, 37, ['white', 'sky', 'sky', 'blue', 'purple'], 'white');
    shadow(s, 216, 166, 36, 6); toadstool(s, 218, 118, 164, 31, ['yellow', 'pink', 'pink', 'red', 'purple'], 'yellow');
    shadow(s, 92, 160, 14, 3); toadstool(s, 92, 138, 158, 15, ['white', 'lime', 'green', 'teal'], 'yellow'); shadow(s, 170, 156, 12, 3); toadstool(s, 172, 136, 155, 13, ['yellow', 'orange', 'red'], 'white'); toadstool(s, 12, 148, 180, 13, ['yellow', 'orange', 'red'], 'white');
    // A pod, half open, and ferns that uncurl
    shadow(s, 154, 182, 20, 4); s.oval(152, 172, 17, 12, 'black'); s.oval(152, 172, 16, 11, round(152, 172, 16, ['lime', 'green', 'teal', 'black'])); s.oval(152, 163, 13, 4, 'black'); s.oval(152, 163, 12, 3, 'yellow');
    for (const [x, y, d] of [[244, 190, -1], [104, 192, 1], [10, 196, 1]]) for (let n = 0; n < 3; n++) for (let i = 0; i < 24; i++) { const a = -1.9 + n * 0.5 + (i / 24) * 2.6 * d, r = 24 - i * 0.7; s.rect(x + Math.cos(a) * r * 0.5 + n * 5 * d, y - 14 + Math.sin(a) * r * 0.8, 2, 2, i > 17 ? 'pink' : i % 3 ? 'lime' : 'green'); }
  },
  live: (pen, time) => {
    // Eyes in the dark, and lights that breathe
    for (const [i, [x, y]] of [[38, 92], [88, 100], [138, 96], [182, 98], [228, 90]].entries()) if (Math.floor(time * 0.8 + i * 1.7) % 4) for (const dx of [0, 6]) { pen.rect(x + dx, y, 3, Math.floor(time * 3 + i * 5) % 11 ? 3 : 1, 'yellow'); pen.rect(x + dx + 1 + Math.round(Math.sin(time + i)), y + 1, 1, 1, 'black'); }
    for (let i = 0; i < 9; i++) { const on = Math.sin(time * 1.6 + i * 1.3) > 0.2; if (on) disc(pen, 12 + i * 29, 118 + chance(i, 9) * 8, 2, i % 2 ? 'lime' : 'pink'); }
    const r = (time * 11) % 34; for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2; pen.rect(Math.round(128 + Math.cos(a) * r), Math.round(138 + Math.sin(a) * r * 0.18), 2, 1, 'white'); }
  },
  spots: [{ x: 46, y: 110, s: 1.2, wide: 24 }, { x: 218, y: 122, s: 1.25, wide: 20 }, { x: 92, y: 141, s: 1.15, wide: 10 }, { x: 152, y: 164, s: 1.5, wide: 11 }, { x: 172, y: 139, s: 1.1, wide: 8 }, { x: 118, y: 166, s: 1.45 }],
  ride: {
    name: 'A snail in no hurry', x: 132, y: 124, s: 1.2, by: 46, every: 10, bobs: 1,
    draw: (pen, x, y, way, time) => {
      const f = (dx: number) => x + dx * way, creep = Math.sin(time * 4) * 2;
      for (let i = -24; i < 28; i++) { const top = y + 18 - Math.round(4 * Math.sqrt(Math.max(0, 1 - (i / 29) ** 2))); pen.rect(f(i), top, 2, y + 24 - top, 'black'); pen.rect(f(i), top + 1, 2, y + 22 - top, (i + Math.round(creep) + 30) % 7 < 2 ? 'lime' : 'yellow'); }
      pen.rect(Math.min(f(21), f(27)), y + 4, 7, 15, 'black'); pen.rect(Math.min(f(22), f(26)), y + 5, 5, 14, 'yellow');
      for (const dx of [20, 27]) { line(pen, f(dx), y + 5, f(dx + 2), y - 5 + creep / 2, 'black'); disc(pen, f(dx + 2), y - 6 + creep / 2, 3, 'black'); disc(pen, f(dx + 2), y - 6 + creep / 2, 2, 'white'); pen.rect(f(dx + 3), Math.round(y - 6 + creep / 2), 1, 1, 'black'); }
      disc(pen, x - way * 2, y + 11, 13, 'black'); disc(pen, x - way * 2, y + 11, 12, 'purple');
      for (let i = 0; i < 46; i++) { const a = i * 0.36 + 1, r = i * 0.25; pen.rect(Math.round(x - way * 2 + Math.cos(a) * r * way), Math.round(y + 11 + Math.sin(a) * r), 2, 2, (i + Math.floor(time * 12)) % 12 < 4 ? 'white' : 'pink'); }
      pen.rect(x - 13, y - 2, 26, 3, 'black'); pen.rect(x - 12, y - 1, 24, 1, 'sky');
    }
  }
};

// ---- The edge of it
const HOLE = { x: 128, y: 50, r: 21 };
const hole: Stop = {
  name: 'The Black Hole', says: 'Do not drop anything you like', drink: 'orange', wind: 9, blows: 'Pull', weighs: 0.6, ends: { y: 142 }, air: { inks: ['orange', 'yellow', 'white'], many: 18, falls: -5, size: 1, long: true },
  paint: s => {
    s.rect(0, 0, W, H, 'black');
    s.rect(0, 0, W, H, (x, y) => { const t = rough(x / 34 + 9, y / 26 + 2), far = Math.hypot(x - HOLE.x, (y - HOLE.y) * 1.3) / 190; return mixed(x, y, (t - 0.44) * 2.6 * Math.min(1, far * 1.6)) ? (rough(x / 50, y / 40 + 30) > 0.52 ? 'purple' : 'blue') : undefined; });
    // Stars, drawn out round it
    for (let i = 0; i < 210; i++) { const x = chance(i, 50) * W, y = chance(i, 51) * 170, dx = x - HOLE.x, dy = (y - HOLE.y) * 1.2, far = Math.hypot(dx, dy); if (far < 44) continue; const bend = Math.min(9, 420 / far) * (far < 100 ? 1 : 0.1), a = Math.atan2(dy, dx); for (let d = 0; d <= bend; d++) s.dot(Math.round(HOLE.x + Math.cos(a + d / far) * far), Math.round(HOLE.y + (Math.sin(a + d / far) * far) / 1.2), i % 6 ? (i % 4 ? 'white' : 'sky') : 'yellow'); }
    // What is going round, seen from its edge, and what is behind, seen over the top
    const glow = (t: number, x: number, y: number) => blend(['white', 'white', 'yellow', 'yellow', 'orange', 'red', 'purple', 'black'], t, x, y);
    for (let y = -4; y < 110; y++) for (let x = 0; x < W; x++) { const r = Math.hypot(x + 0.5 - HOLE.x, y + 0.5 - HOLE.y), swirl = (rough(r / 2.4, Math.atan2(y - HOLE.y, x - HOLE.x) * 1.2 + 9) - 0.5) * 0.5; if (r > HOLE.r + 1 && r < HOLE.r + 17) { const t = (r - HOLE.r - 1) / 16 + swirl * 0.7; if (t < 0.97) s.dot(x, y, glow(t, x, y)); } }
    s.oval(HOLE.x, HOLE.y, HOLE.r, HOLE.r, 'black');
    for (let y = -14; y <= 14; y++) for (let x = -118; x <= 118; x++) { const t = Math.hypot(x / 118, y / 11), streak = (rough(x / 26 + 40, y * 0.9) - 0.5) * 0.55; if (t < 1 && (y > -2 || Math.abs(x) > HOLE.r)) { const at = Math.abs(y) / 9 + Math.abs(x) / 150 + streak; if (at < 0.96) s.dot(HOLE.x + x, HOLE.y + 3 + y, glow(at, x + 200, y + 50)); } }
    // The rock you are on, and others that were worlds once
    const rock = (x: number, y: number, rx: number, ry: number, seed: number) => { s.ridge(px => y + Math.abs(rough(px / 5, seed) - 0.5) * 3, Math.round(y + ry * 1.4), (px, py, deep) => { const in_ = 1 - ((px - x) / rx) ** 2, low = ry * Math.pow(Math.max(0, in_), 0.6) * (0.75 + rough(px / 6, seed + 2) * 0.5); return deep > low ? undefined : deep < 2 ? 'orange' : deep > low - 1.5 ? 'black' : deep < 5 ? 'mist' : rough(px / 5, py / 4 + seed) > 0.56 ? 'black' : blend(['silver', 'slate', 'purple', 'black'], deep / low + (px - x) / rx * 0.25, px, py); }, Math.round(x - rx), Math.round(x + rx)); };
    rock(34, 96, 27, 20, 3); rock(222, 88, 25, 18, 6); rock(160, 112, 19, 13, 9); rock(86, 116, 14, 9, 12);
    s.ridge(x => 142 + ((x - 128) / 128) ** 2 * 26 + rough(x / 12, 20) * 5, H, (x, y, deep) => (deep < 2 ? 'orange' : deep < 4 ? 'yellow' : rough(x / 13, y / 8 + 3) > 0.62 ? (rough(x / 13, (y - 2) / 8 + 3) <= 0.62 ? 'orange' : 'black') : mixed(x, y, 0.25 + deep * 0.006) ? 'slate' : mixed(x, y, 0.25) ? 'purple' : 'silver'));
    for (const [x, y, high, ink] of [[62, 176, 24, 'sky'], [72, 178, 15, 'pink'], [196, 172, 27, 'pink'], [207, 176, 16, 'sky']] as const) { s.poly([[x - high * 0.24, y], [x - high * 0.2, y - high * 0.72], [x, y - high], [x + high * 0.2, y - high * 0.7], [x + high * 0.24, y]], 'black'); s.poly([[x - high * 0.18, y - 1], [x - high * 0.15, y - high * 0.7], [x, y - high + 2], [x, y - 1]], 'white'); s.poly([[x, y - 1], [x, y - high + 2], [x + high * 0.15, y - high * 0.68], [x + high * 0.18, y - 1]], ink); }
  },
  live: (pen, time) => {
    // Round and round, the quicker the nearer, and some of it in
    for (let i = 0; i < 46; i++) { const r = 30 + (i % 9) * 10, a = (time * 46) / r + i * 2.4, x = Math.cos(a) * r, y = Math.sin(a) * r * 0.09; if (Math.sin(a) < 0 && Math.abs(x) < HOLE.r) continue; pen.rect(Math.round(HOLE.x + x), Math.round(HOLE.y + 3 + y), 3, 1, i % 3 ? 'white' : 'yellow'); }
    for (let i = 0; i < 16; i++) { const a = time * 1.7 + i * 0.39, r = HOLE.r + 3 + (i % 3) * 3; pen.rect(Math.round(HOLE.x + Math.cos(a) * r), Math.round(HOLE.y + Math.sin(a) * r), 2, 1, i % 2 ? 'white' : 'yellow'); }
    for (let i = 0; i < 5; i++) { const t = (time * 0.13 + i / 5) % 1, r = (1 - t) * 110 + 20, a = i * 1.9 + t * 7; pen.rect(Math.round(HOLE.x + Math.cos(a) * r), Math.round(HOLE.y + Math.sin(a) * r * 0.5), 2, 2, 'silver'); }
  },
  spots: [{ x: 34, y: 98, s: 1.05, wide: 18 }, { x: 222, y: 90, s: 1.05, wide: 17 }, { x: 160, y: 114, s: 1.05, wide: 12 }, { x: 86, y: 118, s: 1, wide: 9 }, { x: 128, y: 158, s: 1.33 }, { x: 226, y: 172, s: 1.55 }],
  ride: {
    name: 'Somebody from out there', x: 128, y: 100, s: 1.1, by: 62, every: 5.2, bobs: 7,
    draw: (pen, x, y, _, time) => {
      for (let i = 0; i < 5; i++) { const half = 12 + i * 3; if ((Math.floor(time * 8) + i) % 2) pen.rect(x - half, y + 18 + i * 4, half * 2, 1, 'lime'); }
      for (let i = 0; i < 12; i++) { const half = Math.round(29 * Math.sqrt(1 - ((i - 6) / 7) ** 2)); pen.rect(x - half - 1, y + 3 + i, half * 2 + 2, 1, 'black'); pen.rect(x - half, y + 3 + i, half * 2, 1, i < 4 ? 'white' : i < 7 ? 'silver' : 'slate'); }
      for (let i = 0; i < 6; i++) disc(pen, x - 22 + i * 9, y + 10, 2, (Math.floor(time * 6) + i) % 3 ? 'yellow' : 'red');
      pen.rect(x - 15, y - 1, 30, 5, 'black'); pen.rect(x - 14, y, 28, 3, 'teal'); pen.rect(x - 14, y, 28, 1, 'sky');
    }
  }
};
export const FAR: readonly Stop[] = [north, reef, station, moon, jungle, hole];
