// Cooking Alex's kitchens: ten of them, some of them outdoors, each with walls (or a tent) and a counter in any
// colour, and the tools on the counter as good as they have become. The first
// has seen better days (Alex: it is all to look cleaner and nicer as it is
// upgraded). Pure but for the pen.
import type { Ink, Pen } from '../pen';
import { disc, line } from '../shapes';
import { METAL, oval } from './art';
import type { StyleId, ToolId } from './menu';

/** The wall, down to the counter's top edge */
export const WALL = { w: 240, h: 100 };
const flower = (pen: Pen, x: number, y: number, ink: Ink) => {
  pen.rect(x, y, 1, 7, 'green');
  disc(pen, x + 0.5, y, 2, ink);
  pen.rect(x, y - 1, 1, 1, 'yellow');
};
const pane = (pen: Pen, x: number, y: number, w: number, h: number, sky: Ink, frame: Ink) => {
  pen.rect(x - 3, y - 3, w + 6, h + 6, 'black');
  pen.rect(x - 2, y - 2, w + 4, h + 4, frame);
  pen.rect(x, y, w, h, sky);
};
const tiles = (pen: Pen, y: number, rows: number, ink: Ink, gap: Ink, gone: readonly number[] = []) => {
  pen.rect(0, y, WALL.w, rows * 10, gap);
  for (let i = 0; i < rows * 16; i++) if (!gone.includes(i)) pen.rect((i % 16) * 15 + 1, y + Math.floor(i / 16) * 10 + 1, 14, 9, ink);
};
const STYLES: Record<StyleId, (pen: Pen, wall: Ink, time: number) => void> = {
  flat: (pen, wall, time) => {
    pen.rect(0, 0, 240, 100, wall);
    tiles(pen, 70, 3, 'white', 'silver', [3, 4, 20, 27, 41]);
    // Damp, cracks, and a window on a brick wall
    for (const [x, y, rx, ry] of [[206, 12, 24, 9], [220, 22, 13, 8]]) oval(pen, x, y, rx, ry, 'silver');
    for (const [x0, y0, x1, y1] of [[18, 0, 30, 22], [30, 22, 24, 38], [30, 22, 44, 30], [176, 40, 190, 58], [190, 58, 186, 69]]) line(pen, x0, y0, x1, y1, 'slate');
    pane(pen, 92, 18, 52, 38, 'red', 'silver');
    for (let i = 0; i < 6; i++) { pen.rect(92, 23 + i * 6, 52, 1, 'brown'); for (let j = 0; j < 5; j++) pen.rect(95 + j * 11 + (i % 2) * 5, 18 + i * 6, 1, 5, 'brown'); }
    pen.rect(117, 18, 2, 38, 'silver');
    pen.rect(60, 0, 1, 20, 'black');
    disc(pen, 60.5, 23, 4, 'yellow');
    pen.rect(58, 18, 5, 3, 'slate');
    // The tap, and its drip
    pen.rect(164, 84, 4, 16, 'slate');
    pen.rect(152, 82, 16, 4, 'slate');
    pen.rect(152, 84, 4, 6, 'slate');
    pen.rect(153, 90 + Math.floor((time * 9) % 9), 2, 2, 'sky');
  },
  cottage: (pen, wall) => {
    pen.rect(0, 0, 240, 100, wall);
    pen.rect(0, 0, 240, 8, 'brown');
    for (const x of [0, 76, 158, 232]) { pen.rect(x, 0, 8, 100, 'brown'); pen.rect(x, 0, 1, 100, 'black'); pen.rect(x + 2, 0, 1, 100, 'orange'); }
    pane(pen, 96, 22, 48, 44, 'sky', 'white');
    oval(pen, 108, 66, 18, 14, 'lime');
    oval(pen, 134, 66, 14, 10, 'green');
    pen.rect(96, 62, 48, 4, 'green');
    pen.rect(119, 22, 2, 44, 'white');
    for (const [x, by] of [[94, 1], [146, -1]]) for (let i = 0; i < 12; i++) pen.rect(by > 0 ? x : x - 13 + i, 20 + i * 2, 13 - i, 2, i % 3 ? 'red' : 'white');
    pen.rect(92, 68, 56, 6, 'brown');
    for (let i = 0; i < 8; i++) flower(pen, 96 + i * 7, 62 - (i % 2) * 2, (['pink', 'red', 'yellow', 'white'] as const)[i % 4]);
    pen.rect(14, 40, 56, 3, 'orange');
    (['red', 'yellow', 'green', 'purple'] as const).forEach((ink, i) => { pen.rect(18 + i * 13, 28, 9, 12, 'white'); pen.rect(19 + i * 13, 31, 7, 8, ink); pen.rect(18 + i * 13, 26, 9, 2, 'brown'); });
    pen.rect(172, 22, 52, 2, 'black');
    for (const [x, r] of [[182, 7], [198, 8], [215, 6]]) { pen.rect(x, 22, 1, 12, 'black'); disc(pen, x, 34 + r, r, 'orange'); disc(pen, x, 34 + r, r - 2, 'brown'); }
  },
  diner: (pen, wall, time) => {
    pen.rect(0, 0, 240, 100, wall);
    for (let i = 0; i < 48; i++) pen.rect((i % 24) * 10 + (i >= 24 ? 5 : 0), 80 + Math.floor(i / 24) * 6, 5, 6, 'black');
    for (let i = 0; i < 48; i++) pen.rect((i % 24) * 10 + (i >= 24 ? 0 : 5), 80 + Math.floor(i / 24) * 6, 5, 6, 'white');
    for (const y of [76, 93]) { pen.rect(0, y, 240, 3, 'silver'); pen.rect(0, y, 240, 1, 'white'); }
    // The sign blinks now and then
    const on = Math.floor(time * 3) % 11 !== 0;
    pen.rect(78, 18, 84, 38, 'black');
    pen.frame(80, 20, 80, 34, on ? 'pink' : 'slate');
    pen.middle('Eat here', 120, 27, on ? 'yellow' : 'slate', true);
    pen.middle('or don\'t', 120, 40, on ? 'sky' : 'slate');
    for (const x of [36, 204]) { pen.rect(x, 0, 1, 14, 'black'); for (let i = 0; i < 9; i++) pen.rect(x - 4 - i, 14 + i, 9 + i * 2, 1, i ? 'red' : 'white'); pen.rect(x - 4, 23, 9, 2, 'yellow'); }
    // A jukebox in the corner
    pen.rect(6, 48, 26, 28, 'black');
    disc(pen, 19, 50, 12.5, 'purple');
    pen.rect(8, 50, 22, 26, 'purple');
    pen.rect(12, 54, 14, 9, 'yellow');
    for (let i = 0; i < 5; i++) pen.rect(12 + i * 3, 66, 2, 8, 'orange');
    pen.rect(196, 60, 30, 16, 'red');
    pen.rect(196, 60, 30, 3, 'white');
  },
  seaside: (pen, wall, time) => {
    pen.rect(0, 0, 240, 100, wall);
    for (let y = 9; y < 100; y += 10) pen.rect(0, y, 240, 1, 'silver');
    pane(pen, 58, 14, 124, 52, 'sky', 'white');
    disc(pen, 158, 26, 7, 'yellow');
    oval(pen, 86, 24, 11, 3, 'white');
    oval(pen, 93, 21, 8, 3, 'white');
    pen.rect(58, 42, 124, 16, 'blue');
    for (let i = 0; i < 9; i++) pen.rect(60 + ((i * 29 + Math.floor(time * 5)) % 116), 44 + ((i * 5) % 13), 6, 1, 'sky');
    pen.rect(58, 58, 124, 8, 'yellow');
    const sail = 70 + ((time * 3) % 90);
    for (let i = 0; i < 9; i++) pen.rect(Math.round(sail) + 1, 32 + i, 1 + Math.floor(i * 0.9), 1, 'white');
    pen.rect(Math.round(sail) - 4, 42, 13, 2, 'red');
    pen.rect(119, 14, 2, 52, 'white');
    for (const [x, y] of [[28, 38]]) { disc(pen, x, y, 14, 'red'); for (const [dx, dy] of [[-14, -3], [8, -3], [-3, -14], [-3, 8]]) pen.rect(x + dx, y + dy, 6, 6, 'white'); disc(pen, x, y, 7, wall); }
    pen.sprite(['....p....', '...ppp...', 'ppppppppp', '.ppppppp.', '..ppppp..', '.ppp.ppp.', '.p.....p.'], 206, 28, { p: 'orange' });
    pen.sprite(['..www..', '.wpwpw.', 'wpwpwpw', 'wpwpwpw', '.wwwww.'], 200, 50, { w: 'white', p: 'pink' });
  },
  rooftop: (pen, wall, time) => {
    pen.rect(0, 0, 240, 100, 'black');
    pen.rect(0, 40, 240, 40, 'purple');
    for (let y = 30; y < 40; y += 2) pen.rect(0, y, 240, 1, 'purple');
    for (let i = 0; i < 26; i++) if (Math.floor(time * 2 + i * 1.7) % 7) pen.rect((i * 53) % 238, (i * 17) % 34, 1, 1, i % 4 ? 'white' : 'yellow');
    disc(pen, 206, 20, 9, 'yellow');
    disc(pen, 202, 18, 7, 'black');
    [[0, 34, 26], [24, 46, 20], [42, 26, 24], [68, 52, 26], [92, 38, 18], [110, 20, 22], [134, 44, 26], [158, 30, 20], [180, 50, 26], [206, 36, 34]].forEach(([x, top, w], b) => {
      pen.rect(x, top, w, 80 - top, b % 2 ? 'blue' : 'slate');
      for (let i = 0; i < 24; i++) if ((i * 7 + b * 5) % 5 > 1 && top + 4 + Math.floor(i / 3) * 6 < 76) pen.rect(x + 3 + (i % 3) * Math.floor((w - 4) / 3), top + 4 + Math.floor(i / 3) * 6, 3, 3, (i + b) % 7 ? 'yellow' : 'orange');
    });
    pen.rect(0, 80, 240, 20, wall);
    pen.rect(0, 80, 240, 2, 'white');
    for (let i = 0; i < 16; i++) {
      const x = i * 16, y = 6 + Math.round(Math.sin(((i % 5) / 4) * Math.PI) * 7);
      pen.rect(x, y - 2, 16, 1, 'slate');
      disc(pen, x + 4, y + 1, 2, (['red', 'yellow', 'lime', 'sky', 'pink'] as const)[(i + Math.floor(time * 2)) % 5]);
    }
  },
  truck: (pen, wall, time) => {
    pen.rect(0, 0, 240, 100, wall);
    // Out of the hatch, the street
    pane(pen, 50, 18, 140, 48, 'sky', 'silver');
    oval(pen, 78, 27, 10, 3, 'white');
    oval(pen, 160, 24, 12, 3, 'white');
    [[52, 34, 22], [76, 28, 18], [96, 38, 24], [122, 30, 20], [144, 36, 20], [166, 27, 23]].forEach(([x, top, w], b) => {
      pen.rect(x, top, w, 58 - top, (['orange', 'teal', 'pink', 'mist', 'red', 'blue'] as const)[b]);
      for (let i = 0; i < 6; i++) pen.rect(x + 4 + (i % 2) * 8, top + 4 + (i >> 1) * 8, 4, 4, 'white');
    });
    pen.rect(50, 56, 140, 10, 'slate');
    for (let i = 0; i < 6; i++) pen.rect(54 + i * 24, 61, 12, 1, 'white');
    pen.within(50, 18, 140, 48, street => {
      const x = Math.round((time * 26) % 220) - 40;
      street.rect(x, 34, 28, 8, 'red');
      street.rect(x + 6, 29, 15, 6, 'red');
      street.rect(x + 8, 30, 5, 4, 'white');
      street.rect(x + 15, 30, 4, 4, 'white');
      for (const d of [6, 21]) disc(street, x + d, 42, 3, 'black');
    });
    for (let i = 0; i < 10; i++) { pen.rect(46 + i * 15, 9, 15, 12, i % 2 ? 'white' : 'red'); pen.rect(48 + i * 15, 21, 11, 2, i % 2 ? 'white' : 'red'); }
    pen.rect(44, 68, 152, 4, 'silver');
    pen.rect(44, 71, 152, 1, 'black');
    // The specials, and a fridge covered in magnets
    pen.rect(6, 16, 34, 46, 'brown');
    pen.rect(8, 18, 30, 42, 'black');
    pen.middle('Menu', 23, 21, 'yellow');
    for (let i = 0; i < 5; i++) { pen.rect(11, 33 + i * 5, 14 - (i % 3) * 2, 1, 'white'); pen.rect(31, 33 + i * 5, 4, 1, 'lime'); }
    pen.rect(200, 12, 34, 88, 'black');
    pen.rect(201, 13, 32, 87, 'white');
    pen.rect(201, 40, 32, 1, 'slate');
    for (const y of [28, 46]) pen.rect(204, y, 2, 9, 'slate');
    for (const [x, y, ink] of [[212, 18, 'red'], [222, 22, 'sky'], [214, 30, 'yellow'], [225, 48, 'pink'], [213, 54, 'lime'], [220, 64, 'orange']] as const) pen.rect(x, y, 5, 4, ink);
    for (let x = 4; x < 196; x += 16) pen.rect(x, 78, 2, 2, 'silver');
  },
  camp: (pen, wall, time) => {
    pen.rect(0, 0, 240, 62, 'sky');
    disc(pen, 206, 16, 9, 'yellow');
    for (const [x, y, w] of [[46, 14, 14], [56, 11, 9], [140, 20, 12]]) oval(pen, x, y, w, 4, 'white');
    for (const [x, r] of [[30, 60], [120, 74], [214, 62]]) oval(pen, x, 78, r, 34, 'teal');
    pen.rect(0, 62, 240, 38, 'lime');
    for (let i = 0; i < 30; i++) pen.rect((i * 47) % 236, 68 + ((i * 13) % 30), 3, 1, 'green');
    // Pines
    for (const [x, foot, by] of [[12, 70, 1.2], [34, 66, 0.9], [214, 70, 1.3], [190, 65, 0.9], [232, 64, 0.9], [158, 63, 0.7]]) {
      pen.rect(x - 2, foot - 6, 4, 7, 'brown');
      for (let i = 0; i < 36 * by; i++) { const w = Math.round((((i % (12 * by)) + 3) * 0.8 + i * 0.16) * by); pen.rect(x - w, Math.round(foot - 42 * by + i), w * 2, 1, 'green'); }
    }
    // The tent, in whatever colour the walls would be
    for (let i = 0; i < 44; i++) { const w = Math.round(i * 0.95); pen.rect(88 - w - 1, 34 + i, w * 2 + 2, 1, 'black'); pen.rect(88 - w, 34 + i, w * 2, 1, i % 12 === 11 ? 'silver' : wall); }
    for (let i = 0; i < 28; i++) pen.rect(88 - Math.round(i * 0.42), 50 + i, Math.round(i * 0.84) + 1, 1, 'black');
    pen.rect(87, 30, 2, 5, 'brown');
    // A fire, with a log to sit on
    pen.rect(126, 78, 26, 5, 'brown');
    pen.rect(130, 75, 18, 4, 'brown');
    for (let i = 0; i < 6; i++) { const h = 8 + ((i * 5 + Math.floor(time * 11)) % 8); pen.rect(129 + i * 3, 77 - h, 4, h, 'orange'); pen.rect(130 + i * 3, 77 - (h >> 1), 2, h >> 1, 'yellow'); }
    for (let i = 0; i < 3; i++) { const up = (time * 9 + i * 14) % 42; disc(pen, 139 + Math.sin(up * 0.2 + i) * 4, 62 - up, 2 + up * 0.06, 'white'); }
    pen.rect(162, 74, 30, 7, 'brown');
    oval(pen, 192, 77.5, 3, 3.5, 'orange');
    pen.sprite(['b...b', '.b.b.', '..b..'], 112 + Math.round(Math.sin(time * 0.6) * 12), 12, { b: 'slate' });
    pen.sprite(['b...b', '.b.b.', '..b..'], 128 + Math.round(Math.sin(time * 0.6) * 12), 17, { b: 'slate' });
  },
  mountain: (pen, wall, time) => {
    pen.rect(0, 0, 240, 100, 'sky');
    disc(pen, 38, 18, 8, 'yellow');
    // Range behind range, with snow on top
    for (const [x, top, by, ink] of [[60, 30, 1.1, 'teal'], [180, 24, 1.1, 'teal'], [120, 36, 1.3, 'blue'], [20, 44, 1.2, 'slate'], [212, 40, 1.1, 'slate']] as const) for (let i = 0; i < 92 - top; i++) {
      const w = Math.round(i * by), snow = 13 + ((i * 7) % 5);
      pen.rect(x - w, top + i, w * 2, 1, ink);
      if (i < snow) pen.rect(x - w, top + i, w * 2, 1, 'white');
      else if (i < snow + 5) { pen.rect(x - w, top + i, Math.round(w * 0.6), 1, 'white'); pen.rect(x + 2, top + i, Math.round(w * 0.4), 1, 'white'); }
    }
    // Above the clouds
    for (let i = 0; i < 12; i++) { const x = ((i * 41 + time * (2 + (i % 3))) % 290) - 25; oval(pen, x, 78 + (i % 3) * 5, 24, 7, i % 3 ? 'white' : 'mist'); }
    pen.rect(0, 90, 240, 10, 'white');
    for (let i = 0; i < 14; i++) oval(pen, i * 19, 91, 12, 4 + (i % 3), 'white');
    for (const [x, w] of [[24, 12], [104, 8], [226, 10]]) { oval(pen, x, 91, w, 5, 'slate'); oval(pen, x - 1, 88, w - 3, 2, 'white'); }
    // A hut, and a flag that somebody carried all the way up
    pen.rect(56, 66, 34, 26, 'black');
    pen.rect(57, 67, 32, 25, wall);
    for (const y of [73, 79, 85]) pen.rect(57, y, 32, 1, 'silver');
    for (let i = 0; i < 13; i++) pen.rect(72 - i * 2 + 1, 54 + i, i * 4 + 1, 1, i < 9 ? 'white' : 'red');
    pen.rect(68, 78, 9, 14, 'brown');
    pen.rect(60, 73, 6, 6, 'yellow');
    pen.rect(80, 73, 6, 6, 'yellow');
    pen.rect(160, 52, 2, 42, 'brown');
    for (let i = 0; i < 22; i++) pen.rect(162 + i, 53 + Math.round(Math.sin(time * 5 - i * 0.4) * (i / 9)), 1, 12, i % 11 < 6 ? wall === 'white' ? 'red' : wall : 'orange');
    // Somebody lives here already
    pen.sprite(['s.....s...', '.s...s....', '..www.....', '.wkwww....', 'wwwwwwwwww', '.ww.wwwwww', '..w.wwwwww', '....w.ww.w', '....k.k..k'], 190, 82, { w: 'mist', s: 'brown', k: 'black' });
  },
  space: (pen, wall, time) => {
    pen.rect(0, 0, 240, 100, 'black');
    for (let i = 0; i < 46; i++) if (Math.floor(time * 2 + i * 1.7) % 8) pen.rect((i * 53) % 238, (i * 29) % 72, i % 9 ? 1 : 2, i % 9 ? 1 : 2, i % 4 ? 'white' : 'yellow');
    // Home, a long way down
    disc(pen, 158, 58, 31, 'sky');
    disc(pen, 158, 58, 29, 'blue');
    for (const [x, y, rx, ry] of [[146, 44, 12, 7], [142, 52, 7, 6], [166, 60, 11, 8], [172, 68, 7, 7], [178, 46, 6, 4]]) oval(pen, x, y, rx, ry, 'green');
    for (const [x, y, rx] of [[150, 38, 10], [170, 54, 9], [144, 64, 9]]) oval(pen, x + Math.sin(time * 0.3) * 3, y, rx, 2, 'white');
    // The moon, a ringed planet, and something going by
    disc(pen, 60, 24, 7, 'mist');
    for (const [x, y] of [[57, 22], [63, 26], [60, 28]]) pen.rect(x, y, 2, 2, 'silver');
    disc(pen, 96, 50, 6, 'orange');
    pen.rect(86, 50, 20, 1, 'yellow');
    pen.rect(88, 51, 16, 1, 'brown');
    const by = Math.round((time * 14) % 300) - 30;
    pen.sprite(['.....rr.....', '..wwwwwww...', 'owwwwswwwwr.', 'owwwwswwwwrr', '..wwwwwww...', '.....rr.....'], by, 12, { r: 'red', w: 'white', s: 'sky', o: 'orange' });
    // The hull round the window
    for (const [x, y, w, h] of [[0, 0, 30, 100], [210, 0, 30, 100], [30, 0, 180, 7], [30, 72, 180, 28]]) pen.rect(x, y, w, h, wall);
    for (const [x, y] of [[30, 7], [198, 7], [30, 60], [198, 60]]) for (let i = 0; i < 12; i++) { const w = 12 - i; pen.rect(x + (x > 100 ? 12 - w : 0), y > 30 ? y + 11 - i : y + i, w, 1, wall); }
    pen.rect(30, 71, 180, 2, 'silver');
    pen.rect(42, 6, 156, 1, 'silver');
    for (let i = 0; i < 9; i++) pen.rect(40 + i * 11, 78, 6, 4, (Math.floor(time * 2) + i * 3) % 5 ? (['lime', 'red', 'sky', 'yellow', 'orange'] as const)[i % 5] : 'slate');
    pen.rect(150, 77, 50, 16, 'black');
    for (let i = 0; i < 46; i++) pen.rect(152 + i, 85 + Math.round(Math.sin(i * 0.4 - time * 4) * 5), 1, 1, 'lime');
    for (const x of [6, 216]) { pen.rect(x, 20, 18, 34, 'slate'); pen.rect(x + 1, 21, 16, 32, 'silver'); for (let i = 0; i < 4; i++) pen.rect(x + 4, 25 + i * 7, 10, 3, 'slate'); }
    // Lunch, floating off
    oval(pen, 126 + Math.sin(time * 0.7) * 6, 24 + Math.cos(time * 0.9) * 4, 5, 4, 'red');
    pen.rect(Math.round(125 + Math.sin(time * 0.7) * 6), Math.round(19 + Math.cos(time * 0.9) * 4), 3, 2, 'green');
  },
  palace: (pen, wall, time) => {
    pen.rect(0, 0, 240, 100, wall);
    for (let i = 0; i < 40; i++) pen.sprite(['.y.', 'yyy', '.y.'], (i % 10) * 25 + (Math.floor(i / 10) % 2) * 12, 14 + Math.floor(i / 10) * 22, { y: 'yellow' });
    pen.rect(0, 0, 240, 7, 'yellow');
    pen.rect(0, 7, 240, 2, 'orange');
    for (const x of [6, 58, 170, 222]) {
      pen.rect(x, 9, 13, 91, 'silver');
      pen.rect(x + 1, 9, 10, 91, 'white');
      for (const d of [3, 6, 9]) pen.rect(x + d, 16, 1, 78, 'mist');
      pen.rect(x - 2, 9, 17, 6, 'yellow');
      pen.rect(x - 2, 93, 17, 7, 'yellow');
    }
    pane(pen, 88, 28, 64, 46, 'sky', 'yellow');
    oval(pen, 120, 28, 32, 13, 'yellow');
    oval(pen, 120, 29, 30, 12, 'sky');
    for (const x of [100, 119, 138]) pen.rect(x, 18, 2, 56, 'yellow');
    pen.rect(88, 62, 64, 12, 'green');
    for (const x of [94, 110, 130, 146]) disc(pen, x, 61, 4, 'green');
    for (const [x, by] of [[84, 1], [156, -1]]) for (let i = 0; i < 28; i++) { const w = 12 - Math.round(Math.abs(Math.sin(i / 9)) * 5); pen.rect(by > 0 ? x : x - w, 20 + i * 2, w, 2, i === 16 ? 'yellow' : 'red'); }
    // A chandelier, which glitters
    pen.rect(119, 0, 2, 10, 'orange');
    pen.rect(98, 14, 44, 2, 'orange');
    [98, 108, 119, 130, 140].forEach((x, i) => { pen.rect(x, 9, 3, 5, 'white'); pen.rect(x + 1, 6, 1, 3, (Math.floor(time * 4) + i) % 5 ? 'yellow' : 'white'); pen.rect(x + 1, 17, 1, 3 + (i % 2) * 2, 'sky'); });
  }
};
export const drawWall = (pen: Pen, style: StyleId, wall: Ink, time = 0) => STYLES[style](pen, wall, time);
/** The counter, seen from in front: its top, and the cupboards under it */
export const drawCounter = (pen: Pen, style: StyleId, ink: Ink, y: number, h: number) => {
  pen.rect(0, y, WALL.w, h, ink);
  pen.rect(0, y, WALL.w, 1, 'black');
  pen.rect(0, y + 1, WALL.w, 2, ink === 'white' ? 'mist' : 'white');
  pen.rect(0, y + 9, WALL.w, 2, 'black');
  const nice = style !== 'flat', knob: Ink = style === 'palace' ? 'yellow' : nice ? 'white' : 'slate';
  for (let i = 0; i < 4; i++) {
    pen.frame(i * 60 + 4, y + 15, 52, Math.max(4, h - 18), 'black');
    if (nice) pen.frame(i * 60 + 8, y + 19, 44, Math.max(2, h - 26), 'slate');
    pen.rect(i * 60 + (i % 2 ? 9 : 48), y + 26, 3, 3, knob);
  }
  // One door hangs crooked, until there is a better kitchen
  if (!nice) for (const [x, dy, w] of [[70, 34, 14], [150, 20, 9], [20, 44, 11]]) if (dy < h - 4) pen.rect(x, y + dy, w, 1, 'slate');
};
/** The colour things are done on, close up */
export const drawTop = (pen: Pen, style: StyleId, ink: Ink, y: number, w: number, h: number) => {
  pen.rect(0, y, w, h, ink);
  pen.rect(0, y, w, 1, 'black');
  pen.rect(0, y + 1, w, 2, ink === 'white' ? 'mist' : 'white');
  if (style === 'flat') for (const [x, dy, l] of [[8, 20, 9], [226, 60, 10], [4, 110, 12], [222, 120, 8]]) line(pen, x, y + dy, x + l, y + dy + 5, 'slate');
  if (style === 'palace') for (const dy of [5, h - 5]) pen.rect(0, y + dy, w, 2, 'yellow');
};

/** A tool by itself, 30 by 24, for the shop and the counter */
export const drawTool = (pen: Pen, id: ToolId, level: number, x: number, y: number) => {
  const { face, light, trim, grip } = METAL[level];
  const worn = (...spots: [number, number][]) => { if (!level) for (const [dx, dy] of spots) pen.rect(x + dx, y + dy, 2, 2, 'brown'); };
  if (id === 'knife') {
    for (let i = 0; i < 7; i++) pen.rect(x + 1 + (6 - i), y + 7 + i, 18 - (6 - i), 1, i === 6 ? 'black' : i > 4 ? light : face);
    pen.rect(x + 1, y + 13, 18, 1, 'black');
    pen.rect(x + 19, y + 6, 2, 9, trim);
    pen.rect(x + 21, y + 7, 9, 5, 'black');
    pen.rect(x + 21, y + 8, 8, 3, grip);
    worn([8, 9], [14, 11]);
  } else if (id === 'pan') {
    pen.rect(x + 18, y + 9, 12, 4, 'black');
    pen.rect(x + 19, y + 10, 11, 2, grip);
    oval(pen, x + 11, y + 12, 11, 8, 'black');
    oval(pen, x + 11, y + 11, 10, 7, level > 1 ? trim : face);
    oval(pen, x + 11, y + 11, 8, 5.5, 'black');
    if (level) line(pen, x + 6, y + 11, x + 11, y + 8, light);
    worn([4, 8], [15, 14]);
  } else if (id === 'pot') {
    pen.rect(x + 1, y + 9, 28, 3, grip);
    pen.rect(x + 4, y + 7, 22, 14, 'black');
    pen.rect(x + 5, y + 8, 20, 12, face);
    pen.rect(x + 7, y + 9, 2, 10, light);
    pen.rect(x + 4, y + 5, 22, 3, 'black');
    pen.rect(x + 5, y + 5, 20, 2, level > 1 ? trim : light);
    pen.rect(x + 13, y + 2, 4, 3, grip);
    worn([12, 14], [20, 11]);
  } else if (id === 'oven') {
    pen.rect(x + 3, y, 24, 23, 'black');
    pen.rect(x + 4, y + 1, 22, 21, level ? 'white' : 'silver');
    pen.rect(x + 4, y + 1, 22, 5, face);
    for (const d of [7, 13, 19]) pen.rect(x + d, y + 2, 3, 3, level > 1 ? trim : 'black');
    pen.rect(x + 7, y + 8, 16, 1, grip);
    pen.rect(x + 7, y + 11, 16, 9, 'black');
    pen.rect(x + 9, y + 14, 12, 4, 'orange');
    worn([5, 18], [23, 7]);
  } else if (id === 'bowl') {
    line(pen, x + 14, y + 12, x + 24, y, grip);
    line(pen, x + 15, y + 12, x + 25, y, grip);
    for (let i = 0; i < 12; i++) {
      const w = Math.round(13 * Math.sqrt(1 - (i / 13) ** 2));
      pen.rect(x + 14 - w - 1, y + 10 + i, w * 2 + 2, 1, 'black');
      pen.rect(x + 14 - w, y + 10 + i, w * 2, 1, i < 2 ? (level > 1 ? trim : light) : face);
    }
    worn([8, 15], [18, 17]);
  } else {
    pen.rect(x + 1, y + 6, 13, 11, 'black');
    pen.rect(x + 2, y + 7, 11, 9, face);
    for (const d of [3, 6, 9]) pen.rect(x + 3, y + 5 + d, 8, 1, level ? 'slate' : 'black');
    pen.rect(x + 13, y + 10, 6, 3, level > 1 ? trim : 'slate');
    pen.rect(x + 18, y + 9, 12, 5, 'black');
    pen.rect(x + 18, y + 10, 11, 3, grip);
    worn([4, 14]);
  }
  // The best there is, each with something of its own
  if (level > 2) {
    if (id === 'knife') for (const [dx, dy] of [[3, 3], [9, 0], [15, 3]]) pen.rect(x + dx, y + dy, 2, 2, 'pink');
    else if (id === 'pan') [2, 7, 12, 17].forEach((dx, i) => { pen.rect(x + dx, y + 18 - (i % 2) * 2, 4, 6, 'red'); pen.rect(x + dx + 1, y + 20, 2, 3, 'yellow'); });
    else if (id === 'pot') for (const [dx, dy, r] of [[8, 3, 2.5], [22, 2, 3], [15, 0, 2]]) disc(pen, x + dx, y + dy, r, 'lime');
    else if (id === 'oven') { for (const dx of [0, 25]) { pen.rect(x + dx, y + 13, 5, 9, 'red'); pen.rect(x + dx + 1, y + 21, 3, 3, 'orange'); } }
    else if (id === 'bowl') { disc(pen, x + 8, y + 15, 2.5, 'yellow'); disc(pen, x + 9.5, y + 14, 2, face); pen.rect(x + 17, y + 15, 2, 2, 'white'); }
    else pen.sprite(['....y....', '...yyy...', 'yyyyyyyyy', '.yyyyyyy.', '..yyyyy..', '.yyy.yyy.', '.y.....y.'], x + 2, y + 7, { y: 'yellow' });
  }
  // The finer ones gleam
  if (level > 1) pen.sprite(['..w..', '..w..', 'wwwww', '..w..', '..w..'], x + 22, y + 1, { w: 'white' });
};
/** The cook: Alex, in a tall hat, 20 by 27 */
export const drawCook = (pen: Pen, x: number, y: number) => pen.sprite([
  '.....kkkkkkkkk......', '...kkwwwwwwwwwkk....', '..kwwwwwwwwwwwwwk...', '..kwwwwwwwwwwwwwk...', '..kwwwswwwwswwwwk...', '...kwwswwwwswwwk....', '....kwswwwwswwk.....', '....kwwwwwwwwwk.....', '....kssssssssssk....', '...kbbbbbbbbbbbk....', '...kbppppppppppbk...', '...kpppkpppkpppk....', '...kpppkpppkpppk....', '...kprpppppppprk....', '....kppkpppkppk.....', '.....kppkkkppk......', '......kkpppkk.......', '...kkkwrrrrrwkkk....', '..kwwwwwrrrwwwwwk...', '.kwwwwwwwrwwwwwwwk..', '.kwwkwwwwwwwwwkwwk..', '.kwwkwwkwwwkwwkwwk..', '.kwwkwwwwwwwwwkwwk..', '.kppkwwkwwwkwwkppk..', '..kkkwwwwwwwwwkkk...', '....kwwwwwwwwwk.....', '....kkkkkkkkkkk.....'
], x, y, { k: 'black', w: 'white', s: 'silver', b: 'brown', p: 'pink', r: 'red' });
