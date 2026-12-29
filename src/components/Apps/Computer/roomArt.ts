// The pictures in the room: the wood, the framed prints, the rug and the small printed things about the place. All
// drawn here, so there is nothing to download. Only room.ts imports this.
import { RepeatWrapping } from 'three';
import { dice } from './plants';
import { ROOM_COLOURS as C, SCENE_COLOURS } from './palette';
import type { Season } from './season';
import { drawn } from './shapes';

type Pen = CanvasRenderingContext2D;

const disc = (c: Pen, x: number, y: number, r: number, ink: string) => {
  c.fillStyle = ink;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
};

/** Boards side by side, their grain running across the picture: `bold` is how much it shows (maple's hardly does). `laid` is as a floor: a line between them, and one where each ends */
const wood = (boards: number, high: number, laid: boolean, face: string, dark: string, light: string, seed: number, bold: number) => {
  const texture = drawn(1024, high, c => {
    const random = dice(seed), deep = high / boards;
    for (let n = 0; n < boards; n++) {
      const top = n * deep;
      c.save();
      c.beginPath();
      c.rect(0, top, 1024, deep);
      c.clip();
      c.globalAlpha = 1;
      c.fillStyle = face;
      c.fillRect(0, top, 1024, deep);
      c.globalAlpha = random(0, 0.28);
      c.fillStyle = random() < 0.5 ? dark : light;
      c.fillRect(0, top, 1024, deep);
      // Rings cut lengthways: long lines that all swell round the same knot
      const knot = { x: random(150, 870), y: top + random(0.25, 0.75) * deep, r: random(6, 14) };
      for (let y = top - 30; y < top + deep + 30; y += random(2.5, 8)) {
        const near = Math.exp(-(((y - knot.y) / (knot.r * 3)) ** 2)), way = y < knot.y ? -1 : 1, wave = random(-3, 3);
        c.globalAlpha = random(0.08, 0.42) * bold;
        c.strokeStyle = random() < 0.7 ? dark : light;
        c.lineWidth = random(0.6, 2.4);
        c.beginPath();
        c.moveTo(0, y);
        c.bezierCurveTo(knot.x * 0.5, y + wave, knot.x - 60, y + wave, knot.x, y + way * near * knot.r * 1.6);
        c.bezierCurveTo(knot.x + 60, y + wave, knot.x + (1024 - knot.x) * 0.5, y + wave, 1024, y);
        c.stroke();
      }
      c.globalAlpha = 0.55 * bold ** 2;
      c.fillStyle = dark;
      c.beginPath();
      c.ellipse(knot.x, knot.y, knot.r, knot.r * 0.55, 0, 0, Math.PI * 2);
      c.fill();
      if (laid) {
        c.globalAlpha = 0.6;
        c.fillRect(0, top, 1024, 2);
        c.globalAlpha = 0.45;
        c.fillRect(random(100, 900), top, 2, deep);
      }
      c.restore();
    }
  });
  texture.wrapS = texture.wrapT = RepeatWrapping;
  return texture;
};
export const flooring = (face: string, dark: string, light: string, seed: number) => wood(6, 512, true, face, dark, light, seed, 1);
/** How many loose boards there are in a picture of timber, each a little different, for furniture to be cut from (furniture.ts) */
export const STRIPS = 4;
export const timber = (face: string, dark: string, light: string, seed: number, bold: number) => wood(STRIPS, 1024, false, face, dark, light, seed, bold);

/** Cloth, close enough to see its threads, with stripes across if it has any */
export const cloth = (ink: string, stripes: string[] = []) => {
  const texture = drawn(256, 256, c => {
    const random = dice(41);
    c.fillStyle = ink;
    c.fillRect(0, 0, 256, 256);
    stripes.forEach((stripe, i) => {
      c.fillStyle = stripe;
      for (const x of [26 + i * 17, 226 - i * 17]) c.fillRect(x, 0, i % 2 ? 4 : 9, 256);
    });
    for (let at = 0; at < 256; at += 2) for (const across of [true, false]) {
      c.globalAlpha = random(0.02, 0.1);
      c.fillStyle = random() < 0.6 ? C.floorDark : C.skirting;
      if (across) c.fillRect(0, at, 256, 1);
      else c.fillRect(at, 0, 1, 256);
      // A thicker bit of thread here and there
      c.globalAlpha = 0.07;
      if (random() < 0.4) c.fillRect(across ? random(0, 230) : at, across ? at : random(0, 230), across ? 22 : 2, across ? 2 : 22);
    }
  });
  texture.wrapS = texture.wrapT = RepeatWrapping;
  return texture;
};

/** Cane woven over and under */
export const basketwork = () => {
  const texture = drawn(256, 256, c => {
    const random = dice(29), CELL = 32;
    c.fillStyle = C.rattanDark;
    c.fillRect(0, 0, 256, 256);
    for (let row = 0; row < 8; row++) for (let col = 0; col < 8; col++) for (let strand = 0; strand < 3; strand++) {
      const over = (row + col) % 2 > 0, x = col * CELL, y = row * CELL, at = strand * 10 + 2;
      c.fillStyle = random() < 0.5 ? C.rattan : C.maple;
      c.globalAlpha = random(0.75, 1);
      c.beginPath();
      if (over) c.roundRect(x - 2, y + at, CELL + 4, 8, 4);
      else c.roundRect(x + at, y - 2, 8, CELL + 4, 4);
      c.fill();
    }
  });
  texture.wrapS = texture.wrapT = RepeatWrapping;
  return texture;
};

export const TITLES = ['Field Notes', 'The Night Sky', 'Birds', 'Gardens', 'Piano', 'Maps', 'Flight', 'Trees', 'Clay', 'Jazz', 'The Sea', 'Bread', 'Hills', 'Color', 'Light', 'Weaving', 'Rivers', 'Tea'];
/** The backs of books, side by side, in turn in these colours; and after the last, the paper inside them */
export const spines = (inks: string[]) => drawn((TITLES.length + 1) * 64, 512, c => {
  c.fillStyle = C.paper;
  c.fillRect(TITLES.length * 64, 0, 64, 512);
  TITLES.forEach((title, n) => {
    const x = n * 64, ink = inks[n % inks.length], on = ink === C.linen || ink === C.mustard ? C.ink : C.paper;
    c.globalAlpha = 1;
    c.fillStyle = ink;
    c.fillRect(x, 0, 64, 512);
    c.fillStyle = on;
    c.globalAlpha = 0.85;
    for (const y of [[30, 466], [22, 34, 470, 482], [60, 440]][n % 3]) c.fillRect(x, y, 64, n % 3 === 2 ? 14 : 5);
    c.save();
    c.translate(x + 32, 250);
    c.rotate(Math.PI / 2);
    c.font = `${n % 2 ? '' : 'italic '}38px "Baskerville", "Georgia", serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(title, 0, 0);
    c.restore();
    // It curves away at both sides
    c.fillStyle = SCENE_COLOURS.shadow;
    for (let i = 0; i < 12; i++) {
      c.globalAlpha = 0.03 * (12 - i) * 0.6;
      c.fillRect(x + i, 0, 1, 512);
      c.fillRect(x + 63 - i, 0, 1, 512);
    }
  });
});

/** The words under a print, in small capitals set wide */
const words = (c: Pen, text: string, y: number, ink: string, size = 22, style = '') => {
  c.fillStyle = ink;
  c.font = `${style} ${size}px "Baskerville", "Georgia", serif`;
  c.textAlign = 'center';
  c.fillText(style ? text : [...text].join('\u2009\u2009'), 192, y);
};

const PRINTS: ((c: Pen) => void)[] = [
  // Saturn as an old engraving, for NASA News
  c => {
    c.fillStyle = C.ink;
    c.fillRect(0, 0, 384, 540);
    const random = dice(5);
    for (let i = 0; i < 90; i++) disc(c, random(20, 364), random(20, 420), random(0.5, 1.5), C.paper);
    const ring = (from: number, to: number) => {
      c.strokeStyle = C.paper;
      for (let r = 118; r < 164; r += 4) {
        if (r > 140 && r < 147) continue;
        c.lineWidth = 1.8;
        c.beginPath();
        c.ellipse(192, 225, r, r * 0.26, -0.35, from, to);
        c.stroke();
      }
    };
    ring(Math.PI, Math.PI * 2);
    disc(c, 192, 225, 84, C.mustard);
    c.save();
    c.beginPath();
    c.arc(192, 225, 84, 0, Math.PI * 2);
    c.clip();
    c.translate(192, 225);
    c.rotate(-0.35);
    c.strokeStyle = C.paper;
    for (let y = -80; y < 84; y += 6) {
      c.globalAlpha = 0.2 + 0.3 * Math.abs(Math.sin(y));
      c.lineWidth = 1 + 2 * Math.abs(Math.cos(y * 0.7));
      c.beginPath();
      c.ellipse(0, y, 90, 12, 0, 0, Math.PI);
      c.stroke();
    }
    c.globalAlpha = 0.35;
    disc(c, 62, 52, 98, C.ink);
    c.restore();
    ring(0, Math.PI);
    words(c, 'SATURN', 482, C.paper);
  },
  // An airliner over a low sun, for Planes
  c => {
    c.fillStyle = C.paper;
    c.fillRect(0, 0, 384, 540);
    disc(c, 192, 262, 122, C.rust);
    c.fillStyle = C.paper;
    for (let i = 0; i < 6; i++) c.fillRect(50, 280 + i * 18, 290, 2 + i * 2.2);
    c.save();
    c.translate(200, 190);
    c.rotate(0.62);
    c.scale(0.82, 0.82);
    c.fillStyle = C.ink;
    for (const side of [1, -1]) {
      c.beginPath();
      c.moveTo(0, -18);
      c.lineTo(side * 118, 52);
      c.lineTo(side * 118, 64);
      c.lineTo(0, 30);
      c.moveTo(0, 84);
      c.lineTo(side * 42, 112);
      c.lineTo(side * 42, 121);
      c.lineTo(0, 108);
      c.fill();
      c.fillRect(side * 46 - 4, 0, 8, 26);
    }
    c.beginPath();
    c.ellipse(0, 6, 12, 112, 0, 0, Math.PI * 2);
    c.fill();
    c.restore();
    words(c, 'VOYAGE', 482, C.ink);
  },
  // A page from an old book of birds, for the Field Guide
  c => {
    c.fillStyle = C.paper;
    c.fillRect(0, 0, 384, 540);
    const random = dice(13);
    // The branch, with a few leaves
    c.strokeStyle = C.rattanDark;
    c.lineWidth = 11;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(40, 398);
    c.quadraticCurveTo(190, 352, 346, 372);
    c.stroke();
    for (const [x, y, turn] of [[70, 372, -2.2], [92, 408, 2.4], [292, 350, -0.7], [318, 392, 0.7], [340, 356, -0.3]]) {
      c.save();
      c.translate(x, y);
      c.rotate(turn);
      c.fillStyle = random() < 0.5 ? C.olive : C.leafDark;
      c.beginPath();
      c.moveTo(0, 0);
      c.quadraticCurveTo(26, -17, 58, 0);
      c.quadraticCurveTo(26, 17, 0, 0);
      c.fill();
      c.restore();
    }
    c.fillStyle = C.ink;
    // Its tail, body and head
    c.beginPath();
    c.moveTo(128, 300);
    c.lineTo(96, 452);
    c.lineTo(128, 458);
    c.lineTo(168, 330);
    c.fill();
    c.beginPath();
    c.ellipse(172, 274, 52, 96, 0.32, 0, Math.PI * 2);
    c.fill();
    disc(c, 206, 176, 45, C.ink);
    c.fillStyle = SCENE_COLOURS.lamp;
    c.beginPath();
    c.ellipse(216, 208, 29, 42, 0.25, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = C.mustard;
    c.beginPath();
    c.moveTo(238, 146);
    c.bezierCurveTo(300, 126, 350, 160, 344, 226);
    c.bezierCurveTo(318, 196, 284, 194, 242, 198);
    c.fill();
    disc(c, 339, 212, 9, C.ink);
    disc(c, 216, 165, 13, C.rust);
    disc(c, 217, 165, 6, C.ink);
    words(c, 'Ramphastos toco', 500, C.ink, 25, 'italic');
  }
];
export const print = (n: number) => drawn(384, 540, PRINTS[n]);

/** A page to hang by the window: which season it is out there, and its sign */
export const seasonPage = (season: Season) => drawn(256, 336, c => {
  const ink = { winter: C.teal, spring: C.olive, summer: C.mustard, autumn: C.rust }[season];
  c.fillStyle = C.paper;
  c.fillRect(0, 0, 256, 336);
  c.fillStyle = ink;
  c.fillRect(0, 0, 256, 74);
  c.fillStyle = C.paper;
  c.font = 'bold 34px "Helvetica Neue", Arial, sans-serif';
  c.textAlign = 'center';
  c.fillText(season.toUpperCase(), 128, 50);
  c.translate(128, 200);
  c.strokeStyle = c.fillStyle = ink;
  c.lineWidth = 9;
  c.lineCap = 'round';
  const line = (...points: number[]) => {
    c.beginPath();
    for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
    c.stroke();
  };
  const round = (count: number, draw: () => void) => {
    for (let i = 0; i < count; i++) {
      c.rotate((Math.PI * 2) / count);
      draw();
    }
  };
  if (season === 'winter') round(6, () => {
    line(0, 0, 0, -84);
    line(-20, -72, 0, -50, 20, -72);
  });
  if (season === 'spring') {
    round(5, () => {
      c.beginPath();
      c.ellipse(0, -48, 25, 36, 0, 0, Math.PI * 2);
      c.fill();
    });
    disc(c, 0, 0, 22, C.mustard);
  }
  if (season === 'summer') {
    disc(c, 0, 0, 42, ink);
    round(8, () => line(0, -62, 0, -84));
  }
  if (season === 'autumn') {
    c.rotate(0.5);
    c.beginPath();
    c.moveTo(0, 74);
    c.bezierCurveTo(-82, 30, -56, -50, 0, -84);
    c.bezierCurveTo(56, -50, 82, 30, 0, 74);
    c.fill();
    line(0, 70, 0, 100);
    c.strokeStyle = C.paper;
    c.lineWidth = 5;
    line(0, 66, 0, -50);
    for (const y of [40, 8, -22]) line(-26, y - 24, 0, y, 26, y - 24);
  }
});

/** Inside a lampshade: brightest round the bulb, less so at its rim */
export const shadeInside = () => drawn(4, 64, c => {
  const glow = c.createLinearGradient(0, 64, 0, 0);
  glow.addColorStop(0, C.shadeRim);
  glow.addColorStop(0.55, C.shadeDeep);
  c.fillStyle = glow;
  c.fillRect(0, 0, 4, 64);
});

/** The dark under and behind things: whole in the middle, and gone at the edges */
export const penumbra = () => drawn(64, 64, c => {
  const image = c.createImageData(64, 64), fade = (at: number) => {
    const t = Math.min(1, (1 - Math.abs(at - 31.5) / 31.5) * 1.02);
    return t * t * (3 - 2 * t);
  };
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) image.data[(y * 64 + x) * 4 + 3] = 255 * fade(x) * fade(y);
  c.putImageData(image, 0, 0);
});

/** A flat-woven rug, with stepped diamonds down the middle and a border */
export const rug = () => drawn(768, 512, c => {
  const STEP = 8, block = (x: number, y: number, w: number, h: number, ink: string) => {
    c.fillStyle = ink;
    c.fillRect(x, y, w, h);
  };
  const diamond = (x: number, y: number, r: number, ink: string) => {
    for (let n = -r; n <= r; n++) block(x - (r - Math.abs(n)) * STEP, y + n * STEP, (r - Math.abs(n)) * 2 * STEP + STEP, STEP, ink);
  };
  block(0, 0, 768, 512, C.linen);
  block(24, 0, 720, 512, C.rust);
  block(56, 24, 656, 464, C.linen);
  // Teeth along the border
  for (let x = 56; x < 712; x += 32) for (const y of [24, 480]) block(x + 8, y, 16, 8, C.ink);
  for (let y = 24; y < 488; y += 32) for (const x of [56, 704]) block(x, y + 8, 8, 16, C.ink);
  for (const x of [172, 380, 588]) {
    diamond(x, 252, 23, C.teal);
    diamond(x, 252, 19, C.linen);
    diamond(x, 252, 16, C.rust);
    diamond(x, 252, 10, C.mustard);
    diamond(x, 252, 5, C.ink);
  }
  for (const x of [276, 484]) for (const y of [92, 412]) {
    diamond(x, y, 7, C.mustard);
    diamond(x, y, 3, C.teal);
  }
  for (const x of [96, 664]) for (const y of [72, 432]) diamond(x, y, 3, C.ink);
  // The weave
  c.fillStyle = SCENE_COLOURS.shadow;
  c.globalAlpha = 0.09;
  for (let y = 0; y < 512; y += 4) c.fillRect(0, y, 768, 2);
});

/** Knotted cord on a rod, see-through between the knots */
export const macrame = () => drawn(384, 512, c => {
  c.strokeStyle = C.linen;
  c.lineCap = 'round';
  const CORDS = 24, gap = 384 / CORDS, foot = (i: number) => 330 + (1 - Math.abs(i - (CORDS - 1) / 2) / (CORDS / 2)) * 165;
  const cord = (wide: number, points: number[][]) => {
    c.lineWidth = wide;
    c.beginPath();
    points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.stroke();
  };
  for (let i = 0; i < CORDS; i++) {
    const x = (i + 0.5) * gap;
    cord(6, [[x, 0], [x, 44]]);
    // Zigzags that meet and part make a net of diamonds
    const net: number[][] = [];
    for (let n = 0; n <= 6; n++) net.push([x + ((n + i) % 2 ? gap * 0.5 : -gap * 0.5) * (n ? 1 : 0), 44 + n * 26]);
    cord(5, net);
    cord(7, [[x, 200], [x, foot(i)]]);
  }
  // Two rows of knots, and a big V of them
  c.fillStyle = C.cream;
  for (let i = 0; i < CORDS; i++) {
    const x = (i + 0.5) * gap, down = 210 + (1 - Math.abs(i - (CORDS - 1) / 2) / (CORDS / 2)) * 78;
    for (const y of [40, 200, down, down + 12]) disc(c, x, y, 8.5, C.cream);
  }
  // Shade between the cords
  c.globalCompositeOperation = 'source-atop';
  c.globalAlpha = 0.3;
  c.strokeStyle = C.rattanDark;
  for (let i = 0; i < CORDS; i++) cord(1.5, [[(i + 0.5) * gap + 3, 0], [(i + 0.5) * gap + 3, 512]]);
});

/** A long-playing record, with its label in the middle */
export const record = () => drawn(256, 256, c => {
  disc(c, 128, 128, 127, SCENE_COLOURS.chip);
  c.strokeStyle = SCENE_COLOURS.groove;
  c.globalAlpha = 0.22;
  for (let r = 52; r < 124; r += 3) {
    c.beginPath();
    c.arc(128, 128, r, 0, Math.PI * 2);
    c.stroke();
  }
  c.globalAlpha = 1;
  disc(c, 128, 128, 42, C.rust);
  disc(c, 128, 128, 5, C.brass);
});

/** A floppy's front: the label, and the metal shutter */
export const floppy = (label: string) => drawn(128, 128, c => {
  c.fillStyle = SCENE_COLOURS.chip;
  c.fillRect(0, 0, 128, 128);
  c.fillStyle = SCENE_COLOURS.steel;
  c.fillRect(34, 0, 62, 40);
  c.fillStyle = SCENE_COLOURS.chip;
  c.fillRect(74, 6, 12, 28);
  c.fillStyle = SCENE_COLOURS.paper;
  c.fillRect(16, 58, 96, 70);
  c.fillStyle = label;
  c.fillRect(16, 58, 96, 14);
  c.fillStyle = SCENE_COLOURS.groove;
  for (const y of [84, 97, 110]) c.fillRect(24, y, 80, 2);
});

/** The shiny side of a CD */
export const compactDisc = () => drawn(256, 256, c => {
  const shine = c.createConicGradient(0.4, 128, 128);
  [C.haze, C.mustard, C.leafPale, C.day, C.sheenPink, SCENE_COLOURS.steel, C.haze, C.leafPale, C.day, C.sheenPink, C.haze].forEach((ink, i, all) => shine.addColorStop(i / (all.length - 1), ink));
  disc(c, 128, 128, 127, SCENE_COLOURS.steel);
  c.globalAlpha = 0.55;
  c.fillStyle = shine;
  c.beginPath();
  c.arc(128, 128, 124, 0, Math.PI * 2);
  c.fill();
  c.globalAlpha = 1;
  disc(c, 128, 128, 40, SCENE_COLOURS.steel);
  disc(c, 128, 128, 34, SCENE_COLOURS.frost);
});
