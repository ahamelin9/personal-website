// How hard Computer works while a game is played, and whether that grows.
// It plays Pac-Man, the busiest, sitting down in a big window on a sharp screen:
//   - as fast as the machine can draw, for how long one picture takes;
//   - turning the room, as fast as the machine can draw, which is all of it each time;
//   - at a normal 60 a second, for how much of the page's time that is, and
//     whether memory, sound or things on the graphics card pile up.
// Numbers are for this machine, so compare before and after a change on the
// same one, with nothing else running. It needs a real graphics card.
//
//   node .claude/skills/know-how/computer-speed.mjs http://127.0.0.1:5173 [seconds]
import { launch, sleep } from './cdp.mjs';

const [url = 'http://127.0.0.1:5173', seconds = '20'] = process.argv.slice(2);
const count = `(() => {
  const n = window.__n = { frames: 0, calls: 0, triangles: 0, uploads: 0, pixels: 0, textures: 0, buffers: 0, notes: 0 };
  const G = WebGL2RenderingContext.prototype, wrap = (o, f, by) => { const real = o[f]; o[f] = function (...a) { by(a); return real.apply(this, a); }; };
  wrap(G, 'drawElements', a => { n.calls++; n.triangles += a[1] / 3; });
  wrap(G, 'drawArrays', a => { n.calls++; n.triangles += a[2] / 3; });
  wrap(G, 'drawElementsInstanced', a => { n.calls++; n.triangles += a[1] / 3 * a[4]; });
  for (const f of ['texImage2D', 'texSubImage2D']) wrap(G, f, a => { const s = a.at(-1); n.uploads++; if (s?.width) n.pixels += s.width * s.height; });
  wrap(G, 'createTexture', () => n.textures++); wrap(G, 'deleteTexture', () => n.textures--);
  wrap(G, 'createBuffer', () => n.buffers++); wrap(G, 'deleteBuffer', () => n.buffers--);
  wrap(OscillatorNode.prototype, 'start', () => n.notes++);
  const tick = () => { n.frames++; requestAnimationFrame(tick); }; tick();
})()`;

/** What it is doing, how Chrome is started, and for how long if it is to look for growth */
const run = async (name, chromeArgs, long, turning = false) => {
  const t = await launch(url, undefined, { width: 1440, height: 900, chromeArgs });
  const key = (type, key, code) => t.s('Input.dispatchKeyEvent', { type, key, code, ...(key === ' ' && type === 'keyDown' ? { text: ' ' } : {}) });
  const tap = async (k, code) => { await key('keyDown', k, code); await sleep(30); await key('keyUp', k, code); };
  try {
    await t.s('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 2, mobile: false });
    await t.ev(count);
    await t.openApp('Computer');
    await t.waitFor(`document.querySelector('.computer-canvas') && !document.querySelector('.computer-message')`, 'the computer', 20000);
    await t.ev(`document.querySelector('.window-maximize').click()`);
    await sleep(600);
    if (turning) {
      const at = async () => t.ev('({ ...window.__n, at: performance.now() })'), move = (type, x) => t.s('Input.dispatchMouseEvent', { type, x, y: 160, button: 'left', buttons: 1, clickCount: 1 });
      await move('mousePressed', 700);
      const turn = async (ms) => { for (let i = 0, end = Date.now() + ms; Date.now() < end; i++) await move('mouseMoved', 700 + Math.sin(i / 60) * 60); };
      await turn(500);
      const a = await at();
      await turn(4000);
      const z = await at(), f = z.frames - a.frames;
      await move('mouseReleased', 700);
      console.log(`${name}\n  ${((z.at - a.at) / f).toFixed(1)} ms a picture; ${((z.calls - a.calls) / f).toFixed(0)} draws, ${((z.triangles - a.triangles) / f / 1000).toFixed(0)}k triangles; canvas ${await t.ev(`document.querySelector('.computer-canvas').width`)} wide`);
      return;
    }
    await t.ev(`[...document.querySelectorAll('.computer-app button')].find(b => b.textContent === 'Sit Down').click()`);
    await sleep(1800);
    // Pac-Man's icon, worked out as computer-check.mjs does
    const b = await t.ev(`(() => { const b = document.querySelector('.computer-stage').getBoundingClientRect(); return { cx: b.x + b.width / 2, cy: b.y + b.height / 2, w: b.width, h: b.height }; })()`);
    const h = Math.min(b.h / 1.04, (b.w / 1.03) * 0.75), w = (h * 4) / 3, x = b.cx + (244 / 320 - 0.5) * w, y = b.cy + (32 / 240 - 0.5) * h;
    for (const type of ['mousePressed', 'mouseReleased']) await t.s('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
    await sleep(500);
    const showing = await t.ev(`document.querySelector('.computer-stage').dataset.showing`);
    const card = await t.ev(`(() => { const g = document.createElement('canvas').getContext('webgl2'), i = g.getExtension('WEBGL_debug_renderer_info'); return g.getParameter(i.UNMASKED_RENDERER_WEBGL); })()`);
    await t.s('Performance.enable');
    const read = async () => {
      const m = Object.fromEntries((await t.s('Performance.getMetrics')).metrics.map(({ name, value }) => [name, value]));
      return { ...(await t.ev('({ ...window.__n })')), busy: m.TaskDuration, at: m.Timestamp, heap: m.JSHeapUsedSize / 1e6 };
    };
    const ways = [['ArrowLeft'], ['ArrowUp'], ['ArrowRight'], ['ArrowDown']];
    const play = async (ms) => { for (let i = 0, end = Date.now() + ms; Date.now() < end; i++) { await tap(' ', 'Space'); await tap(ways[i % 4][0], ways[i % 4][0]); await sleep(250); } };
    await play(1500);
    const lap = async (ms) => {
      await t.s('HeapProfiler.collectGarbage');
      const a = await read();
      await play(ms);
      const z = await read(), s = z.at - a.at, per = (k) => (z[k] - a[k]) / (z.frames - a.frames);
      return { fps: (z.frames - a.frames) / s, busy: (z.busy - a.busy) / s, calls: per('calls'), triangles: per('triangles'), mb: (z.pixels - a.pixels) * 4 / 1e6 / s, textures: z.textures, buffers: z.buffers, heap: a.heap };
    };
    const laps = long ? [await lap(long / 2), await lap(long / 2)] : [await lap(5000)];
    console.log(`${name} (${showing}, ${card})`);
    for (const l of laps) console.log(`  ${l.fps.toFixed(0)} pictures a second, ${(1000 / l.fps).toFixed(1)} ms each; page busy ${(l.busy * 100).toFixed(0)}%; a picture has ${l.calls.toFixed(0)} draws, ${(l.triangles / 1000).toFixed(0)}k triangles; ${l.mb.toFixed(0)} MB a second to the card; memory ${l.heap.toFixed(1)} MB, ${l.textures} textures, ${l.buffers} buffers`);
  } catch (e) { console.log('FAILED', name, e.message); process.exitCode = 1; }
  finally { t.finish(); await t.close(); }
};
// One after the other: side by side they would slow each other down
const FLAT_OUT = ['--disable-gpu-vsync', '--disable-frame-rate-limit'];
await run('turning the room, flat out', FLAT_OUT, 0, true);
if (seconds === '0') process.exit();
await run('flat out', FLAT_OUT, 0);
await run('at 60 a second', [], Number(seconds) * 1000);
