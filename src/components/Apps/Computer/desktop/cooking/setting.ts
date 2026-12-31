// Where each step of a dish is done in Cooking Alex (Alex, 2026-12-31: a real
// kitchen, not a plain colour): on the counter seen from above, on the hob, or
// in front of the wall of whichever kitchen they have, close up. And what
// moves about in it: steam, bubbles, sparks. Pure but for the pen.
import type { Ink, Pen } from '../pen';
import { disc, line } from '../shapes';
import { METAL, oval, scaled } from './art';
import { drawTop, drawWall } from './kitchen';
import type { Does, Paint, StyleId } from './menu';

const W = 240, H = 162, STRIP = 24;
/** `edge`: where the wall ends and the counter, the cooker or the floor begins */
export type Setting = { is: 'top' | 'hob' } | { is: 'counter' | 'cooker' | 'floor'; edge: number };
const IN_PAN = new Set(['sauce', 'mince', 'herbs', 'eggs', 'melt']);
export const settingOf = (does: Does, of: string): Setting => {
  if (does === 'cook' || (does === 'stir' && IN_PAN.has(of)) || (does === 'hold' && of === 'batter')) return { is: 'hob' };
  if (does === 'hold') return { is: 'counter', edge: of === 'broth' ? 128 : 110 };
  if (does === 'stack') return { is: 'counter', edge: 126 };
  if (does === 'decorate') return { is: 'counter', edge: 108 };
  if (does === 'bake') return { is: 'floor', edge: 142 };
  if (does === 'toss' && of === 'dough') return { is: 'counter', edge: 136 };
  if (does === 'simmer' || does === 'toss') return { is: 'cooker', edge: 140 };
  return { is: 'top' };
};

/** Up to the left by so much, for whatever slides in or stands lower */
export const moved = (pen: Pen, dx: number, dy: number): Pen => ({
  rect: (x, y, w, h, ink) => pen.rect(x + dx, y + dy, w, h, ink), frame: (x, y, w, h, ink) => pen.frame(x + dx, y + dy, w, h, ink),
  box: (x, y, w, h, face, sunken) => pen.box(x + dx, y + dy, w, h, face, sunken), button: (label, x, y, w, h, on) => pen.button(label, x + dx, y + dy, w, h, on),
  text: (text, x, y, ink, bold) => pen.text(text, x + dx, y + dy, ink, bold), middle: (text, x, y, ink, bold) => pen.middle(text, x + dx, y + dy, ink, bold),
  sprite: (rows, x, y, key) => pen.sprite(rows, x + dx, y + dy, key), picture: (dots, w, h, x, y, fixed) => pen.picture(dots, w, h, x + dx, y + dy, fixed),
  within: (x, y, w, h, draw) => pen.within(x + dx, y + dy, w, h, draw)
});
/** Without black, so that what is in front, which is edged in black, stands out */
const soft = (pen: Pen): Pen => ({ ...pen, rect: (x, y, w, h, ink) => pen.rect(x, y, w, h, ink === 'black' ? 'slate' : ink) });

/** A shade darker than any paint, for its joins and grain */
const SHADE: Record<Ink, Ink> = {
  white: 'mist', mist: 'silver', silver: 'slate', slate: 'black', black: 'slate', red: 'brown', orange: 'brown', yellow: 'orange', lime: 'green', green: 'slate', teal: 'slate', sky: 'teal',
  blue: 'black', purple: 'slate', pink: 'silver', brown: 'slate'
};
/** What the counter of each kitchen is made of */
const GRAIN: Record<StyleId, (pen: Pen, shade: Ink) => void> = {
  flat: (pen, shade) => { for (let i = 0; i < 16; i++) pen.rect((i * 67) % 232, 34 + ((i * 41) % 122), 5, 1, shade); },
  cottage: (pen, shade) => {
    for (let y = 48; y < H; y += 23) pen.rect(0, y, W, 1, shade);
    for (let i = 0; i < 20; i++) pen.rect((i * 59) % 220, 34 + ((i * 37) % 124), 12, 1, shade);
  },
  diner: (pen, shade) => { for (let i = 0; i < 90; i++) pen.rect((i * 83) % 238, 30 + ((i * 47) % 130), 2, i % 3 ? 1 : 2, i % 4 ? shade : 'white'); },
  seaside: (pen, shade) => {
    for (let y = 46; y < H; y += 20) pen.rect(0, y, W, 1, shade);
    for (let x = 19; x < W; x += 20) pen.rect(x, 27, 1, H, shade);
  },
  rooftop: (pen, shade) => {
    for (let r = 0; r < 5; r++) {
      pen.rect(0, 27 + r * 30, W, 1, shade);
      for (let x = r % 2 ? 24 : 54; x < W; x += 60) pen.rect(x, 27 + r * 30, 1, 30, shade);
    }
  },
  truck: (pen, shade) => {
    // Brushed steel, and its rivets
    for (let i = 0; i < 24; i++) pen.rect((i * 61) % 200, 32 + ((i * 43) % 126), 26, 1, shade);
    for (let x = 8; x < W; x += 28) for (const y of [30, 157]) pen.rect(x, y, 2, 2, shade);
  },
  camp: (pen, shade) => {
    for (let y = 44; y < H; y += 19) { pen.rect(0, y, W, 2, shade); for (let i = 0; i < 4; i++) oval(pen, (i * 71 + y * 3) % W, y - 9, 5, 2, shade); }
  },
  mountain: (pen, shade) => { for (let i = 0; i < 40; i++) { const x = (i * 71) % 234, y = 32 + ((i * 47) % 124); pen.rect(x, y, 5 - (i % 3), 1, shade); if (i % 5 === 0) line(pen, x, y, x + 12, y + 7, shade); } },
  space: (pen, shade) => {
    for (let y = 50; y < H; y += 36) pen.rect(0, y, W, 1, shade);
    for (let x = 30; x < W; x += 60) { pen.rect(x, 27, 1, H, shade); for (let y = 50; y < H; y += 36) pen.rect(x - 1, y - 1, 3, 3, 'sky'); }
  },
  palace: (pen, shade) => { for (let i = 0; i < 7; i++) { const x = -10 + i * 38, y = 36 + ((i * 53) % 70); line(pen, x, y, x + 26, y + 14, shade); line(pen, x + 26, y + 14, x + 34, y + 34, shade); } }
};
/** What is left about on it, beyond whatever is being done */
const drawThings = (pen: Pen, room: boolean) => {
  // A tea towel
  pen.rect(5, 29, 30, 25, 'slate');
  pen.rect(4, 28, 30, 25, 'white');
  for (const x of [8, 13, 24, 29]) pen.rect(x, 28, 2, 25, 'red');
  for (const y of [32, 46]) pen.rect(4, y, 30, 2, 'red');
  // Salt and pepper
  for (const [x, ink] of [[42, 'white'], [54, 'slate']] as const) { pen.rect(x, 34, 9, 13, 'black'); pen.rect(x + 1, 36, 7, 10, ink); pen.rect(x + 1, 33, 7, 3, 'silver'); }
  if (!room) return;
  // Garlic, a lemon and a pot of basil
  oval(pen, 180, 42, 6, 6, 'silver');
  oval(pen, 180, 42, 5, 5, 'white');
  pen.rect(179, 34, 2, 4, 'white');
  oval(pen, 195, 43, 8, 6, 'orange');
  oval(pen, 195, 42, 7, 5, 'yellow');
  pen.rect(212, 42, 20, 12, 'brown');
  pen.rect(210, 40, 24, 4, 'orange');
  for (const [x, y, r] of [[214, 36, 5], [222, 32, 6], [230, 36, 5]] as const) disc(pen, x, y, r, 'green');
  for (const [x, y] of [[212, 33], [221, 28], [227, 34], [219, 35]] as const) pen.rect(x, y, 3, 2, 'lime');
};
const flame = (pen: Pen, x: number, y: number, high: number) => {
  const X = Math.round(x), Y = Math.round(y);
  pen.rect(X - 2, Y - high, 4, high + 2, 'orange');
  pen.rect(X - 1, Y - Math.round(high * 0.5), 2, Math.round(high * 0.5) + 2, 'yellow');
};
/** `level`: how good their pan or pot is, as the cooker goes with it. `room`: nothing else is up on the right */
export const drawSetting = (pen: Pen, at: Setting, look: { style: StyleId; wall: Paint; counter: Paint }, { time = 0, level = 1, room = true } = {}) => {
  const { style, wall, counter } = look, { face, light, trim } = METAL[level];
  if (!('edge' in at)) {
    pen.within(0, 0, W, STRIP, inside => drawWall(moved(inside, 0, -40), style, wall, time));
    drawTop(pen, style, counter, STRIP, W, H - STRIP);
    GRAIN[style](pen, SHADE[counter]);
    if (at.is === 'top') {
      drawThings(pen, room);
      return;
    }
    // The hob, with the flame coming round whatever is on it
    pen.box(4, 30, 232, 130, face);
    pen.frame(3, 29, 234, 132, 'black');
    pen.rect(8, 33, 224, 2, light);
    oval(pen, 120, 95, 96, 62, 'slate');
    oval(pen, 120, 95, 92, 59, face);
    for (let i = 0; i < 30; i++) {
      const a = (i / 30) * Math.PI * 2, high = 4 + ((i * 7 + Math.floor(time * 14)) % 4);
      flame(pen, 120 + Math.cos(a) * 88, 95 + Math.sin(a) * 58, high);
    }
    for (const x of [18, 218]) { disc(pen, x, 148, 7, 'black'); disc(pen, x, 148, 5.5, level > 1 ? trim : 'mist'); pen.rect(x - 1, 143, 2, 5, 'red'); }
    return;
  }
  const { edge } = at;
  // Nearer than from across the room, so bigger
  pen.within(0, 0, W, edge, inside => {
    const by = 1.38, down = edge - 138, near: Pen = { ...scaled(inside, -46, down, by), middle: (text, x, y, ink, bold) => inside.middle(text, Math.round(x * by) - 46, Math.round((y + 3) * by) + down - 3, ink, bold) };
    drawWall(style === 'rooftop' || style === 'space' ? near : soft(near), style, wall, time);
  });
  if (at.is === 'counter') {
    drawTop(pen, 'cottage', counter, edge, W, H - edge);
    for (let y = edge + 12; y < H; y += 14) pen.rect(0, y, W, 1, SHADE[counter]);
    if (style === 'palace') pen.rect(0, edge + 3, W, 2, 'yellow');
  } else if (at.is === 'floor') {
    pen.rect(0, edge, W, H - edge, 'slate');
    pen.rect(0, edge, W, 2, 'black');
    for (let i = 0; i < 17; i++) for (const row of [0, 1]) if ((i + row) % 2) pen.rect(i * 16 - 4, edge + 2 + row * 9, 16, 9, 'silver');
  } else {
    pen.rect(0, edge, W, H - edge, face);
    pen.rect(0, edge, W, 1, 'black');
    pen.rect(0, edge + 1, W, 2, light);
    for (const x of [16, 36, 204, 224]) { disc(pen, x, edge + 12, 6, 'black'); disc(pen, x, edge + 12, 4.5, level > 1 ? trim : 'mist'); pen.rect(x - 1, edge + 8, 2, 4, 'red'); }
  }
};

/** All about the finest tools (menu.ts, FINEST), out of the way of what is being done */
export const twinkle = (pen: Pen, time: number) => {
  for (let i = 0; i < 9; i++) {
    const beat = time * 1.4 + i * 0.41, at = Math.floor(beat), part = beat % 1, side = i % 2 ? 1 : -1;
    const x = 120 + side * (64 + ((at * 37 + i * 23) % 48)), y = 34 + ((at * 53 + i * 31) % 112);
    if (part < 0.6) pen.sprite(part < 0.15 || part > 0.45 ? ['x'] : ['..x..', '..x..', 'xxxxx', '..x..', '..x..'], x, y, { x: (['white', 'pink', 'yellow'] as const)[i % 3] });
  }
};

/** Wisps that curl as they rise and go thin: `wide` across at the bottom, which is at y */
export const steam = (pen: Pen, x: number, y: number, time: number, wide = 40, wisps = 3, high = 26) => {
  for (let i = 0; i < wisps; i++) {
    const long = 1.5 + (i % 2) * 0.35, at = ((time + i * 0.63) % long) / long, foot = x + (wisps > 1 ? (i / (wisps - 1) - 0.5) * wide : 0);
    for (let j = 0; j < 13; j++) {
      const up = at * high + j * 1.7, thin = at > 0.55 || j > 9;
      if (up > high + 6 || (thin && (j + i) % 2)) continue;
      pen.rect(Math.round(foot + Math.sin(up * 0.33 + i * 2) * (2 + up * 0.08)), Math.round(y - up), at > 0.75 ? 1 : 2, 2, j % 4 ? 'white' : 'mist');
    }
  }
};
/** Spitting fat round something in a pan */
export const spit = (pen: Pen, x: number, y: number, rx: number, ry: number, time: number) => {
  for (let i = 0; i < 9; i++) {
    const beat = Math.floor(time * 5 + i * 0.37), a = i * 0.7 + beat * 1.9, part = (time * 5 + i * 0.37) % 1;
    if ((beat + i) % 3) pen.rect(Math.round(x + Math.cos(a) * (rx + 3)), Math.round(y + Math.sin(a) * (ry + 2) - part * 5), part < 0.5 ? 2 : 1, part < 0.5 ? 2 : 1, i % 3 ? 'yellow' : 'white');
  }
};
/** What flies up when something lands, is cut or is rolled out */
export const createBursts = () => {
  let list: { x: number; y: number; ink: Ink; far: number; age: number }[] = [];
  return {
    add: (x: number, y: number, ink: Ink, far = 16) => { list.push({ x, y, ink, far, age: 0 }); },
    step: (dt: number) => {
      for (const b of list) b.age += dt * 2.6;
      list = list.filter(b => b.age < 1);
    },
    draw: (pen: Pen) => {
      for (const { x, y, ink, far, age } of list) for (let i = 0; i < 8; i++) {
        const a = -0.2 - (i / 7) * (Math.PI - 0.4), size = age < 0.5 ? 3 : 2;
        pen.rect(Math.round(x + Math.cos(a) * far * age * (0.8 + (i % 3) * 0.3)), Math.round(y + Math.sin(a) * far * age * (0.7 + (i % 2) * 0.5) + age * age * far), size, size, ink);
      }
    }
  };
};
