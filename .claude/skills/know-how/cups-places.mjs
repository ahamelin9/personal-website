// One picture of Trick Shots' places (Computer's Cups), each as it is and again with
// a cup on every spot and on whoever carries one, to see that it reads and that every
// cup stands on something. No browser and no dev server. Says how long each took to paint.
//
//   node .claude/skills/know-how/cups-places.mjs <out.png> [part of a name, or a number from 1] [seconds into it]
import { writeFileSync } from 'node:fs';
import { crc32, deflateSync } from 'node:zlib';
import { createServer } from 'vite';

const [out = 'places.png', which = '', time = '1.3'] = process.argv.slice(2), ACROSS = 4, ZOOM = 2, GAP = 8;
const vite = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
const load = name => vite.ssrLoadModule(`/src/components/Apps/Computer/${name}.ts`);
const [{ STOPS }, { VIEW }, { createSheet }, { INKS }, { SCREEN_COLOURS }, { textWidth }, { cupOf, drawCup }] = await Promise.all(['desktop/cups/tricks/tour', 'desktop/cups/tricks/view', 'desktop/cups/paint', 'desktop/pen', 'palette', 'desktop/font', 'desktop/cups/looks'].map(load));
const { w: W, h: H } = VIEW;

/** A pen that draws on a sheet, so that what is painted and what stirs are on one */
const penOn = (sheet, ox = 0, oy = 0, [l, t, r, b] = [0, 0, W, H]) => {
  const pen = {
    rect: (x, y, w, h, ink) => {
      if (![x, y, w, h].every(Number.isFinite)) throw Error(`not a number: ${[x, y, w, h]}`);
      const x0 = Math.max(x + ox, l), y0 = Math.max(y + oy, t), x1 = Math.min(x + ox + w, r), y1 = Math.min(y + oy + h, b);
      if (x1 > x0 && y1 > y0) sheet.rect(x0, y0, x1 - x0, y1 - y0, ink);
    },
    frame: (x, y, w, h, ink) => { pen.rect(x, y, w, 1, ink); pen.rect(x, y + h - 1, w, 1, ink); pen.rect(x, y, 1, h, ink); pen.rect(x + w - 1, y, 1, h, ink); },
    sprite: (rows, x, y, key) => rows.forEach((row, dy) => [...row].forEach((c, dx) => key[c] && pen.rect(x + dx, y + dy, 1, 1, key[c]))),
    text: (text, x, y, ink, bold) => sheet.text(text, x + ox, y + oy, ink, bold),
    middle: (text, x, y, ink, bold) => pen.text(text, Math.round(x - textWidth(text, bold) / 2), y, ink, bold),
    within: (x, y, w, h, draw) => draw(penOn(sheet, ox + x, oy + y, [Math.max(l, ox + x), Math.max(t, oy + y), Math.min(r, ox + x + w), Math.min(b, oy + y + h)]))
  };
  return pen;
};
const wanted = STOPS.filter((s, i) => !which || String(i + 1) === which || s.name.toLowerCase().includes(which.toLowerCase())), all = [];
for (const stop of wanted) for (const full of [false, true]) {
  const sheet = createSheet(W, H), began = performance.now();
  stop.paint(sheet);
  const took = performance.now() - began, pen = penOn(sheet), t = Number(time), cup = ({ x, y, s }) => drawCup(pen, cupOf('cups'), stop.drink, x, y, s, 0.34);
  stop.live?.(pen, t, stop.wind / 2);
  if (full) {
    for (const spot of [...stop.spots].sort((a, b) => a.s - b.s)) cup(spot);
    const { ride } = stop, x = Math.round(ride.x + ride.by * 0.3);
    ride.draw(pen, x, ride.y, 1, t);
    cup({ ...ride, x });
  } else console.log(`${stop.name}: ${took.toFixed(0)} ms`);
  all.push(sheet.dots);
}
await vite.close();

// The PNG, by hand: a palette of the inks, and a slate behind
const wide = Math.min(ACROSS, all.length) * (W * ZOOM + GAP) - GAP, high = Math.ceil(all.length / ACROSS) * (H * ZOOM + GAP) - GAP, rows = Buffer.alloc((wide + 1) * high, INKS.indexOf('slate'));
for (let y = 0; y < high; y++) rows[y * (wide + 1)] = 0;
all.forEach((dots, n) => {
  const left = (n % ACROSS) * (W * ZOOM + GAP), top = Math.floor(n / ACROSS) * (H * ZOOM + GAP);
  for (let y = 0; y < H * ZOOM; y++) for (let x = 0; x < W * ZOOM; x++) rows[(top + y) * (wide + 1) + 1 + left + x] = dots[Math.floor(y / ZOOM) * W + Math.floor(x / ZOOM)];
});
const chunk = (type, data) => { const body = Buffer.concat([Buffer.from(type), data]), size = Buffer.alloc(4), sum = Buffer.alloc(4); size.writeUInt32BE(data.length); sum.writeUInt32BE(crc32(body)); return Buffer.concat([size, body, sum]); };
const head = Buffer.alloc(13);
head.writeUInt32BE(wide); head.writeUInt32BE(high, 4); head[8] = 8; head[9] = 3;
const inks = Buffer.from(INKS.map(ink => SCREEN_COLOURS[ink].slice(1)).join(''), 'hex');
writeFileSync(out, Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', head), chunk('PLTE', inks), chunk('IDAT', deflateSync(rows)), chunk('IEND', Buffer.alloc(0))]));
console.log(`${out}: ${wanted.length} places`);
process.exit(0);
