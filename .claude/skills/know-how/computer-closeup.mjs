// Close-ups of Computer's room, from a camera of its own, to look hard at one
// piece of furniture. Pictures to look at, not a check.
//   node .claude/skills/know-how/computer-closeup.mjs <appUrl> <outPrefix> day|night [view...]
import { writeFileSync } from 'node:fs';
const { launch, sleep } = await import('./cdp.mjs');
const [app, out, theme, ...only] = process.argv.slice(2);
const t = await launch(app, undefined, { width: 1300, height: 850, chromeArgs: ['--enable-unsafe-swiftshader'] });
const shot = async n => { const { data } = await t.s('Page.captureScreenshot', { format: 'png' }); writeFileSync(`${out}-${n}.png`, Buffer.from(data, 'base64')); };
/** Each: how far to drag the view round first, so that what is wanted hasn't melted out of the way; where the camera is; what it looks at */
const VIEWS = {
  desk: [0, [-20, 42, 40], [2, -4, -10]], deskfront: [0, [40, 2, 62], [6, -18, 0]],
  door: [620, [18, 14, 4], [26, 6, 84]], case: [620, [-10, 4, 34], [-18, -20, 84]], casenear: [620, [-34, -8, 58], [-20, -20, 82]],
  sofa: [520, [10, 6, 30], [-50, -24, 24]], sofaend: [520, [-18, 2, 60], [-54, -26, 20]], pillow: [520, [-40, 22, 14], [-60, -14, 0]], pillows: [520, [-34, 4, 30], [-58, -14, 46]], room: [620, [40, 30, -30], [-24, -14, 60]]
};
try {
  await t.s('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: theme === 'night' ? 'dark' : 'light' }, { name: 'prefers-reduced-motion', value: 'reduce' }] });
  await t.ev(`Date.prototype.getHours = () => ${theme === 'night' ? 21 : 9};
    window.__THREE_DEVTOOLS__ = new EventTarget(); __THREE_DEVTOOLS__.addEventListener('observe', e => { const r = e.detail; if (!r.domElement) return; const real = r.render;
      r.render = (s, c) => { const v = window.__look; if (v && c.isPerspectiveCamera && s.children.length > 5) { const k = c.clone(); k.clearViewOffset(); k.fov = 50; k.position.set(...v[0]); k.lookAt(...v[1]); k.updateProjectionMatrix(); k.updateMatrixWorld(); return real.call(r, s, k); } return real.call(r, s, c); }; });`);
  await t.openApp('Computer'); await t.waitFor(`document.querySelector('.computer-canvas') && !document.querySelector('.computer-message')`, 'ready', 20000);
  await t.ev(`document.querySelector('.window-maximize')?.click()`); await sleep(700);
  let was = 0;
  const move = (type, x, y = 160) => t.s('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: 1, clickCount: 1 });
  for (const [name, [turn, eye, at]] of Object.entries(VIEWS).filter(([n]) => !only.length || only.includes(n))) {
    await t.ev(`window.__look = undefined`);
    for (const by of turn === was ? [6, -6] : [turn - was]) { await move('mousePressed', 300); for (let i = 1; i <= 8; i++) await move('mouseMoved', 300 + (by * i) / 8); await t.ev(`window.__look = ${JSON.stringify([eye, at])}`); await move('mouseMoved', 300 + by + 1); await move('mouseMoved', 300 + by); await move('mouseReleased', 300 + by); }
    was = turn; await sleep(500); await shot(name);
  }
} catch (e) { console.log('ERR', e.message); }
t.finish(); await t.close();
