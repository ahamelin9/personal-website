// Whole crossings of Frogger side by side, from the near side up, with their coins,
// their creatures awake, and some of those who hop along the bottom. The window
// shows a third of one at a time. Look at it after changing a world's colours or
// adding somebody: the lime frog could not be seen on the Castle's first grass.
//
//   node .claude/skills/know-how/frogger-crossings.mjs http://127.0.0.1:5173 <outDir> 33 38:1.5:9
//
// Each is level[:seconds[:who]]: how long it has been going, and the first of the
// six hoppers to stand there (their places in HOPPERS). It writes frogger-crossings.png.
import { launch } from './cdp.mjs';

const [url, outDir, ...asked] = process.argv.slice(2);
if (!asked.length) {
  console.error('Usage: frogger-crossings.mjs <url> <outDir> <level[:seconds[:who]]>…');
  process.exit(1);
}
const wanted = asked.map(a => a.split(':').map(Number));
const t = await launch(url, outDir, { width: 494 * wanted.length + 12, height: 1100 });
try {
  await t.ev(`(async () => {
    const from = '/src/components/Apps/Computer/desktop/';
    const [{ drawRow, drawHopper, drawCreature, HOPPERS, CELL }, { createPen }, { rowsOf, seeded, POND }, { coinsOn, xOf, artOf, COIN_KEY }] = await Promise.all(['hoppers', 'pen', 'crossings', 'coins'].map(f => import(from + f + '.ts')));
    const sheet = document.createElement('div');
    sheet.id = 'sheet';
    sheet.style.cssText = 'position:fixed;inset:0 auto auto 0;z-index:99999;display:flex;gap:12px;padding:12px;background:#222;align-items:flex-start';
    for (const [level, time = 1, who = 0] of ${JSON.stringify(wanted)}) {
      const rows = rowsOf(level), coins = coinsOn(rows, seeded(level + 500)), yOf = n => (rows.length - 1 - n) * CELL;
      const c = Object.assign(document.createElement('canvas'), { width: POND.w * CELL, height: rows.length * CELL }), pen = createPen(c.getContext('2d'));
      rows.forEach((row, n) => drawRow(pen, row, n, yOf(n), time, () => {
        for (const coin of coins.filter(one => one.n === n)) {
          const art = artOf(coin.worth);
          pen.sprite(art, Math.round(xOf(coin, row, time) * CELL + (CELL - art[0].length) / 2), Math.round(yOf(n) + (CELL - art.length) / 2), COIN_KEY);
        }
      }));
      rows.forEach((row, n) => { if (row.creature !== undefined) drawCreature(pen, row.world, row.creature * CELL, yOf(n), true, true); });
      for (let i = 0; i < 6; i++) drawHopper(pen, (who + i) % HOPPERS.length, (3 + i * 2) * CELL, yOf(0), 'up');
      c.style.cssText = 'height:' + Math.min(1050, rows.length * CELL * 2) + 'px;image-rendering:pixelated';
      sheet.append(c);
    }
    document.body.append(sheet);
  })()`);
  await t.shot('frogger-crossings.png', '#sheet', { force: true });
} finally {
  t.close();
}
