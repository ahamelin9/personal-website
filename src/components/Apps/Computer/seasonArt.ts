// The print by the window: a small scene for the season it is outside, in the
// room's own colours, like a railway poster. All drawn here. Only room.ts
// imports this.
import { dice } from './plants';
import { ROOM_COLOURS as C } from './palette';
import type { Season } from './season';
import { drawn } from './shapes';

type Pen = CanvasRenderingContext2D;
/** On its board, in the room's units; and on its canvas, in pixels: the paper, and the picture on it */
export const PAGE_SIZE = [9.6, 12.6] as const;
const PAPER = { w: 480, h: 630 }, PICTURE = { x: 26, y: 26, w: 428, h: 500 };

const fill = (c: Pen, ink: string, draw: () => void) => {
  c.fillStyle = ink;
  c.beginPath();
  draw();
  c.fill();
};
const disc = (c: Pen, x: number, y: number, r: number, ink: string) => fill(c, ink, () => c.arc(x, y, r, 0, Math.PI * 2));
const oval = (c: Pen, x: number, y: number, rx: number, ry: number, turn: number, ink: string) => fill(c, ink, () => c.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2));
const flat = (c: Pen, ink: string, ...points: number[]) => fill(c, ink, () => { for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]); });
/** Rolling ground, from its top edge down: `high` where it starts, in the middle and where it ends */
const hill = (c: Pen, ink: string, left: number, middle: number, right: number) => fill(c, ink, () => {
  c.moveTo(0, left);
  c.bezierCurveTo(PICTURE.w * 0.3, middle, PICTURE.w * 0.62, middle, PICTURE.w, right);
  c.lineTo(PICTURE.w, PICTURE.h);
  c.lineTo(0, PICTURE.h);
});
const line = (c: Pen, ink: string, wide: number, draw: () => void) => {
  c.strokeStyle = ink;
  c.lineWidth = wide;
  c.lineCap = c.lineJoin = 'round';
  c.beginPath();
  draw();
  c.stroke();
};
const pine = (c: Pen, x: number, foot: number, tall: number, ink: string, snowy: boolean) => {
  flat(c, C.floorDark, x - tall * 0.035, foot + tall * 0.08, x + tall * 0.035, foot + tall * 0.08, x + tall * 0.035, foot - tall * 0.1, x - tall * 0.035, foot - tall * 0.1);
  for (let i = 0; i < 3; i++) {
    const low = foot - tall * i * 0.25, half = tall * (0.27 - i * 0.055), top = low - tall * 0.45;
    flat(c, ink, x - half, low, x, top, x + half, low);
    // Snow on the side the light is
    if (snowy) flat(c, C.skirting, x, top, x + half * 0.62, low - tall * 0.17, x + half * 0.28, low - tall * 0.13, x + half * 0.12, low - tall * 0.2);
  }
};
const pumpkin = (c: Pen, x: number, y: number, r: number) => {
  line(c, C.leafDark, r * 0.17, () => {
    c.moveTo(x, y - r * 0.6);
    c.quadraticCurveTo(x, y - r * 1.05, x + r * 0.28, y - r * 1.1);
  });
  for (const [at, ink] of [[-0.62, C.terracotta], [0.62, C.terracotta], [-0.32, C.rust], [0.32, C.rust], [0, C.terracotta]] as const) oval(c, x + at * r, y, r * 0.48, r * 0.78, 0, ink);
};
const leaf = (c: Pen, x: number, y: number, long: number, turn: number, ink: string) => {
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  fill(c, ink, () => {
    c.moveTo(0, long / 2);
    c.quadraticCurveTo(-long * 0.42, 0, 0, -long / 2);
    c.quadraticCurveTo(long * 0.42, 0, 0, long / 2);
  });
  line(c, C.paper, long * 0.05, () => {
    c.moveTo(0, long * 0.62);
    c.lineTo(0, -long * 0.28);
  });
  c.restore();
};
const flower = (c: Pen, x: number, y: number, r: number, turn: number, petals: string, heart: string) => {
  for (let i = 0; i < 5; i++) {
    const a = turn + (i / 5) * Math.PI * 2;
    oval(c, x + Math.cos(a) * r * 0.58, y + Math.sin(a) * r * 0.58, r * 0.5, r * 0.4, a, petals);
  }
  disc(c, x, y, r * 0.24, heart);
};

const SCENES: Record<Season, (c: Pen, w: number, h: number) => void> = {
  // A cabin in the snow at dusk, with a light on
  winter: (c, w, h) => {
    const random = dice(12);
    disc(c, w * 0.76, h * 0.2, 40, C.cream);
    flat(c, C.glaze, 0, h * 0.6, w * 0.2, h * 0.3, w * 0.34, h * 0.45, w * 0.55, h * 0.24, w * 0.8, h * 0.47, w, h * 0.35, w, h * 0.7, 0, h * 0.7);
    flat(c, C.skirting, w * 0.2, h * 0.3, w * 0.27, h * 0.375, w * 0.215, h * 0.37, w * 0.18, h * 0.395, w * 0.15, h * 0.375);
    flat(c, C.skirting, w * 0.55, h * 0.24, w * 0.655, h * 0.337, w * 0.59, h * 0.33, w * 0.54, h * 0.365, w * 0.49, h * 0.315);
    hill(c, C.shadeRim, h * 0.62, h * 0.5, h * 0.6);
    for (const [x, y, tall] of [[0.07, 0.63, 88], [0.17, 0.6, 110], [0.9, 0.62, 120], [0.8, 0.59, 84]] as const) pine(c, w * x, h * y, tall, C.leafDark, true);
    hill(c, C.linen, h * 0.68, h * 0.63, h * 0.72);
    // The smoke from its chimney
    c.globalAlpha = 0.75;
    [[0.655, 0.4, 9], [0.675, 0.36, 12], [0.665, 0.31, 15], [0.69, 0.25, 18]].forEach(([x, y, r]) => disc(c, w * x, h * y, r, C.shadeRim));
    c.globalAlpha = 1;
    const [x, y] = [w * 0.33, h * 0.56], wide = w * 0.4, tall = h * 0.19;
    c.fillStyle = C.plum;
    c.fillRect(x + wide * 0.75, y - tall * 0.72, 26, 60);
    c.fillStyle = C.skirting;
    c.fillRect(x + wide * 0.75 - 3, y - tall * 0.72 - 7, 32, 10);
    c.fillStyle = C.rust;
    c.fillRect(x, y, wide, tall);
    c.fillStyle = C.floorDark;
    c.globalAlpha = 0.3;
    for (let i = 1; i < 6; i++) c.fillRect(x, y + (tall * i) / 6, wide, 3);
    c.globalAlpha = 1;
    flat(c, C.skirting, x - 24, y + 14, x + 26, y - tall * 0.62, x + wide - 26, y - tall * 0.62, x + wide + 24, y + 14);
    for (const at of [0.13, 0.66]) {
      c.fillStyle = C.bulb;
      c.fillRect(x + wide * at, y + tall * 0.34, wide * 0.21, tall * 0.34);
      c.fillStyle = C.plum;
      c.fillRect(x + wide * (at + 0.095), y + tall * 0.34, 4, tall * 0.34);
      c.fillRect(x + wide * at, y + tall * 0.49, wide * 0.21, 4);
    }
    c.fillStyle = C.ink;
    c.fillRect(x + wide * 0.42, y + tall * 0.36, wide * 0.16, tall * 0.64);
    hill(c, C.skirting, h * 0.86, h * 0.68, h * 0.86);
    // The path to its door
    fill(c, C.shadeRim, () => {
      c.moveTo(w * 0.485, h * 0.742);
      c.bezierCurveTo(w * 0.42, h * 0.84, w * 0.66, h * 0.86, w * 0.52, h);
      c.lineTo(w * 0.76, h);
      c.bezierCurveTo(w * 0.82, h * 0.86, w * 0.52, h * 0.84, w * 0.56, h * 0.742);
    });
    pine(c, w * 0.12, h * 0.93, 190, C.leafDark, true);
    pine(c, w * 0.93, h * 0.97, 150, C.leafDark, true);
    for (let i = 0; i < 90; i++) disc(c, random(0, w), random(0, h), random(1.5, 4.2), C.skirting);
  },
  // A branch in blossom, with a bird on it
  spring: (c, w, h) => {
    const random = dice(5);
    disc(c, w * 0.7, h * 0.28, 66, C.bulb);
    hill(c, C.leafLight, h * 0.76, h * 0.62, h * 0.74);
    hill(c, C.stem, h * 0.8, h * 0.82, h * 0.7);
    hill(c, C.leaf, h * 0.94, h * 0.8, h * 0.9);
    for (let i = 0; i < 26; i++) flower(c, random(0, w), random(h * 0.885, h * 0.99), random(5, 9), random(0, 6), i % 3 ? C.cream : C.sheenPink, C.mustard);
    const twigs: [number, number, number, number, number][] = [[0.3, 0.3, 0.5, 0.1, 7], [0.52, 0.39, 0.78, 0.2, 7], [0.4, 0.35, 0.44, 0.58, 6], [0.7, 0.46, 0.97, 0.38, 6], [0.12, 0.23, 0.2, 0.05, 6], [0.74, 0.48, 0.84, 0.62, 5]];
    line(c, C.floorDark, 17, () => {
      c.moveTo(-10, h * 0.2);
      c.quadraticCurveTo(w * 0.3, h * 0.25, w * 0.55, h * 0.41);
    });
    line(c, C.floorDark, 10, () => {
      c.moveTo(w * 0.53, h * 0.4);
      c.quadraticCurveTo(w * 0.68, h * 0.47, w * 0.93, h * 0.5);
    });
    for (const [x, y, toX, toY, wide] of twigs) line(c, C.floorDark, wide, () => {
      c.moveTo(w * x, h * y);
      c.quadraticCurveTo(w * (x + toX) / 2 + 12, h * (y + toY) / 2, w * toX, h * toY);
    });
    const ends = [...twigs.map(t => [t[2], t[3]]), [0.93, 0.5], [0.1, 0.2], [0.25, 0.26], [0.62, 0.45]];
    for (const [x, y] of ends) {
      for (let i = 0; i < 3; i++) leaf(c, w * x + random(-34, 34), h * y + random(-28, 28), random(18, 28), random(0, 6), C.leafLight);
      for (let i = 0; i < 5; i++) flower(c, w * x + random(-30, 30), h * y + random(-26, 26), random(13, 22), random(0, 6), i % 2 ? C.sheenPink : C.cream, i % 2 ? C.rust : C.flower);
    }
    // The bird, singing
    const bx = w * 0.42, by = h * 0.27;
    flat(c, C.ink, bx - 34, by + 6, bx - 84, by + 26, bx - 76, by + 38, bx - 26, by + 22);
    oval(c, bx, by, 42, 28, -0.35, C.teal);
    oval(c, bx + 12, by + 9, 27, 18, -0.4, C.terracotta);
    disc(c, bx + 31, by - 24, 19, C.teal);
    flat(c, C.mustard, bx + 47, by - 33, bx + 68, by - 34, bx + 48, by - 25);
    disc(c, bx + 36, by - 28, 3.4, C.cream);
    oval(c, bx - 12, by - 1, 27, 13, 0.15, C.ink);
    for (const x of [2, 14]) line(c, C.ink, 3, () => {
      c.moveTo(bx + x, by + 24);
      c.lineTo(bx + x + 3, by + 42);
    });
  },
  // A meadow under a high sun, going down to a lake
  summer: (c, w, h) => {
    const random = dice(31);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2, [x, y] = [w * 0.32, h * 0.24];
      flat(c, C.bulb, x + Math.cos(a - 0.07) * 68, y + Math.sin(a - 0.07) * 68, x + Math.cos(a) * 118, y + Math.sin(a) * 118, x + Math.cos(a + 0.07) * 68, y + Math.sin(a + 0.07) * 68);
    }
    disc(c, w * 0.32, h * 0.24, 56, C.cream);
    flat(c, C.glaze, 0, h * 0.52, w * 0.16, h * 0.4, w * 0.36, h * 0.5, w * 0.62, h * 0.33, w * 0.84, h * 0.46, w, h * 0.38, w, h * 0.6, 0, h * 0.6);
    c.fillStyle = C.day;
    c.fillRect(0, h * 0.53, w, h * 0.12);
    c.globalAlpha = 0.7;
    for (const [x, y, wide] of [[0.2, 0.56, 90], [0.5, 0.585, 130], [0.75, 0.555, 80]]) line(c, C.cream, 4, () => {
      c.moveTo(w * x, h * y);
      c.lineTo(w * x + wide, h * y);
    });
    c.globalAlpha = 1;
    // A small boat out on it
    flat(c, C.rust, w * 0.6, h * 0.575, w * 0.74, h * 0.575, w * 0.72, h * 0.597, w * 0.62, h * 0.597);
    flat(c, C.cream, w * 0.665, h * 0.56, w * 0.665, h * 0.45, w * 0.735, h * 0.56);
    flat(c, C.paper, w * 0.655, h * 0.56, w * 0.655, h * 0.475, w * 0.61, h * 0.56);
    hill(c, C.leafLight, h * 0.68, h * 0.56, h * 0.66);
    hill(c, C.stem, h * 0.68, h * 0.72, h * 0.62);
    hill(c, C.leaf, h * 0.78, h * 0.7, h * 0.8);
    for (let i = 0; i < 70; i++) {
      const x = random(0, w), y = random(h * 0.82, h * 1.02), tall = random(20, 60);
      line(c, i % 2 ? C.leafDark : C.leafLight, 3, () => {
        c.moveTo(x, y + 20);
        c.quadraticCurveTo(x, y - tall / 2, x + random(-14, 14), y - tall);
      });
    }
    // Poppies, daisies and cornflowers
    for (let i = 0; i < 24; i++) {
      const x = ((i * 0.618) % 1) * w, y = h * (0.76 + ((i * 0.37) % 1) * 0.2), r = 11 + ((i * 0.77) % 1) * 9;
      line(c, C.leafDark, 3, () => {
        c.moveTo(x, y);
        c.lineTo(x + 3, y + 70);
      });
      flower(c, x, y, r, i, [C.rust, C.cream, C.flower, C.paper][i % 4], i % 2 ? C.mustard : C.ink);
    }
    // A butterfly
    const [bx, by] = [w * 0.77, h * 0.2];
    for (const side of [-1, 1]) {
      oval(c, bx + side * 19, by - 11, 21, 14, side * -0.6, C.rust);
      oval(c, bx + side * 14, by + 10, 14, 10, side * 0.6, C.terracotta);
      disc(c, bx + side * 22, by - 13, 5, C.cream);
    }
    oval(c, bx, by, 4, 18, 0, C.ink);
  },
  // A tree letting go of its leaves, over a row of pumpkins
  autumn: (c, w, h) => {
    const random = dice(44), inks = [C.rust, C.mustard, C.terracotta];
    disc(c, w * 0.26, h * 0.3, 58, C.bulb);
    hill(c, C.shadeRim, h * 0.6, h * 0.48, h * 0.58);
    hill(c, C.olive, h * 0.66, h * 0.6, h * 0.52);
    for (let i = 0; i < 7; i++) {
      const x = w * (0.04 + i * 0.085), y = h * (0.648 - Math.sin((i / 7) * Math.PI) * 0.015), r = 17 + (i % 3) * 6;
      c.fillStyle = C.floorDark;
      c.fillRect(x - 2, y - 14, 4, 20);
      disc(c, x, y - r - 4, r, inks[i % 3]);
    }
    hill(c, C.mustard, h * 0.7, h * 0.66, h * 0.72);
    // Furrows, all to the same place
    c.globalAlpha = 0.35;
    for (let i = -5; i < 12; i++) line(c, C.rattanDark, 5, () => {
      c.moveTo(w * 0.36 + i * 9, h * 0.69);
      c.lineTo(w * 0.36 + i * 92 - 90, h);
    });
    c.globalAlpha = 1;
    // The tree
    fill(c, C.floorDark, () => {
      c.moveTo(w * 0.7, h * 0.87);
      c.quadraticCurveTo(w * 0.775, h * 0.7, w * 0.75, h * 0.4);
      c.lineTo(w * 0.83, h * 0.4);
      c.quadraticCurveTo(w * 0.83, h * 0.7, w * 0.92, h * 0.87);
    });
    for (const [x, y] of [[0.6, 0.3], [0.96, 0.32]]) line(c, C.floorDark, 11, () => {
      c.moveTo(w * 0.79, h * 0.5);
      c.quadraticCurveTo(w * 0.79, h * 0.4, w * x, h * y);
    });
    for (const [x, y, r, n] of [[0.62, 0.27, 56, 0], [0.98, 0.28, 62, 0], [0.8, 0.31, 60, 2], [0.68, 0.14, 60, 1], [0.92, 0.14, 62, 2], [0.8, 0.07, 58, 0], [0.8, 0.2, 52, 1]] as const) {
      disc(c, w * x, h * y, r, inks[n]);
      c.globalAlpha = 0.5;
      for (let i = 0; i < 9; i++) leaf(c, w * x + random(-r, r) * 0.7, h * y + random(-r, r) * 0.7, random(16, 26), random(0, 6), inks[(n + 1 + (i % 2)) % 3]);
      c.globalAlpha = 1;
    }
    for (let i = 0; i < 16; i++) leaf(c, random(w * 0.08, w * 0.95), random(h * 0.36, h * 0.82), random(17, 27), random(0, 6), inks[i % 3]);
    for (let i = 0; i < 22; i++) leaf(c, random(w * 0.55, w * 1), random(h * 0.85, h * 0.9), random(16, 24), random(0, 6), inks[i % 3]);
    pumpkin(c, w * 0.52, h * 0.84, 30);
    pumpkin(c, w * 0.14, h * 0.85, 42);
    pumpkin(c, w * 0.36, h * 0.91, 54);
  }
};
/** The sky behind each, from the top down */
const SKY: Record<Season, [string, string]> = { winter: [C.teal, C.glaze], spring: [C.haze, C.paper], summer: [C.mustard, C.leafPale], autumn: [C.pampas, C.paper] };

/** The print for a season, with its name under it. A press turns to the next */
export const seasonPage = (season: Season) => drawn(PAPER.w, PAPER.h, c => {
  c.fillStyle = C.paper;
  c.fillRect(0, 0, PAPER.w, PAPER.h);
  c.save();
  c.translate(PICTURE.x, PICTURE.y);
  c.beginPath();
  c.rect(0, 0, PICTURE.w, PICTURE.h);
  c.clip();
  const sky = c.createLinearGradient(0, 0, 0, PICTURE.h * 0.7);
  SKY[season].forEach((ink, i) => sky.addColorStop(i, ink));
  c.fillStyle = sky;
  c.fillRect(0, 0, PICTURE.w, PICTURE.h);
  SCENES[season](c, PICTURE.w, PICTURE.h);
  c.restore();
  c.fillStyle = C.ink;
  c.font = 'bold 46px Futura, "Avenir Next", "Helvetica Neue", Arial, sans-serif';
  c.textAlign = 'center';
  // Spaced out by hand, as not every browser's canvas can
  const letters = [...season.toUpperCase()], widths = letters.map(l => c.measureText(l).width + 12);
  let x = (PAPER.w - widths.reduce((a, b) => a + b)) / 2;
  letters.forEach((l, i) => {
    c.fillText(l, x + widths[i] / 2, 592);
    x += widths[i];
  });
});
