// Pictures of the games on Computer's small desktop, side by side in one PNG,
// at any level and after any keys, without sitting down at the 3D computer.
// It needs the dev server, as it loads the desktop's own files.
//
//   node .claude/skills/know-how/computer-pictures.mjs http://127.0.0.1:5173 <outDir> snake:4 bricks:7:Space:3 tetris:6:l
//
// `desktop` is the bare desktop, and `games` the screen with them all.
// Each is game[:level[:keys[:seconds]]]. Keys are pressed one after another,
// joined by +: ArrowLeft, Space, l (the level select). Then that many seconds pass, 1 if not said.
// At a level past the first, the ones before it are done, so a world's last shows what it wins.
// Among the keys, ~2 waits two seconds and @160,90 clicks there.
import { launch } from './cdp.mjs';

const [url, outDir, ...asked] = process.argv.slice(2);
if (!asked.length) {
  console.log('Usage: computer-pictures.mjs <url> <outDir> game[:level[:keys[:seconds]]] …');
  process.exit(1);
}
const wanted = asked.map(text => {
  const [game, level = '1', keys = '', seconds = '1'] = text.split(':');
  return { text, game, level: Number(level), keys: keys.split('+').filter(Boolean).map(k => (k === 'Space' ? ' ' : k)), seconds: Number(seconds) };
});

const t = await launch(url, outDir, { width: 1340, height: 520 * Math.ceil(wanted.length / 2) + 20 });
try {
  const missing = await t.ev(`(async () => {
    const [{ createDesktop }, { createPen }, { createDisk, GAMES }] = await Promise.all(['desktop', 'pen', 'program'].map(f => import('/src/components/Apps/Computer/desktop/' + f + '.ts')));
    // The icons that are always there, and where; every game is in Games, five to a row
    const ICONS = { games: [294, 32], note: [244, 32], paint: [244, 75] }, missing = [];
    const sheet = document.createElement('div');
    sheet.id = 'sheet';
    sheet.style.cssText = 'position:fixed;inset:0 auto auto 0;z-index:99999;display:grid;grid-template-columns:640px 640px;gap:20px;padding:20px;background:#26262c;color:#fff;font:600 14px sans-serif';
    for (const { text, game, level, keys, seconds } of ${JSON.stringify(wanted)}) {
      const at = ICONS[game], tile = GAMES.indexOf(game), disk = createDisk();
      if (!at && tile < 0 && game !== 'desktop') {
        missing.push(game);
        continue;
      }
      if (disk.levels[game]) disk.levels[game].reached = level;
      if (level > 1) Object.assign(disk, { shots: Array(54).fill(4), frogger: { ...disk.frogger, done: Array(level - 1).fill(true) } });
      // With coins, and the worlds for sale if the level is in one
      if (game === 'frogger') Object.assign(disk.frogger, { earned: level > 30 ? 460 : 110, bought: level > 30 ? ['castle', 'wood', 'neon'] : [] });
      const desktop = createDesktop(disk, () => {}, false);
      const click = (x, y) => ['down', 'up'].forEach(kind => desktop.pointer(kind, x, y));
      if (game !== 'desktop') click(...(at ?? ICONS.games));
      if (tile >= 0) click(36 + (tile % 5) * 62, Math.min(228, 60 + Math.floor(tile / 5) * 59));
      // A game opens at level 1: this one is picked, as a player would
      // Golf and Frogger list worlds, nine or five levels to each, five to a row
      const each = { golf: 9, frogger: 5 }[game] ?? 99, world = Math.floor((level - 1) / each), times = (n, key) => Array(n).fill(key);
      if (level > 1) for (const key of ['l', ...(world ? [...times(Math.ceil(each / 5) - 1 + world, 'ArrowDown'), 'Enter', 'ArrowDown'] : []), ...times((level - 1) % each, 'ArrowRight'), 'Enter']) desktop.key(key);
      for (const key of keys) {
        // ~2 waits two seconds, @160,90 clicks there, and anything else is a key
        if (/^~./.test(key)) for (let time = 0; time < Number(key.slice(1)); time += 1 / 60) desktop.step(1 / 60);
        else if (/^@./.test(key)) click(...key.slice(1).split(',').map(Number));
        else desktop.key(key);
      }
      for (let time = 0; time < seconds; time += 1 / 60) desktop.step(1 / 60);
      const small = document.createElement('canvas'), large = document.createElement('canvas'), box = document.createElement('div');
      Object.assign(small, { width: 320, height: 240 });
      Object.assign(large, { width: 640, height: 480 });
      desktop.draw(createPen(small.getContext('2d')));
      const c = large.getContext('2d');
      c.imageSmoothingEnabled = false;
      c.drawImage(small, 0, 0, 640, 480);
      box.append(text.length > 70 ? text.slice(0, 70) + '…' : text, large);
      sheet.append(box);
    }
    document.body.append(sheet);
    return missing;
  })()`);
  if (missing.length) console.log(`No game called ${missing.join(', ')}`);
  await t.shot('computer-pictures.png', '#sheet', { force: true });
} finally {
  t.close();
}
