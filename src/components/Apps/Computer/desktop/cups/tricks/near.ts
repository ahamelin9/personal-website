// Trick Shots, the places round here: a cubicle (for the paper toss of the first
// phones with games), a friend's basement, Hawaii and a mountain top (Alex, 2027-01-02),
// a roof in the city and a canyon. Pure but for the pen.
import type { Ink } from '../../pen';
import { disc, line } from '../../shapes';
import { across, blend, chance, down, hills, mix, mixed, rough, round, type Sheet } from '../paint';
import type { Stop } from './stop';
import { LEVEL, sizeOn, VIEW } from './view';

const { w: W, h: H } = VIEW;
/** The ground from a line down, by where that is on it: across, and away */
export const ground = (s: Sheet, from: number, ink: (x: number, z: number, size: number, px: number, py: number) => Ink) => s.rect(0, from, W, H - from, (px, py) => {
  const size = sizeOn(py + 0.5);
  return ink((px + 0.5 - LEVEL.x) / size, 300 / size, size, px, py);
});
/** Where something stands, it is darker */
export const shadow = (s: Sheet, x: number, y: number, rx: number, ry: number, ink: Ink = 'black', much = 0.5) => s.oval(x, y, rx, ry, (px, py) => (mixed(px, py, much) ? ink : undefined));
/** A box with a top, seen a little from above */
export const block = (s: Sheet, x: number, y: number, w: number, top: number, high: number, inks: { top: Ink; front: Ink; edge?: Ink }, lean = 3) => {
  s.poly([[x + lean, y], [x + w - lean, y], [x + w, y + top], [x, y + top]], inks.top);
  s.rect(x, y + top, w, high, inks.front);
  s.rect(x, y + top, w, 1, inks.edge ?? 'black');
};

// ---- The cubicle
const cubicle: Stop = {
  name: 'The Cubicle', says: 'Nobody will notice', drink: 'brown', wind: 3, blows: 'Fan', wall: 124,
  paint: s => {
    // Ceiling tiles with a light, and the windows along the far side
    s.rect(0, 0, W, 20, (x, y) => ((x - 128) * (20 / (y + 14)) % 34 > -0.8 && (x - 128) * (20 / (y + 14)) % 34 < 0.8 || y === 8 || y === 15 ? 'silver' : mixed(x, y, 0.12) ? 'silver' : 'mist'));
    s.poly([[70, 0], [124, 0], [118, 7], [78, 7]], 'white');
    s.poly([[160, 9], [200, 9], [192, 14], [158, 14]], 'white');
    s.rect(0, 20, W, 30, down(20, 50, 'sky', 'sky', 'white'));
    for (let i = 0; i < 17; i++) { const high = 6 + Math.floor(chance(i, 3) * 15), x = i * 16 - 4; s.rect(x, 50 - high, 13, high, i % 3 ? 'silver' : 'mist'); for (let y = 52 - high; y < 48; y += 3) for (let c = x + 2; c < x + 11; c += 3) s.dot(c, y, 'slate'); }
    for (let x = 30; x < W; x += 58) s.rect(x, 20, 3, 30, 'slate');
    s.rect(0, 19, W, 2, 'slate');
    // Others at work, over the top of the partition
    for (const [x, ink] of [[22, 'brown'], [150, 'black'], [226, 'orange']] as const) { s.oval(x, 45, 7, 7, ink); s.rect(x - 7, 45, 14, 6, ink); }
    s.rect(182, 34, 2, 14, 'brown');
    for (const [dx, dy] of [[-7, 2], [6, 1], [-4, -6], [5, -6], [0, -9], [0, 2]]) s.oval(183 + dx, 37 + dy, 5, 3, dx % 2 ? 'green' : 'lime');
    // The partition: cloth, in panels
    s.rect(0, 46, W, 80, (x, y) => (rough(x / 2.2, y / 2.2) > 0.56 ? 'sky' : mixed(x, y, 0.5) ? 'silver' : 'sky'));
    s.rect(0, 45, W, 4, 'slate');
    s.rect(0, 45, W, 1, 'mist');
    for (const x of [88, 176]) { s.rect(x, 49, 1, 76, 'slate'); s.rect(x + 1, 49, 1, 76, 'white'); }
    // Pinned to it: a calendar, notes, somebody's drawing, and where they would rather be
    s.rect(186, 54, 28, 25, 'slate'); s.rect(185, 53, 28, 25, 'white'); s.rect(185, 53, 28, 6, 'red');
    for (let i = 0; i < 21; i++) s.rect(188 + (i % 7) * 3.5, 62 + Math.floor(i / 7) * 5, 2, 2, i === 11 ? 'red' : 'silver');
    for (const [x, y, ink] of [[222, 56, 'yellow'], [235, 60, 'pink'], [224, 70, 'lime'], [14, 54, 'yellow'], [28, 58, 'pink']] as const) { s.rect(x + 1, y + 1, 10, 10, 'slate'); s.rect(x, y, 10, 10, ink); s.rect(x + 2, y + 3, 6, 1, 'slate'); s.rect(x + 2, y + 5, 4, 1, 'slate'); }
    s.rect(112, 76, 32, 22, 'slate'); s.rect(111, 75, 32, 22, 'white'); s.rect(113, 77, 28, 18, down(77, 88, 'sky', 'pink', 'yellow')); s.rect(113, 89, 28, 6, 'blue'); s.oval(127, 89, 5, 4, 'orange'); s.rect(113, 91, 28, 4, 'teal');
    s.rect(119, 81, 1, 12, 'black'); for (const [dx, dy] of [[-4, 1], [-3, -1], [0, -2], [3, -1], [4, 1]]) s.line(119, 81, 119 + dx, 81 + dy, 'black');
    // A shelf with binders
    s.rect(93, 66, 76, 4, 'mist'); s.rect(93, 69, 76, 2, 'slate');
    for (const [i, ink] of (['red', 'blue', 'green', 'red', 'black'] as const).entries()) { s.rect(95 + i * 7, 50, 6, 16, ink); s.rect(96 + i * 7, 53, 4, 4, 'white'); s.dot(98 + i * 7, 62, 'silver'); }
    // The desk, and what is under it
    s.rect(0, 112, W, 30, 'black');
    s.rect(0, 112, W, 30, mix('black', 'slate', 0.2));
    s.rect(70, 116, 40, 26, 'silver'); for (const y of [117, 125, 133]) { s.rect(71, y, 38, 7, 'mist'); s.rect(85, y + 3, 10, 1, 'slate'); }
    s.poly([[0, 101], [196, 101], [196, 112], [0, 112]], (x, y) => (Math.sin(y * 2.4 + Math.sin(x / 17) * 2) > 0.75 ? 'brown' : 'orange'));
    s.rect(0, 112, 196, 4, 'brown'); s.rect(0, 112, 196, 1, 'yellow');
    // The computer on it, with the sums nobody reads
    shadow(s, 57, 108, 30, 4, 'brown', 0.7);
    s.rect(44, 97, 26, 8, 'silver'); s.rect(34, 64, 46, 36, 'mist'); s.rect(34, 64, 46, 1, 'white'); s.rect(78, 65, 2, 35, 'silver'); s.rect(34, 98, 46, 2, 'silver');
    s.rect(38, 68, 37, 26, 'black'); s.rect(39, 69, 35, 24, 'blue'); s.rect(39, 69, 35, 4, 'white');
    for (let i = 0; i < 6; i++) { const high = [6, 9, 7, 12, 10, 15][i]; s.rect(42 + i * 5, 91 - high, 4, high, i === 5 ? 'lime' : 'sky'); }
    s.rect(70, 96, 4, 1, 'green');
    s.poly([[36, 106], [82, 106], [86, 111], [33, 111]], 'mist'); for (let y = 107; y < 111; y += 2) for (let x = 38; x < 82; x += 3) s.rect(x, y, 2, 1, 'slate');
    for (let i = 0; i < 5; i++) s.rect(156 - (i % 2), 104 - i * 2, 26, 2, i % 2 ? 'white' : 'mist'); s.rect(158, 97, 12, 1, 'slate');
    s.rect(7, 97, 10, 12, 'red'); s.rect(7, 97, 10, 1, 'white'); s.rect(17, 99, 3, 1, 'red'); s.rect(19, 100, 1, 4, 'red'); s.rect(17, 104, 3, 1, 'red'); for (const x of [9, 11, 14]) s.line(x, 97, x + (x - 11), 88, x === 11 ? 'yellow' : 'black');
    // Carpet, in squares
    ground(s, 142, (x, z, _, px, py) => (Math.abs(x % 40) < 0.9 || Math.abs(z % 40) < 1.4 ? 'slate' : (Math.floor(x / 40 + 50) + Math.floor(z / 40)) % 2 ? (mixed(px, py, 0.5) ? 'slate' : 'blue') : mixed(px, py, 0.72) ? 'slate' : 'blue'));
    s.rect(0, 141, W, 2, 'black');
    // The cabinet, and the bin of whoever else has been at this
    shadow(s, 222, 166, 38, 6);
    block(s, 190, 84, 62, 9, 72, { top: 'mist', front: 'silver', edge: 'white' }, 6);
    s.rect(248, 94, 4, 71, 'slate'); for (const y of [97, 120, 143]) { s.rect(194, y, 51, 20, 'slate'); s.rect(195, y + 1, 49, 18, 'silver'); s.rect(195, y + 1, 49, 1, 'mist'); s.rect(211, y + 9, 16, 3, 'slate'); s.rect(211, y + 9, 16, 1, 'white'); s.rect(213, y + 3, 12, 4, 'white'); }
    shadow(s, 30, 176, 22, 5);
    s.poly([[11, 146], [47, 146], [42, 176], [16, 176]], (x, y) => ((x + y) % 4 === 0 || (x - y + 400) % 4 === 0 ? 'silver' : 'black'));
    s.oval(29, 146, 18, 4, 'black'); for (const [x, y] of [[20, 144], [29, 142], [37, 145], [26, 147]]) s.oval(x, y, 5, 4, round(x, y, 5, ['white', 'mist', 'silver']));
    s.rect(11, 148, 36, 1, 'silver');
    for (const [x, y] of [[66, 180], [88, 164]]) { shadow(s, x + 1, y + 4, 6, 2); s.oval(x, y, 5, 4, round(x, y, 5, ['white', 'mist', 'silver'])); }
  },
  live: (pen, time, wind) => {
    // The fan, on the side the wind is from
    const x = wind < 0 ? 184 : 20, y = 84, turn = time * (4 + Math.abs(wind) * 5);
    pen.rect(x - 1, y + 9, 3, 13, 'slate');
    pen.rect(x - 6, y + 22, 13, 2, 'slate');
    disc(pen, x, y, 11, 'slate');
    disc(pen, x, y, 10, 'mist');
    for (let i = 0; i < 4; i++) { const a = turn + (i * Math.PI) / 2; for (let d = 2; d < 9; d++) disc(pen, x + Math.cos(a + d * 0.05) * d, y + Math.sin(a + d * 0.05) * d, 1.6, 'sky'); }
    disc(pen, x, y, 2, 'black');
    if (Math.floor(time * 2) % 2) pen.rect(44, 76, 1, 3, 'white');
  },
  spots: [{ x: 57, y: 65, s: 1, wide: 24 }, { x: 118, y: 108, s: 1.05, wide: 70 }, { x: 150, y: 67, s: 0.95, wide: 20 }, { x: 221, y: 90, s: 1.3, wide: 31 }, { x: 146, y: 158, s: 1.33 }, { x: 96, y: 150, s: 1.21 }],
  ride: {
    name: 'The boss\'s chair', x: 122, y: 131, s: 1.25, by: 62, every: 6,
    draw: (pen, x, y, way, time) => {
      // It turns as it goes, all by itself
      const back = Math.sin(time * 1.3) * 12;
      pen.rect(x - 9 + Math.round(back), y - 31, 18, 25, 'black');
      pen.rect(x - 8 + Math.round(back), y - 30, 16, 23, 'slate');
      pen.rect(x + Math.round(back * 0.7) - 2, y - 8, 4, 10, 'black');
      pen.rect(x - 15, y - 1, 30, 7, 'black');
      pen.rect(x - 14, y - 1, 28, 2, 'silver');
      pen.rect(x - 14, y + 1, 28, 3, 'slate');
      pen.rect(x - 1, y + 6, 3, 13, 'silver');
      for (const dx of [-13, -5, 5, 13]) { line(pen, x, y + 18, x + dx, y + 22, 'black'); disc(pen, x + dx + way, y + 24, 2, 'black'); }
    }
  }
};

// ---- The basement
const basement: Stop = {
  name: 'Friend\'s Basement', says: 'Their mom says hi', drink: 'orange', wind: 0, wall: 122,
  paint: s => {
    // Beams, and panels of wood
    s.rect(0, 0, W, 16, 'black');
    for (let i = -6; i < 7; i++) s.poly([[128 + i * 30, 15], [136 + i * 30, 15], [140 + i * 44, 0], [128 + i * 44, 0]], 'brown');
    s.rect(0, 14, W, 3, 'brown');
    s.rect(0, 17, W, 106, (x, y) => (x % 19 === 0 ? 'black' : x % 19 === 1 ? 'orange' : Math.sin(x * 0.9 + Math.sin(y / 17 + Math.floor(x / 19) * 7) * 4) > 0.93 ? 'black' : mixed(x, y, 0.1 + 0.3 * hills(x / 30, y / 24)) ? 'orange' : 'brown'));
    s.rect(0, 117, W, 6, 'black'); s.rect(0, 117, W, 1, 'orange');
    // A little window up in the corner, with the night in it
    s.rect(14, 22, 34, 17, 'black'); s.rect(16, 24, 30, 13, 'blue'); s.oval(37, 29, 4, 4, 'white'); s.oval(35, 28, 3, 3, 'blue'); s.dot(21, 27, 'white'); s.dot(26, 33, 'white'); s.rect(30, 24, 2, 13, 'black'); for (let x = 16; x < 46; x += 2) s.rect(x, 37 - Math.round(chance(x) * 4), 1, 4, 'green');
    // Posters: a band of their own, a rocket, and darts
    s.rect(60, 27, 30, 40, 'black'); s.rect(61, 28, 28, 38, down(28, 66, 'purple', 'red', 'orange')); s.oval(75, 46, 9, 9, 'yellow'); s.poly([[76, 33], [67, 49], [74, 49], [71, 62], [84, 44], [77, 44], [81, 33]], 'black'); s.text('ZAP', 67, 29, 'white', true);
    s.rect(166, 26, 26, 34, 'black'); s.rect(167, 27, 24, 32, 'blue'); for (let i = 0; i < 14; i++) s.dot(168 + Math.floor(chance(i) * 22), 28 + Math.floor(chance(i, 2) * 28), 'white'); s.oval(179, 42, 4, 9, 'white'); s.poly([[175, 46], [171, 53], [187, 53], [183, 46]], 'red'); s.oval(179, 41, 2, 2, 'sky'); s.poly([[177, 52], [181, 52], [179, 59]], 'yellow');
    s.oval(129, 42, 16, 16, 'black'); s.oval(129, 42, 14, 14, (x, y) => { const r = Math.hypot(x - 129, y - 42), a = Math.floor(((Math.atan2(y - 42, x - 129) / Math.PI) * 10 + 10.5)) % 2; return r < 2 ? 'red' : r < 3.5 ? 'green' : (r > 7 && r < 8.6) || r > 12.4 ? (a ? 'green' : 'red') : a ? 'white' : 'black'; });
    s.line(133, 38, 142, 33, 'yellow'); s.rect(141, 31, 4, 4, 'sky');
    // The big old television, on something lower
    s.rect(92, 109, 74, 15, 'black'); s.rect(93, 110, 72, 3, 'orange'); s.rect(93, 113, 72, 11, 'brown'); s.rect(104, 115, 20, 6, 'black'); s.rect(106, 117, 16, 3, 'silver'); s.rect(134, 115, 20, 7, 'slate'); s.rect(136, 117, 3, 3, 'red'); s.rect(141, 117, 3, 3, 'mist');
    s.rect(99, 69, 60, 41, 'black'); s.rect(100, 70, 58, 39, mix('brown', 'black', 0.15)); s.rect(100, 70, 58, 1, 'orange'); s.rect(104, 74, 40, 31, 'black'); for (const y of [77, 85]) s.oval(151, y, 3, 3, 'silver'); for (let y = 92; y < 105; y += 2) s.rect(147, y, 9, 1, 'black');
    // A rug with rings on it, over the carpet
    ground(s, 123, (_, __, ___, px, py) => (mixed(px, py, 0.25 + 0.4 * rough(px / 5, py / 3)) ? 'green' : 'teal'));
    s.oval(128, 164, 96, 27, (x, y) => { const r = Math.hypot((x - 128) / 96, (y - 164) / 27); const ink = (['orange', 'brown', 'yellow', 'red', 'orange', 'brown', 'yellow'] as const)[Math.floor(r * 7)]; return r > 0.97 ? 'brown' : mixed(x, y, 0.16) ? 'brown' : ink; });
    // The couch nobody wanted upstairs
    shadow(s, 38, 158, 50, 8);
    const plaid = (x: number, y: number): Ink => (x % 12 < 2 || y % 10 < 2 ? 'orange' : x % 12 === 6 || y % 10 === 5 ? 'yellow' : mixed(x, y, 0.12) ? 'black' : 'brown');
    s.poly([[-10, 88], [60, 90], [66, 96], [66, 126], [-10, 128]], plaid); s.rect(-4, 88, 66, 1, 'yellow'); s.line(66, 96, 66, 126, 'black');
    s.poly([[-10, 124], [68, 122], [80, 134], [80, 156], [-10, 158]], plaid); s.line(-4, 134, 80, 134, 'black'); s.line(-4, 124, 68, 122, 'black');
    s.poly([[54, 106], [72, 108], [86, 120], [86, 158], [66, 158], [66, 122]], plaid); s.poly([[54, 106], [72, 108], [86, 120], [68, 120]], 'orange'); s.line(68, 120, 68, 157, 'black'); s.line(86, 120, 86, 158, 'black'); s.line(68, 120, 86, 120, 'yellow');
    s.poly([[8, 104], [28, 100], [34, 120], [12, 124]], 'teal'); s.line(8, 104, 28, 100, 'sky');
    // Their own arcade machine, and a bean bag
    shadow(s, 226, 168, 34, 6);
    s.poly([[200, 40], [250, 40], [252, 168], [202, 168]], 'black'); s.poly([[203, 52], [247, 52], [247, 88], [206, 94]], 'blue');
    s.rect(202, 42, 47, 11, 'yellow'); s.text('BLIP', 213, 44, 'red', true); s.rect(207, 56, 36, 30, 'black');
    s.poly([[200, 92], [249, 92], [254, 102], [198, 102]], 'silver'); s.rect(198, 102, 56, 2, 'slate'); s.rect(209, 93, 2, 6, 'black'); s.oval(210, 93, 3, 3, 'red'); for (const [x, ink] of [[226, 'red'], [234, 'yellow'], [242, 'lime']] as const) s.oval(x, 97, 3, 2, ink);
    s.rect(202, 104, 48, 64, (x, y) => (Math.abs(((x + y) % 24) - 12) < 4 ? 'purple' : Math.abs(((x + y) % 24) - 4) < 2 ? 'pink' : 'blue')); s.rect(217, 128, 18, 20, 'black'); s.rect(219, 130, 6, 9, 'slate'); s.rect(227, 130, 6, 9, 'slate'); s.rect(221, 133, 2, 4, 'yellow'); s.rect(229, 133, 2, 4, 'yellow');
  },
  live: (pen, time) => {
    // A space game goes on by itself
    for (const [x, y, w, h, n] of [[105, 75, 38, 29, 0], [208, 57, 34, 28, 1]]) {
      const walk = Math.floor(time * 2) % 6, step = walk > 3 ? 6 - walk : walk;
      pen.within(x, y, w, h, pen => {
        pen.rect(0, 0, w, h, n ? 'black' : 'blue');
        for (let i = 0; i < 8; i++) pen.sprite(['.x.x.', 'xxxxx', 'x.x.x'], 3 + step + (i % 4) * 8, 3 + Math.floor(i / 4) * 6 + n, { x: n ? 'lime' : i < 4 ? 'yellow' : 'pink' });
        const at = Math.round(w / 2 + Math.sin(time * 1.1 + n) * (w / 2 - 6));
        pen.rect(at - 3, h - 4, 7, 2, 'white');
        pen.rect(at, h - 6, 1, 2, 'white');
        pen.rect(at, h - 7 - Math.floor((time * 40) % (h - 8)), 1, 3, 'red');
      });
    }
    // Lights on a string, and a lamp with a life of its own
    for (let i = 0; i < 19; i++) disc(pen, 4 + i * 14, 18 + Math.round(Math.sin((i % 5) * 0.785) * 7), 1.6, (Math.floor(time * 1.6) + i) % 4 ? (['red', 'yellow', 'lime', 'sky'] as const)[i % 4] : 'white');
    pen.rect(173, 91, 14, 27, 'black');
    pen.rect(174, 92, 12, 20, 'purple');
    pen.rect(174, 112, 12, 5, 'silver');
    for (let i = 0; i < 3; i++) disc(pen, 180 + Math.sin(time * 0.8 + i * 2) * 2.5, 102 + Math.sin(time * 0.45 + i * 2.1) * 7, 3 - i * 0.5, 'pink');
  },
  spots: [{ x: 128, y: 74, s: 0.95, wide: 30 }, { x: 72, y: 115, s: 1.2, wide: 14 }, { x: 225, y: 46, s: 1.15, wide: 25 }, { x: 128, y: 153, s: 1.25 }, { x: 180, y: 158, s: 1.33 }, { x: 30, y: 130, s: 1.15, wide: 40 }],
  ride: {
    name: 'A radio car', x: 134, y: 150, s: 1.3, by: 58, every: 4.6,
    draw: (pen, x, y, way, time) => {
      const hop = Math.floor(time * 12) % 2;
      pen.rect(x - 19, y - 1 - hop, 38, 7, 'black');
      pen.rect(x - 18, y - hop, 36, 5, 'red');
      pen.rect(x - 18, y - hop, 36, 1, 'pink');
      pen.rect(x + way * 15 - 2, y + 1 - hop, 4, 2, 'yellow');
      pen.rect(x - 8, y + 1 - hop, 16, 2, 'white');
      for (const dx of [-12, 12]) { disc(pen, x + dx, y + 6, 5, 'black'); disc(pen, x + dx, y + 6, 2, 'silver'); pen.rect(x + dx + (Math.floor(time * 10) % 2 ? 2 : -3), y + 6, 1, 1, 'white'); }
      line(pen, x - way * 16, y - 1, x - way * 20, y - 20, 'black');
      disc(pen, x - way * 20, y - 21, 1.5, 'yellow');
    }
  }
};

// ---- Hawaii
const palm = (s: Sheet, x: number, foot: number, high: number, lean: number, size: number) => {
  for (let i = 0; i <= high; i++) { const t = i / high, at = x + lean * t * t, w = size * (1.5 - t * 0.7); s.rect(at - w / 2, foot - i, w, 1, i % 5 ? 'brown' : 'black'); s.rect(at + w / 2 - 1, foot - i, 1, 1, 'orange'); }
  const tx = x + lean, ty = foot - high;
  for (const [dx, dy, drop] of [[-30, -8, 24], [-24, -16, 14], [-9, -20, 5], [11, -19, 6], [26, -13, 15], [31, -4, 25], [-15, 4, 22], [17, 6, 20]]) for (let i = 0; i <= 26; i++) {
    const t = i / 26, px = tx + dx * size * 0.3 * t, py = ty + dy * size * 0.3 * t + drop * size * 0.26 * t * t, leaf = (1 - t) * size * 0.9 + 1;
    s.rect(px, py, 1.5, leaf, i % 3 ? 'green' : 'black');
    s.rect(px, py, 1.5, 1, t < 0.8 ? 'lime' : 'green');
  }
  for (const [dx, dy] of [[-3, 2], [2, 3], [0, 0]]) s.oval(tx + dx, ty + dy, size * 0.4, size * 0.4, 'brown');
};
const hawaii: Stop = {
  name: 'Hawaii', says: 'The sun is in no hurry here', drink: 'pink', wind: 4, blows: 'Breeze', ends: { y: 122, in: 'water' }, air: { inks: ['pink', 'white'], many: 9, falls: 7, size: 2 },
  paint: s => {
    s.rect(0, 0, W, 71, down(-6, 72, 'blue', 'purple', 'pink', 'orange', 'yellow'));
    // Long clouds, lit from below
    for (const [x, y, w] of [[36, 20, 60], [150, 13, 74], [196, 34, 50], [84, 40, 40], [20, 50, 34]]) s.rect(x - w, y - 4, w * 2, 9, (px, py) => { const d = Math.abs(px - x) / w, body = (1 - d * d) * 4 * (0.6 + rough(px / 9, y) * 0.9); return py > y - body && py < y + body * 0.45 ? (py > y ? 'yellow' : mixed(px, py, 0.4) ? 'orange' : 'pink') : undefined; });
    s.oval(164, 66, 21, 21, down(44, 72, 'white', 'yellow', 'yellow'));
    // The old crater, and an island behind it
    s.ridge(x => 70 - 13 * Math.exp(-(((x - 226) / 30) ** 2)) - rough(x / 7) * 3, 71, 'purple', 180);
    s.ridge(x => { const a = x / 96; return 72 - (a < 0.1 ? 22 + a * 90 : a < 0.62 ? 31 - (a - 0.1) * 24 + rough(x / 5) * 3 : a < 0.74 ? 19 + (a - 0.62) * 60 : 26 - (a - 0.74) * 78); }, 71, (x, y, deep) => (deep < 2 ? 'orange' : (x + Math.round(hills(x / 4, 2) * 5) + deep) % 11 < 3 ? 'black' : mixed(x, y, 0.5) ? 'purple' : 'teal'), 0, 110);
    // The sea, and the sun on it
    s.rect(0, 70, W, 54, (x, y) => {
      const t = (y - 70) / 54, wave = Math.sin(y * (3.2 - t * 2) + Math.sin(x / (9 + t * 20) + y) * 1.7), lit = Math.abs(x - 164 + Math.sin(y * 1.9) * 5) < 9 + t * 21;
      return lit && wave > -0.1 ? (wave > 0.55 ? 'white' : 'yellow') : lit && wave > -0.5 ? 'orange' : wave > 0.9 ? 'pink' : blend(['purple', 'blue', 'teal', 'sky'], t + wave * 0.06, x, y);
    });
    s.rect(0, 70, W, 1, 'orange');
    // Wet sand, then dry
    s.ridge(x => 118 + Math.sin(x / 23) * 3 + Math.sin(x / 9) * 1.2, H, (x, y, deep) => (deep < 2 ? 'white' : deep < 9 ? (mixed(x, y, 0.5) ? 'brown' : 'orange') : undefined));
    s.ridge(x => 127 + Math.sin(x / 23) * 3 + Math.sin(x / 9) * 1.2, H, (x, y, deep) => { const size = sizeOn(y), dune = Math.sin(((x - 128) / size) * 0.09 + (300 / size) * 0.33 + rough(x / 30, y / 12) * 5); return dune > 0.72 ? 'orange' : deep < 5 && mixed(x, y, 0.4) ? 'orange' : mixed(x, y, dune > 0.3 ? 0.24 : 0.06) ? 'orange' : 'yellow'; });
    // A tiki bar, open till the sun is gone
    shadow(s, 218, 160, 46, 7, 'brown', 0.6);
    for (const x of [182, 246]) { s.rect(x, 62, 5, 98, 'brown'); for (let y = 64; y < 160; y += 9) s.rect(x, y, 5, 1, 'black'); s.rect(x + 1, 62, 1, 98, 'orange'); }
    s.rect(187, 74, 59, 40, mix('black', 'brown', 0.35)); for (const [x, ink, high] of [[192, 'lime', 10], [199, 'red', 8], [206, 'sky', 11], [213, 'yellow', 9], [222, 'pink', 10], [230, 'white', 8], [237, 'orange', 11]] as const) { s.rect(x, 92 - high, 4, high, ink); s.rect(x + 1, 89 - high, 2, 3, ink); } s.rect(188, 92, 58, 2, 'orange');
    s.poly([[176, 112], [254, 112], [257, 119], [173, 119]], 'orange'); s.line(176, 112, 254, 112, 'yellow'); s.rect(173, 119, 84, 3, 'brown');
    s.rect(178, 122, 74, 38, (x, y) => (x % 6 === 0 ? 'black' : x % 6 < 3 ? 'orange' : mixed(x, y, 0.3) ? 'black' : 'brown')); for (const y of [130, 148]) s.rect(178, y, 74, 2, 'yellow');
    s.ridge(x => 42 + Math.abs(x - 215) * 0.36, 76, (x, y, deep) => (y > 68 + chance(x, 7) * 7 ? undefined : (x + Math.floor(chance(x) * 3)) % 4 === 0 || deep % 9 === 0 ? 'brown' : deep < 2 ? 'yellow' : mixed(x, y, 0.3) ? 'orange' : 'yellow'), 166, 256);
    // Boards to borrow, a rock, and a stump
    for (const [x, ink, on] of [[20, 'sky', 'white'], [36, 'red', 'yellow']] as const) { shadow(s, x + 6, 151, 12, 3, 'brown', 0.6); s.oval(x, 118, 8, 36, 'black'); s.oval(x, 118, 7, 35, ink); s.rect(x - 1, 84, 2, 68, on); s.oval(x, 106, 4, 5, on); s.oval(x, 106, 2, 3, ink); }
    shadow(s, 92, 149, 27, 5, 'brown', 0.6); s.ridge(x => 148 - 19 * Math.sqrt(Math.max(0, 1 - ((x - 90) / 24) ** 2)) + rough(x / 4) * 3, 149, (x, y, deep) => (deep < 2 ? 'mist' : blend(['silver', 'slate', 'black'], (x - 62) / 60 + deep / 50, x, y)), 66, 114);
    s.rect(74, 130, 32, 3, 'silver');
    palm(s, -2, 176, 128, 30, 11);
    palm(s, 60, 126, 70, 12, 5);
    // Shells, and who lives in one
    for (const [x, y, ink] of [[120, 176, 'pink'], [66, 184, 'white'], [196, 182, 'pink']] as const) { s.oval(x, y, 4, 3, ink); s.rect(x - 1, y - 2, 1, 4, 'brown'); }
  },
  live: (pen, time) => {
    for (let i = 0; i < 9; i++) pen.rect(Math.round(150 + ((i * 37 + Math.floor(time * 3) * 11) % 34)), 74 + ((i * 13 + Math.floor(time * 3) * 7) % 42), 4 + (i % 3) * 2, 1, i % 2 ? 'white' : 'yellow');
    const in_ = Math.sin(time * 0.9) * 2;
    for (let x = 104; x < 172; x += 4) pen.rect(x, Math.round(118 + Math.sin(x / 23) * 3 + Math.sin(x / 9 + time) * 1.2 + in_), 4, 2, 'white');
    // Torches
    for (const x of [150, 54]) {
      pen.rect(x - 1, 112, 3, 46, 'brown');
      pen.rect(x - 3, 106, 7, 7, 'black');
      for (let i = 0; i < 4; i++) { const high = 8 + Math.round(Math.sin(time * 11 + i * 2 + x) * 3); pen.rect(x - 3 + i * 2, 107 - high, 2, high, i % 3 ? 'yellow' : 'orange'); }
    }
    for (let i = 0; i < 3; i++) { const x = ((time * 9 + i * 15) % 330) - 30, y = 24 + i * 5 + Math.sin(time * 2 + i) * 2, flap = Math.round(Math.sin(time * 6 + i) * 2); for (const d of [-1, 1]) line(pen, x, y, x + d * 5, y - flap, 'black'); }
  },
  spots: [{ x: 90, y: 131, s: 1.15, wide: 16 }, { x: 196, y: 116, s: 1.25, wide: 22 }, { x: 214, y: 45, s: 1.1, wide: 8 }, { x: 128, y: 142, s: 1.09 }, { x: 150, y: 162, s: 1.39 }, { x: 234, y: 116, s: 1.25, wide: 22 }],
  ride: {
    name: 'A board on a wave', x: 124, y: 101, s: 0.95, by: 66, every: 6.4, bobs: 3,
    draw: (pen, x, y, way, time) => {
      // The wave it is on, curling after it
      for (let i = -34; i <= 30; i++) { const high = Math.round(11 * Math.exp(-(((i * way + 8) / 17) ** 2)) + Math.sin(time * 5 + i / 3)); pen.rect(x + i, y + 3 - high + 5, 1, high + 3, 'sky'); pen.rect(x + i, y + 3 - high + 4, 1, 2, 'white'); }
      for (let i = 0; i < 8; i++) pen.rect(Math.round(x - way * (20 + ((time * 30 + i * 6) % 22))), Math.round(y + 2 - Math.abs(Math.sin(time * 6 + i)) * 7), 2, 1, 'white');
      for (let i = -17; i <= 17; i++) { const up = i * way > 11 ? (i * way - 11) * 0.5 : 0; pen.rect(x + i, Math.round(y - up), 1, 4, 'black'); pen.rect(x + i, Math.round(y - up), 1, 3, i % 9 < 2 && i % 9 > -2 ? 'red' : 'yellow'); }
    }
  }
};

// ---- The mountain
/** A peak of two sides, the light one and the one in the shade */
export const peak = (s: Sheet, x: number, top: number, foot: number, wide: number, snow: number, inks: { light: Ink; dark: Ink; snow?: Ink; shade?: Ink }, seed: number) => {
  const edge = (px: number) => top + (Math.abs(px - x) / wide) * (foot - top) + (rough(px / 6, seed) - 0.5) * 11 * Math.min(1, Math.abs(px - x) / 12);
  s.ridge(edge, foot, (px, py, deep) => {
    // A rib down the middle of it, and smaller ones off that, each with a side in the sun
    const rib = x + Math.sin((py - top) / 11 + seed) * 5 + (py - top) * 0.1, off = px - rib, fold = (Math.abs(off) * 0.9 + (py - top) * 0.55 + rough(px / 8, py / 8 + seed) * 9) % 19, lit = off < 0 ? fold > 4 : fold > 15;
    const finger = Math.abs(((px * 0.9 + seed * 5) % 15) - 7.5) / 7.5, cold = deep + Math.abs(px - x) * 0.22 < snow * (0.62 + finger * 0.5 + rough(px / 4, seed) * 0.3);
    return cold ? (lit ? inks.snow ?? 'white' : inks.shade ?? 'sky') : lit ? inks.light : inks.dark;
  }, Math.round(x - wide), Math.round(x + wide));
};
export const pine = (s: Sheet, x: number, foot: number, high: number, ink: Ink, snow?: Ink) => {
  s.rect(x - 1, foot - 3, 2, 4, 'brown');
  for (let i = 0; i < high; i++) { const part = i / high, half = ((i % (high / 4)) / (high / 4)) * high * 0.13 + part * high * 0.19; s.rect(x - half, foot - 2 - high + i, half * 2 + 1, 1, ink); if (snow && i % Math.round(high / 4) > high / 7) s.rect(x - half, foot - 2 - high + i, half * 0.7, 1, snow); }
};
const mountain: Stop = {
  name: 'Mountain Top', says: 'Worth every step up', drink: 'brown', wind: 6, blows: 'Wind', ends: { y: 132 }, air: { inks: ['white', 'mist'], many: 26, falls: 26, size: 2 },
  paint: s => {
    s.rect(0, 0, W, 110, down(0, 92, 'blue', 'sky', 'sky', 'white', 'yellow'));
    for (const [x, y, w] of [[60, 20, 40], [214, 30, 46]]) s.rect(x - w, y - 7, w * 2, 12, (px, py) => { const d = (px - x) / w, high = (1 - d * d) * 7 * (0.5 + rough(px / 7, y)); return py > y - high && py < y + 3 - Math.abs(d) * 3 ? (py > y ? 'mist' : 'white') : undefined; });
    // Three rows of them, paler the further
    for (const [x, top, wide] of [[18, 52, 50], [92, 44, 54], [168, 55, 46], [236, 42, 56]]) peak(s, x, top, 112, wide, 60, { light: 'mist', dark: 'silver', snow: 'white', shade: 'mist' }, x);
    peak(s, 62, 30, 124, 78, 46, { light: 'silver', dark: 'slate', snow: 'white', shade: 'silver' }, 4);
    peak(s, 196, 16, 126, 94, 58, { light: 'purple', dark: 'slate', snow: 'white', shade: 'purple' }, 11);
    // Mist in the valley, and the woods
    s.ridge(x => 104 + rough(x / 20, 4) * 10, 134, (x, y, deep) => (mixed(x, y, 0.35 + deep * 0.05) ? 'white' : undefined));
    for (let i = 0; i < 52; i++) pine(s, i * 5 + chance(i) * 4, 128 + chance(i, 2) * 8, 12 + chance(i, 5) * 9, i % 3 ? 'teal' : 'green');
    // The ledge: rock, and snow on it
    s.ridge(x => 133 + rough(x / 12, 8) * 6 - (x < 60 ? (60 - x) * 0.34 : 0) - (x > 206 ? (x - 206) * 0.36 : 0), H, (x, y, deep) => (deep < 2 ? 'white' : rough(x / 17 + 3, y / 7) > 0.63 ? (rough(x / 17 + 3, (y - 2) / 7) <= 0.63 ? 'silver' : mixed(x, y, 0.3) ? 'black' : 'slate') : mixed(x, y, Math.min(0.6, Math.max(0, rough(x / 34, y / 10 + 9) - 0.38) * 2)) ? 'sky' : 'white'));
    // Cairns, a post for those who made it, and somebody's pack
    for (const [x, y, n, w] of [[88, 152, 4, 30], [30, 148, 3, 40]]) { shadow(s, x + 3, y, w * 0.62, 4, 'blue', 0.5); for (let i = 0; i < n; i++) { const r = (w / 2) * (1 - i * 0.14); s.oval(x + (i % 2 ? 1 : -1), y - 4 - i * 7.4, r, 4.6, 'black'); s.oval(x + (i % 2 ? 1 : -1), y - 4 - i * 7.4, r - 1, 3.8, round(x - 3, y - 4 - i * 7.4, r, ['mist', 'silver', 'slate', 'black'], -0.4, -0.9, 5)); } s.rect(x - w * 0.24, y - n * 7.4 - 1, w * 0.48, 2, 'white'); }
    shadow(s, 226, 168, 16, 3, 'blue', 0.5); s.rect(222, 98, 6, 70, 'brown'); s.rect(222, 98, 1, 70, 'orange'); s.rect(219, 95, 12, 4, 'white'); for (const [y, d, says] of [[104, 1, 'TOP'], [118, -1, 'HOME']] as const) { s.poly(d > 0 ? [[206, y], [244, y], [250, y + 5], [244, y + 11], [206, y + 11]] : [[246, y], [208, y], [202, y + 5], [208, y + 11], [246, y + 11]], 'black'); s.poly(d > 0 ? [[207, y + 1], [243, y + 1], [248, y + 5], [243, y + 10], [207, y + 10]] : [[245, y + 1], [209, y + 1], [204, y + 5], [209, y + 10], [245, y + 10]], 'orange'); s.text(says, 212, y + 2, 'black'); }
    shadow(s, 176, 158, 20, 4, 'blue', 0.5); s.oval(174, 142, 15, 16, 'black'); s.oval(174, 142, 14, 15, round(174, 142, 14, ['orange', 'red', 'red', 'brown'])); s.rect(162, 128, 24, 6, 'black'); s.rect(163, 126, 22, 6, 'yellow'); s.rect(163, 130, 22, 2, 'orange'); s.rect(167, 143, 14, 11, 'brown'); s.rect(167, 143, 14, 1, 'orange'); s.rect(172, 147, 4, 2, 'yellow');
  },
  live: (pen, time, wind) => {
    // Flags on a line, that go with the wind, and somebody at home up here
    const way = wind || 0.6;
    for (let i = 0; i < 15; i++) {
      const t = i / 14, x = 30 + t * 180, y = 112 - t * 24 + Math.sin(t * Math.PI) * 15;
      pen.rect(Math.round(x), Math.round(y), 14, 1, 'black');
      const lean = Math.round(way * 0.7 + Math.sin(time * (3 + Math.abs(way)) + i) * 1.6);
      for (let d = 0; d < 8; d++) pen.rect(Math.round(x + 2 + (lean * d) / 8), Math.round(y) + 1 + d, 8, 1, (['blue', 'white', 'red', 'lime', 'yellow'] as const)[i % 5]);
    }
    const a = time * 0.3, x = 120 + Math.cos(a) * 70, y = 34 + Math.sin(a * 2) * 9, flap = Math.sin(time * 3) > 0.4 ? 3 : 1;
    for (const d of [-1, 1]) { line(pen, x, y, x + d * 8, y - flap, 'black'); line(pen, x, y + 1, x + d * 8, y - flap + 1, 'brown'); }
  },
  spots: [{ x: 88, y: 121, s: 1.15, wide: 14 }, { x: 29, y: 125, s: 1.2, wide: 17 }, { x: 174, y: 128, s: 1.2, wide: 13 }, { x: 225, y: 96, s: 1.2, wide: 7 }, { x: 128, y: 148, s: 1.18 }, { x: 128, y: 160, s: 1.36 }],
  ride: {
    name: 'A goat, at home here', x: 128, y: 134, s: 1.15, by: 64, every: 7, bobs: 1,
    draw: (pen, x, y, way, time) => {
      const go = Math.sin(time * 9) * 3, f = (dx: number) => x + dx * way;
      for (const [dx, d] of [[-10, go], [-7, -go], [8, go], [11, -go]]) line(pen, f(dx), y + 11, f(dx) + d, y + 21, 'black');
      for (const [dx, d] of [[-11, go], [-8, -go], [7, go], [10, -go]]) { line(pen, f(dx), y + 11, f(dx) + d, y + 20, 'mist'); pen.rect(Math.round(f(dx) + d) - 1, y + 20, 2, 2, 'black'); }
      disc(pen, f(-7), y + 7, 8, 'black'); disc(pen, f(7), y + 7, 8, 'black'); pen.rect(x - 8, y - 1, 16, 15, 'black');
      disc(pen, f(-7), y + 7, 7, 'white'); disc(pen, f(7), y + 7, 7, 'white'); pen.rect(x - 8, y, 16, 13, 'white'); pen.rect(x - 11, y + 11, 22, 2, 'silver');
      disc(pen, f(17), y - 3, 6, 'black'); disc(pen, f(17), y - 3, 5, 'white'); pen.rect(way > 0 ? f(18) : f(18) - 6, y - 3, 6, 5, 'mist'); pen.rect(f(18), y - 5, 1, 2, 'black'); pen.rect(way > 0 ? f(22) : f(22) - 1, y - 1, 2, 1, 'black');
      for (let i = 0; i < 8; i++) pen.rect(Math.round(f(14 - i * 0.9)), Math.round(y - 8 - i + (i * i) / 12), 2, 2, i % 3 ? 'brown' : 'black');
      pen.rect(f(18), y + 2, 2, 5, 'mist');
    }
  }
};

// ---- A roof in the city
const towers = (s: Sheet, foot: number, seed: number, high: number, inks: { wall: Ink; dark: Ink; lit: readonly Ink[] }, often: number) => {
  for (let x = -6, i = 0; x < W; i++) {
    const wide = 13 + Math.floor(chance(i, seed) * 17), tall = high * (0.45 + chance(i, seed + 1) * 0.75), top = Math.round(foot - tall), kind = Math.floor(chance(i, seed + 2) * 5);
    s.rect(x, top, wide, foot - top, inks.wall);
    s.rect(x + wide - 3, top, 3, foot - top, inks.dark);
    if (kind === 0) { s.rect(x + wide / 2 - 4, top - 5, 8, 5, inks.wall); s.rect(x + wide / 2, top - 15, 1, 10, inks.wall); s.dot(x + Math.round(wide / 2), top - 16, 'red'); }
    if (kind === 1) for (let d = 0; d < 6; d++) s.rect(x + d, top - d, wide - d * 2, 1, inks.wall);
    if (kind === 2) s.poly([[x, top], [x + wide, top - 8], [x + wide, top]], inks.wall);
    for (let y = top + 3; y < foot; y += 4) for (let c = x + 2; c < x + wide - 4; c += 3) if (chance(c, y + seed) < often) s.rect(c, y, 2, 2, inks.lit[Math.floor(chance(y, c) * inks.lit.length)]);
    x += wide + (chance(i, seed + 4) < 0.3 ? 3 : 0);
  }
};
const roof: Stop = {
  name: 'City Rooftop', says: 'The quietest spot in town', drink: 'sky', wind: 5, blows: 'Wind', ends: { y: 128 }, air: { inks: ['silver', 'yellow'], many: 7, falls: 12, size: 2 },
  paint: s => {
    s.rect(0, 0, W, 130, down(0, 118, 'black', 'black', 'blue', 'purple', 'pink', 'orange'));
    for (let i = 0; i < 60; i++) s.dot(Math.floor(chance(i) * W), Math.floor(chance(i, 1) * 50), chance(i, 2) < 0.25 ? 'yellow' : 'white');
    s.oval(84, 34, 21, 21, (x, y) => (mixed(x, y, 0.25) && Math.hypot(x - 84, y - 34) > 18 ? undefined : rough(x / 9 + 4, y / 9) > 0.58 ? 'mist' : 'white'));
    towers(s, 130, 3, 78, { wall: 'purple', dark: 'blue', lit: ['pink', 'yellow'] }, 0.16);
    towers(s, 130, 21, 54, { wall: 'blue', dark: 'black', lit: ['yellow', 'orange', 'white'] }, 0.34);
    towers(s, 132, 40, 27, { wall: 'black', dark: 'black', lit: ['yellow', 'orange', 'sky'] }, 0.42);
    // The roof: tar paper, and a wall round its edge
    ground(s, 128, (x, z, _, px, py) => (Math.abs(x % 58) < 0.8 ? 'black' : Math.abs((z + 20) % 62) < 1.4 ? 'black' : mixed(px, py, 0.2 + 0.35 * rough(px / 11, py / 6)) ? 'black' : 'slate'));
    s.rect(0, 118, W, 5, 'silver'); s.rect(0, 118, W, 1, 'mist'); s.rect(0, 123, W, 11, (x, y) => (y === 128 || (x + (y > 128 ? 6 : 0)) % 12 === 0 ? 'black' : mixed(x, y, 0.3) ? 'red' : 'brown')); s.rect(0, 134, W, 3, 'black');
    // A tank for water, on legs
    for (const x of [188, 206, 226, 244]) { s.rect(x, 82, 4, 66, 'black'); s.rect(x, 82, 1, 66, 'slate'); } s.line(190, 88, 228, 142, 'slate'); s.line(228, 88, 190, 142, 'slate'); s.line(208, 88, 246, 142, 'black');
    s.rect(182, 78, 72, 6, 'black'); s.rect(182, 78, 72, 1, 'slate');
    s.rect(187, 34, 62, 45, (x, y) => (x % 7 === 0 ? 'black' : blend(['orange', 'brown', 'brown', 'black'], (x - 187) / 62, x, y))); for (const y of [42, 56, 70]) s.rect(187, y, 62, 2, 'slate');
    s.poly([[183, 35], [218, 12], [253, 35]], across(183, 253, 'silver', 'slate', 'black')); s.rect(183, 34, 70, 2, 'black');
    // The door to the stairs, left a little open
    s.rect(0, 72, 54, 88, (x, y) => (y % 7 === 0 || (x + (Math.floor(y / 7) % 2) * 7) % 14 === 0 ? 'black' : mixed(x, y, 0.35) ? 'brown' : 'red')); s.rect(-2, 66, 60, 7, 'slate'); s.rect(-2, 66, 60, 1, 'silver'); s.rect(54, 73, 4, 87, 'black');
    s.rect(14, 96, 26, 64, 'black'); s.rect(16, 98, 22, 62, 'teal'); s.rect(16, 98, 5, 62, 'yellow'); s.rect(33, 128, 3, 4, 'yellow'); s.rect(21, 88, 12, 4, 'black'); s.rect(22, 92, 10, 2, 'yellow');
    // What blows cold air, a plant somebody waters, and a chair
    shadow(s, 102, 160, 32, 5); block(s, 74, 122, 54, 8, 30, { top: 'mist', front: 'silver', edge: 'white' }, 4); s.rect(74, 159, 54, 1, 'black'); s.oval(92, 145, 12, 12, 'black'); s.rect(109, 134, 15, 20, 'slate'); for (let y = 135; y < 154; y += 3) s.rect(110, y, 13, 1, 'black');
    shadow(s, 168, 160, 15, 4); s.poly([[157, 144], [179, 144], [176, 160], [160, 160]], 'orange'); s.rect(156, 142, 24, 3, 'brown'); for (let i = 0; i < 26; i++) { const a = chance(i) * Math.PI, far = 5 + chance(i, 1) * 13; s.oval(168 + Math.cos(a) * far, 141 - Math.sin(a) * far, 4, 2.4, i % 3 ? 'green' : 'lime'); } for (const [x, y] of [[160, 133], [175, 130], [168, 125]]) s.oval(x, y, 2, 2, 'red');
  },
  live: (pen, time) => {
    for (let i = 0; i < 4; i++) { const a = time * 7 + (i * Math.PI) / 2; for (let d = 2; d < 11; d++) pen.rect(Math.round(92 + Math.cos(a + d * 0.06) * d), Math.round(145 + Math.sin(a + d * 0.06) * d), 2, 2, 'silver'); }
    for (let y = 136; y < 156; y += 4) pen.rect(81, y, 23, 1, 'slate');
    // Bulbs on a wire, windows that go on and off, and a plane going somewhere
    for (let i = 0; i < 12; i++) { const t = i / 11, x = 58 + t * 124, y = 72 + t * 8 + Math.sin(t * Math.PI) * 15; pen.rect(Math.round(x), Math.round(y) - 1, 11, 1, 'black'); disc(pen, x + 2, y + 2, 2, Math.floor(time * 1.3 + i * 0.7) % 7 ? 'yellow' : 'white'); }
    for (let i = 0; i < 9; i++) if (Math.floor(time * 0.5 + chance(i) * 9) % 3) pen.rect(62 + Math.floor(chance(i, 4) * 116), 104 + Math.floor(chance(i, 5) * 12), 2, 2, 'yellow');
    const x = ((time * 8) % 300) - 20;
    pen.rect(Math.round(x), 16, 2, 1, 'white');
    if (Math.floor(time * 2) % 2) pen.rect(Math.round(x) - 4, 16, 1, 1, 'red');
  },
  spots: [{ x: 102, y: 127, s: 1.25, wide: 26 }, { x: 28, y: 69, s: 1.2, wide: 28 }, { x: 130, y: 119, s: 0.9, wide: 50 }, { x: 226, y: 79, s: 1.1, wide: 6 }, { x: 136, y: 160, s: 1.36 }, { x: 218, y: 158, s: 1.33 }],
  ride: {
    name: 'A delivery drone', x: 124, y: 98, s: 1.05, by: 54, every: 5.4, bobs: 4,
    draw: (pen, x, y, way, time) => {
      pen.rect(x - 24, y + 4, 48, 2, 'black');
      pen.rect(x - 11, y, 22, 9, 'black'); pen.rect(x - 10, y + 1, 20, 7, 'silver'); pen.rect(x - 10, y + 1, 20, 1, 'white');
      pen.rect(x + way * 6 - 2, y + 4, 4, 3, 'red');
      for (const dx of [-23, 23]) { pen.rect(x + dx - 1, y - 1, 3, 6, 'black'); const wide = Math.floor(time * 20) % 2 ? 10 : 6; pen.rect(x + dx - wide, y - 3, wide * 2 + 1, 1, 'mist'); pen.rect(x + dx, y + 6, 1, 1, Math.floor(time * 3) % 2 ? 'lime' : 'red'); }
      for (const dx of [-7, 7]) pen.rect(x + dx, y + 9, 1, 4, 'black');
      pen.rect(x - 10, y + 13, 20, 1, 'black');
    }
  }
};

// ---- The canyon
/** Flat on top, in layers as it was laid down */
const LAYERS: readonly Ink[] = ['red', 'red', 'orange', 'red', 'brown', 'red', 'orange', 'orange', 'pink', 'red', 'brown'];
const mesa = (s: Sheet, left: number, right: number, top: number, foot: number, seed: number) => s.ridge(x => {
  const in_ = Math.min(x - left, right - x), step = in_ < 3 ? 1 : in_ < 7 ? 0.62 : in_ < 12 ? 0.38 : 0;
  return top + (foot - top) * step + rough(x / 5, seed) * 4;
}, foot, (x, y) => {
  const layer = LAYERS[Math.floor((y + rough(x / 14, seed) * 5) / 4.5) % LAYERS.length], split = rough(x / 3.1, seed + 4) > 0.62, shade = (x - left) / (right - left) > 0.66 + rough(y / 8, seed) * 0.14;
  return split && mixed(x, y, 0.7) ? 'brown' : shade ? (mixed(x, y, 0.55) ? 'purple' : layer === 'orange' || layer === 'pink' ? 'red' : 'brown') : layer;
}, left, right);
const canyon: Stop = {
  name: 'Red Canyon', says: 'Say hello, and it says it back', drink: 'lime', wind: 7, blows: 'Wind', air: { inks: ['orange', 'yellow'], many: 20, falls: 3, size: 2, long: true },
  paint: s => {
    s.rect(0, 0, W, 90, down(0, 84, 'blue', 'sky', 'sky', 'white', 'yellow'));
    s.oval(52, 22, 12, 12, 'white'); s.oval(52, 22, 10, 10, 'yellow');
    for (const [x, y, w] of [[126, 18, 30], [222, 11, 36]]) s.rect(x - w, y - 7, w * 2, 11, (px, py) => { const d = (px - x) / w, high = (1 - d * d) * 7 * (0.5 + rough(px / 6, y)); return py > y - high && py < y + 2 ? (py > y ? 'mist' : 'white') : undefined; });
    s.ridge(x => 74 - (x % 90 < 52 ? 11 : 3) - rough(x / 6, 2) * 3, 92, mix('pink', 'purple', 0.35));
    mesa(s, 66, 110, 40, 98, 5); mesa(s, 148, 168, 34, 98, 9); mesa(s, 122, 142, 54, 98, 2);
    mesa(s, 170, 290, 24, 112, 7); mesa(s, -40, 62, 46, 114, 12);
    // The river that did it all
    ground(s, 92, (x, z, _, px, py) => { const t = rough(x / 60 + 7, z / 90); return t > 0.6 && mixed(px, py, 0.7) ? 'red' : mixed(px, py, t * 0.55) ? 'brown' : Math.sin(z / 9 + rough(x / 40, z / 50) * 7) > 0.86 ? 'red' : 'orange'; });
    for (let y = 93; y < 128; y++) { const t = (y - 92) / 36, x = 138 + Math.sin(t * 5.4) * (10 + t * 48), w = 3 + t * 20; s.rect(x - w / 2 - 2, y, w + 4, 1, 'brown'); s.rect(x - w / 2, y, w, 1, (px, py) => (Math.sin(py * 2.3 + px / 7) > 0.72 ? 'white' : mixed(px, py, 0.4) ? 'sky' : 'teal')); }
    // An arch, older than anybody
    shadow(s, 60, 138, 52, 6, 'brown', 0.6);
    s.ridge(x => 74 + ((x - 58) / 46) ** 4 * 30 + rough(x / 7, 3) * 5, 138, (x, y) => { const hole = ((x - 62) / 25) ** 2 + ((y - 138) / 41) ** 2 < 1; return hole ? undefined : rough(x / 4, y / 9 + 2) > 0.66 ? 'brown' : x > 88 || (x < 62 && x > 48 && y > 104) ? (mixed(x, y, 0.5) ? 'brown' : 'red') : LAYERS[Math.floor((y + rough(x / 12, 1) * 6) / 5) % LAYERS.length]; }, 12, 104);
    // The line to the mine
    for (let i = 2; i < W; i += 12) s.rect(i, 142, 6, 4, 'black');
    s.rect(0, 141, W, 1, 'mist'); s.rect(0, 142, W, 2, 'slate');
    // Cactus, a fence, a barrel, and whoever didn't bring water
    const cactus = (x: number, foot: number, k: number) => { shadow(s, x + 3, foot, 11 * k, 3 * k, 'brown', 0.7); const arm = (x0: number, y0: number, w: number, high: number) => { s.rect(x0 - w / 2 - 1, y0 - high + w / 3, w + 2, high - w / 3, 'black'); s.oval(x0, y0 - high + w / 2, w / 2 + 1, w / 2 + 1, 'black'); s.oval(x0, y0 - high + w / 2, w / 2, w / 2, 'green'); s.rect(x0 - w / 2, y0 - high + w / 2, w, high - w / 2, (px, py) => ((px - Math.round(x0 - w / 2)) % 4 === 0 ? 'lime' : px > x0 + w * 0.2 ? 'teal' : mixed(px, py, 0.05) ? 'white' : 'green')); }; arm(x - 13 * k, foot - 26 * k, 6 * k, 20 * k); s.rect(x - 15 * k, foot - 29 * k, 15 * k, 6 * k, 'green'); arm(x + 12 * k, foot - 34 * k, 6 * k, 18 * k); s.rect(x, foot - 37 * k, 14 * k, 6 * k, 'green'); arm(x, foot, 11 * k, 66 * k); s.oval(x + 12 * k, foot - 53 * k, 2, 2, 'pink'); };
    cactus(206, 156, 1.1); cactus(131, 117, 0.5);
    for (const x of [224, 246]) { s.rect(x, 124, 6, 42, 'black'); s.rect(x + 1, 125, 4, 41, 'brown'); s.rect(x + 1, 125, 1, 41, 'orange'); } for (const y of [132, 146]) { s.line(218, y + 3, 256, y - 1, 'black', 5); s.line(218, y + 3, 256, y - 1, 'brown', 3); }
    shadow(s, 24, 172, 22, 5, 'brown', 0.7); s.ridge(x => 136 - 2 * Math.sqrt(Math.max(0, 1 - ((x - 22) / 16) ** 2)), 170, (x, y) => { const bulge = 16 + Math.sin(((y - 134) / 36) * Math.PI) * 3, d = Math.abs(x - 22) / bulge; return d > 1 ? undefined : d > 0.92 ? 'black' : y === 143 || y === 144 || y === 161 || y === 162 ? 'slate' : (x + 1) % 7 === 0 ? 'black' : x > 28 ? 'brown' : 'orange'; }, 2, 43); s.oval(22, 136, 16, 4, 'black'); s.oval(22, 136, 15, 3, 'orange');
    s.oval(168, 178, 7, 6, 'white'); s.rect(165, 181, 7, 6, 'white'); s.oval(165, 178, 2, 2, 'black'); s.oval(171, 178, 2, 2, 'black'); s.line(162, 175, 155, 170, 'white', 2); s.line(174, 175, 181, 170, 'white', 2); s.dot(168, 183, 'black');
  },
  live: (pen, time, wind) => {
    // Tumbleweed goes where the wind does
    const go = ((((time * (wind || 3) * 7) % 340) + 340) % 340) - 42, y = 148 - Math.abs(Math.sin(time * 3)) * 9;
    pen.rect(Math.round(go) - 7, 156, 14, 2, 'brown');
    for (let i = 0; i < 26; i++) { const a = i * 2.4 + time * Math.sign(wind || 1) * 4, r = 3 + (i % 4) * 2; pen.rect(Math.round(go + Math.cos(a) * r), Math.round(y + Math.sin(a) * r), 2, 1, i % 3 ? 'brown' : 'yellow'); }
    const a = time * 0.4; for (const [cx, cy, k] of [[120, 34, 1], [134, 42, -1]]) { const x = cx + Math.cos(a * k) * 24, y = cy + Math.sin(a) * 6; line(pen, x - 6, y - 2, x, y, 'black'); line(pen, x, y, x + 6, y - 2, 'black'); }
  },
  spots: [{ x: 58, y: 77, s: 1, wide: 24 }, { x: 22, y: 137, s: 1.35, wide: 14 }, { x: 206, y: 85, s: 1.2, wide: 5 }, { x: 128, y: 150, s: 1.21 }, { x: 236, y: 127, s: 1.3, wide: 14 }, { x: 88, y: 158, s: 1.33 }],
  ride: {
    name: 'A cart from the mine', x: 138, y: 118, s: 1.15, by: 60, every: 5,
    draw: (pen, x, y, _, time) => {
      for (let i = 0; i < 20; i++) { const half = 20 - Math.round(i * 0.3); pen.rect(x - half - 1, y - 2 + i, half * 2 + 2, 1, 'black'); pen.rect(x - half, y - 2 + i, half * 2, 1, i < 3 ? 'silver' : i % 9 === 5 ? 'slate' : 'brown'); }
      for (const [dx, ink] of [[-14, 'yellow'], [-8, 'yellow'], [9, 'yellow'], [15, 'orange']] as const) disc(pen, x + dx, y - 2, 4, ink);
      for (const dx of [-11, 11]) { disc(pen, x + dx, y + 19, 5, 'black'); disc(pen, x + dx, y + 19, 3, 'silver'); pen.rect(Math.round(x + dx + Math.cos(time * 7) * 2), Math.round(y + 19 + Math.sin(time * 7) * 2), 1, 1, 'black'); }
    }
  }
};
export const NEAR: readonly Stop[] = [cubicle, basement, hawaii, mountain, roof, canyon];
