// Pictures of Cooking Alex's steps and dishes, side by side in one PNG: any
// step at any moment, played as a perfect cook would, without cooking up to it.
// It needs the dev server, as it loads the desktop's own files.
//
//   node .claude/skills/know-how/computer-cooking-steps.mjs http://127.0.0.1:5173 <outDir> beat-butter@0.8@3.6 trace-pretzel@2 dishes:pretzels+croissants
//
// Each is does-of@seconds, with as many moments as asked, or dishes: and some
// ids. --level=0,3 draws every step with those tools (0 as found, up to 3).
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch } from './cdp.mjs';

const args = process.argv.slice(2), [url, outDir, ...asked] = args.filter(a => !a.startsWith('--')), levels = (args.find(a => a.startsWith('--level='))?.slice(8) ?? '1').split(',').map(Number);
if (!asked.length) {
  console.log('Usage: computer-cooking-steps.mjs <url> <outDir> does-of@seconds … [dishes:id+id] [--level=0,3]');
  process.exit(1);
}
const t = await launch(url, outDir, { width: 800, height: 600 });
try {
  const { png, missing } = await t.ev(`(async () => {
    const [{ createPen }, { STEPS }, { DISHES }, { drawSetting, settingOf }, { drawDish }, { scaled }] = await Promise.all(['pen', 'cooking/steps', 'cooking/menu', 'cooking/setting', 'cooking/food', 'cooking/art'].map(f => import('/src/components/Apps/Computer/desktop/' + f + '.ts')));
    const cells = [], missing = [], SWIPE = { Left: [-30, 0], Right: [30, 0], Up: [0, -30], Down: [0, 30] };
    const page = draw => {
      const canvas = document.createElement('canvas');
      Object.assign(canvas, { width: 320, height: 240 });
      draw(createPen(canvas.getContext('2d')));
      cells.push(canvas);
    };
    for (const text of ${JSON.stringify(asked)}) {
      if (text.startsWith('dishes:')) {
        page(pen => {
          pen.rect(0, 0, 320, 240, 'sky');
          text.slice(7).split('+').forEach((id, i) => drawDish(scaled(pen, 4 + (i % 4) * 59, 4 + Math.floor(i / 4) * 52, 2), id));
        });
        continue;
      }
      const [name, ...moments] = text.split('@'), [does, of] = name.split('-'), task = DISHES.flatMap(d => d.tasks).find(t => t.does === does && t.of === of);
      if (!task) {
        missing.push(name);
        continue;
      }
      for (const level of ${JSON.stringify(levels)}) {
        let seed = 77, time = 0, down = false;
        const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
        const step = STEPS[does]({ play: () => {}, held: new Set(), level, quick: false, random }, task), left = (moments.length ? moments : ['1']).map(Number);
        for (let n = 0; n < 60 * 25 && left.length; n++, time += 1 / 60) {
          if (time >= left[0]) {
            left.shift();
            page(pen => {
              drawSetting(pen, settingOf(does, of), { style: 'cottage', wall: 'mist', counter: 'brown' }, { time, level, room: does !== 'place' });
              step.draw(pen);
            });
          }
          step.step(1 / 60);
          const want = step.want();
          if (!want) {
            if (down) step.up?.(120, 95);
            down = false;
          } else if (want.press) {
            // Not all of it in a blink
            if (does !== 'crush' || n % 9 === 0) for (const kind of ['down', 'up']) step[kind]?.(...want.press);
          } else if ('hold' in want) {
            if (want.hold !== down) step[want.hold ? 'down' : 'up']?.(120, 95);
            down = want.hold;
          } else if (want.drag) {
            if (does === 'trace' && n % 2) continue;
            step[down ? 'move' : 'down']?.(...want.drag);
            down = true;
          } else if (n % 20 === 0) {
            const [x, y] = SWIPE[want.swipe];
            step.down?.(120, 95);
            for (const kind of ['move', 'up']) step[kind]?.(120 + x, 95 + y);
          }
        }
      }
    }
    const across = Math.min(3, cells.length), sheet = document.createElement('canvas');
    Object.assign(sheet, { width: across * 486, height: Math.ceil(cells.length / across) * 330 });
    const at = sheet.getContext('2d');
    at.imageSmoothingEnabled = false;
    cells.forEach((cell, i) => at.drawImage(cell, 0, 0, 240, 162, (i % across) * 486, Math.floor(i / across) * 330, 480, 324));
    return { png: cells.length ? sheet.toDataURL() : '', missing };
  })()`);
  if (missing.length) console.log(`No such step: ${missing.join(', ')}. They are in cooking/menu.ts, as does and of`);
  if (png) {
    const to = join(outDir, 'computer-cooking-steps.png');
    writeFileSync(to, Buffer.from(png.split(',')[1], 'base64'));
    console.log(to);
  }
} finally {
  t.close();
}
