// Does 3D Viewer still work? Drives it in headless Chrome with real mouse,
// key and touch events, and checks that:
//   - three isn't asked for until the app opens;
//   - it turns by itself until first touched, then drawing stops, and with
//     reduced motion it never starts;
//   - a typed letter moves its key and letting go brings it back; Tab, Escape
//     and shortcuts move nothing; losing the focus lets go of every key;
//   - a click presses the key under it, and a drag turns the keyboard
//     without pressing a key or moving the window;
//   - the wheel and every toolbar button change the picture, and Reset
//     brings back the very same one;
//   - typing in another app moves nothing;
//   - nothing is drawn while minimized, and it can be typed on again after;
//   - opening and closing ten times leaves no canvas and no live 3D context;
//   - it fits at 400×300, maximized, on a phone (with a pinch, a tap and a
//     page that doesn't scroll), in dark, and full screen under the Wii;
//   - without 3D, or with its code missing, it says so, and Try Again works;
//   - no page errors.
//
//   node .claude/skills/know-how/viewer-check.mjs http://127.0.0.1:5199 [outDir]
import { launch, sleep } from './cdp.mjs';

const [appUrl = 'http://127.0.0.1:5199', outDir] = process.argv.slice(2);
// A computer with no graphics card (a cloud one) draws WebGL in software, which Chrome wants asked for
const chromeArgs = ['--enable-unsafe-swiftshader'];
const APP = '.window:not(.window-hidden) .viewer-app';
const STAGE = `document.querySelector('${APP} .viewer-stage')`;

/** Counts what is drawn, and every 3D context made; call before the app opens */
const spy = (t) => t.ev(`(() => {
  window.__draws = 0;
  window.__contexts = [];
  for (const f of ['drawElements', 'drawArrays']) {
    const real = WebGL2RenderingContext.prototype[f];
    WebGL2RenderingContext.prototype[f] = function (...a) { window.__draws++; return real.apply(this, a); };
  }
  const get = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (kind, ...a) {
    if (kind === 'webgl2' && window.__no3d) return null;
    const c = get.call(this, kind, ...a);
    if (kind === 'webgl2' && c && !window.__contexts.includes(c)) window.__contexts.push(c);
    return c;
  };
})()`);

const helpers = (t) => {
  const ready = () => t.waitFor(`document.querySelector('${APP} .viewer-canvas') && !document.querySelector('${APP} .viewer-message')`, 'the keyboard', 20000);
  const draws = () => t.ev('window.__draws');
  /** Whether anything is drawn in the next `ms` */
  const drawing = async (ms = 400) => { const before = await draws(); await sleep(ms); return (await draws()) > before; };
  const still = async () => {
    const end = Date.now() + 10000;
    while (Date.now() < end) if (!(await drawing(250))) return true;
    return false;
  };
  /** The picture itself, to compare two; waits for it to be still first. Not the last few pixels round
   *  the edge: the window's round corners there are smoothed a hair differently from one shot to the next */
  const picture = async () => {
    await still();
    const clip = await t.ev(`(() => { const b = ${STAGE}.getBoundingClientRect(); return { x: b.x + 8, y: b.y + 8, width: b.width - 16, height: b.height - 16, scale: 1 }; })()`);
    return (await t.s('Page.captureScreenshot', { format: 'png', clip })).data;
  };
  const down = () => t.ev(`${STAGE}.dataset.keysDown`);
  const key = (type, code, name, modifiers = 0) => t.s('Input.dispatchKeyEvent', { type: type === 'down' ? 'rawKeyDown' : 'keyUp', code, key: name, modifiers });
  const button = (label) => t.ev(`[...document.querySelectorAll('${APP} button')].find(b => (b.getAttribute('aria-label') ?? b.textContent) === ${JSON.stringify(label)}).click()`);
  const box = (expr = STAGE) => t.ev(`(() => { const b = (${expr}).getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height, cx: b.x + b.width / 2, cy: b.y + b.height / 2 }; })()`);
  /** The canvas fills the stage, sharply; the toolbar isn't cut off; nothing scrolls */
  const fits = () => t.ev(`(() => {
    const stage = ${STAGE}, canvas = stage.querySelector('canvas'), app = stage.closest('.viewer-app'), content = app.closest('.window-content');
    const ratio = Math.min(2, devicePixelRatio), edge = app.getBoundingClientRect();
    const cut = [...app.querySelectorAll('button')].filter(b => { const r = b.getBoundingClientRect(); return r.left < edge.left || r.right > edge.right + 0.5 || r.right > innerWidth; });
    const problems = [];
    if (Math.abs(canvas.width - stage.clientWidth * ratio) > 2 || Math.abs(canvas.height - stage.clientHeight * ratio) > 2) problems.push('canvas ' + canvas.width + 'x' + canvas.height + ' for ' + stage.clientWidth + 'x' + stage.clientHeight + ' at ' + ratio);
    if (stage.clientHeight < 150) problems.push('stage only ' + stage.clientHeight + ' tall');
    if (cut.length) problems.push(cut.length + ' buttons cut off');
    if (content.scrollHeight > content.clientHeight + 1 || content.scrollWidth > content.clientWidth + 1) problems.push('it scrolls');
    return problems.join('; ');
  })()`);
  return { ready, draws, drawing, still, picture, down, key, button, box, fits };
};
const checkFits = async (t, h, where) => { await h.still(); const wrong = await h.fits(); t.check(`${where}: it fits`, wrong === '', wrong); };

const laptop = async () => {
  const t = await launch(appUrl, outDir, { width: 1400, height: 900, chromeArgs });
  const h = helpers(t);
  try {
    await spy(t);
    const asked = () => t.ev(`performance.getEntriesByType('resource').filter(r => /\\/three|Viewer\\/scene/.test(r.name)).length`);
    t.check('three is not asked for before the app opens', (await asked()) === 0);
    await t.openApp('3D Viewer');
    await h.ready();
    t.check('…and is once it does', (await asked()) > 0);
    t.check('one canvas', (await t.ev(`document.querySelectorAll('.viewer-canvas').length`)) === 1);
    t.check('it turns by itself at first', await h.drawing());
    t.check('it is ready to type on', await t.ev(`document.activeElement === ${STAGE}`));

    // ---- Typing
    await h.key('down', 'KeyA', 'a');
    t.check('typing a letter presses its key', (await h.down()) === 'KeyA', await h.down());
    t.check('…and stops the turning', await h.still());
    const held = await h.picture();
    await h.key('up', 'KeyA', 'a');
    const rest = await h.picture();
    t.check('the key is seen to move', held !== rest && (await h.down()) === '');
    await h.key('down', 'KeyA', 'a');
    const again = await h.picture();
    await h.key('up', 'KeyA', 'a');
    t.check('it goes down and comes back to the same places', again === held && (await h.picture()) === rest);
    await h.key('down', 'ShiftLeft', 'Shift', 8);
    await h.key('down', 'KeyB', 'B', 8);
    t.check('two keys at once', (await h.down()) === 'ShiftLeft KeyB', await h.down());
    await t.ev(`${STAGE}.blur()`);
    t.check('losing the focus lets go of every key', (await h.down()) === '');
    await t.ev(`${STAGE}.focus()`);
    const none = [];
    for (const [code, name, modifiers] of [['Escape', 'Escape', 0], ['KeyK', 'k', 4], ['KeyK', 'k', 2], ['KeyK', 'k', 1]]) {
      await h.key('down', code, name, modifiers);
      if (await h.down()) none.push(`${code}+${modifiers}`);
      await h.key('up', code, name, modifiers);
    }
    t.check('Escape and shortcuts move nothing', none.length === 0, none.join(', '));
    await t.ev(`${STAGE}.focus()`);

    // ---- Mouse
    await h.button('Reset');
    const home = await h.picture();
    const at = await h.box();
    const mouse = (type, x, y) => t.s('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 });
    await mouse('mousePressed', at.cx, at.cy);
    const clicked = await h.down();
    await mouse('mouseReleased', at.cx, at.cy);
    t.check('a click presses the key under it', /^(Key|Space)/.test(clicked) && (await h.down()) === '', clicked);
    t.check('…and it springs back, nothing else moved', (await h.picture()) === home);
    const windowBox = JSON.stringify(await h.box(`document.querySelector('.window')`));
    await mouse('mousePressed', at.cx, at.cy);
    for (let i = 1; i <= 6; i++) await mouse('mouseMoved', at.cx + i * 12, at.cy + i * 3);
    t.check('a drag lets go of the key', (await h.down()) === '');
    await sleep(120);
    await mouse('mouseReleased', at.cx + 72, at.cy + 18);
    t.check('a drag turns the keyboard', (await h.picture()) !== home);
    t.check('…and leaves the window where it was', JSON.stringify(await h.box(`document.querySelector('.window')`)) === windowBox);
    await h.button('Reset');
    t.check('Reset puts it back exactly', (await h.picture()) === home);
    await t.s('Input.dispatchMouseEvent', { type: 'mouseWheel', x: at.cx, y: at.cy, deltaX: 0, deltaY: -240 });
    t.check('the wheel zooms', (await h.picture()) !== home);

    // ---- The toolbar
    const same = [];
    for (const label of ['Turn left', 'Turn right', 'Tilt up', 'Tilt down', 'Zoom out', 'Zoom in']) {
      await h.button('Reset');
      await h.still();
      await h.button(label);
      if ((await h.picture()) === home) same.push(label);
    }
    await h.button('Reset');
    for (const label of ['Graphite', 'Clear blue']) {
      await h.button(label);
      if ((await h.picture()) === home) same.push(label);
      await t.shot(`viewer-${label.replace(' ', '-').toLowerCase()}.png`, '.window');
    }
    t.check('every toolbar button changes the picture', same.length === 0, same.join(', '));
    await h.button('Beige');
    t.check('beige again is the first picture again', (await h.picture()) === home);
    await checkFits(t, h, '400×300');
    await t.shot('viewer-small.png', '.window');

    // ---- Other apps, and minimized
    await t.openApp('Terminal');
    await t.ev(`document.querySelector('.terminal-input-field').focus()`);
    const drawn = await h.draws();
    await h.key('down', 'KeyA', 'a');
    t.check('typing in Terminal moves nothing here', (await h.down()) === '' && (await h.draws()) === drawn);
    await h.key('up', 'KeyA', 'a');
    await t.ev(`document.querySelector('.terminal-input-field').closest('.window').querySelector('.window-close').click()`);
    await t.settle();
    await t.ev(`document.querySelector('.viewer-app').closest('.window').querySelector('.window-close').click()`);
    await t.openApp('3D Viewer');
    await h.ready();
    t.check('opened again, it is turning', await h.drawing());
    await t.ev(`document.querySelector('.window-minimize').click()`);
    await sleep(450);
    t.check('minimized, nothing is drawn', !(await h.drawing(700)));
    await t.ev(`[...document.querySelectorAll('.dock-item')].find(d => d.textContent.trim() === '3D Viewer').click()`);
    await sleep(450);
    t.check('back from the Dock, it is drawing again', await h.drawing());
    await h.key('down', 'KeyQ', 'q');
    t.check('…and can be typed on at once', (await h.down()) === 'KeyQ', await h.down());
    await h.key('up', 'KeyQ', 'q');

    // ---- Maximized, and dark
    await t.ev(`document.querySelector('.window-maximize').click()`);
    await t.settle();
    await checkFits(t, h, 'maximized');
    await t.s('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'dark' }] });
    const mat = await t.ev(`getComputedStyle(${STAGE}).backgroundImage`);
    t.check('dark: what is behind it is dark', Math.max(...mat.match(/rgb\([^)]*\)/g).flatMap(c => c.match(/\d+/g).map(Number))) < 90, mat);
    await t.shot('viewer-dark.png');

    // ---- Reduced motion
    await t.closeApps();
    await t.s('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    await t.openApp('3D Viewer');
    await h.ready();
    await sleep(500);
    t.check('with reduced motion it keeps still, but is drawn', !(await h.drawing(700)) && (await h.draws()) > 0);
    await t.s('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });

    // ---- Ten times over
    await t.closeApps();
    for (let i = 0; i < 10; i++) {
      await t.openApp('3D Viewer');
      await h.ready();
      await t.ev(`document.querySelector('.window-close').click()`);
      await t.waitFor(`!document.querySelector('.viewer-app')`, 'it to close', 5000);
    }
    // Closed before its code has arrived, too
    await t.openApp('3D Viewer');
    await t.closeApps();
    const left = await t.ev(`({ canvases: document.querySelectorAll('.viewer-canvas').length, live: window.__contexts.filter(c => !c.isContextLost()).length, made: window.__contexts.length })`);
    t.check('opened and closed ten times, no canvas or 3D context is left', left.canvases === 0 && left.live === 0 && left.made >= 11, JSON.stringify(left));
    t.check('…and nothing is still drawing', !(await h.drawing()));

    // ---- No 3D
    await t.ev('window.__no3d = true');
    await t.openApp('3D Viewer');
    t.check('without 3D it says so', await t.ev(`/WebGL/.test(document.querySelector('.viewer-message')?.textContent) && !document.querySelector('.viewer-canvas')`));
    t.check('…with its buttons off', await t.ev(`[...document.querySelectorAll('.viewer-toolbar button')].every(b => b.disabled)`));
    await t.ev('window.__no3d = false');
  } catch (e) { t.check('laptop script', false, e.message); }
  finally { t.finish(); await t.close(); }
};

const phoneAndWii = async () => {
  const t = await launch(appUrl, outDir, { width: 1000, height: 844, chromeArgs });
  const h = helpers(t);
  try {
    // ---- Its code doesn't arrive, then does
    await spy(t);
    await t.s('Network.enable');
    await t.s('Network.setBlockedURLs', { urls: ['*Viewer/scene.ts*'] });
    await t.openApp('3D Viewer');
    await t.waitFor(`/didn’t load/.test(document.querySelector('.viewer-message')?.textContent)`, 'the message', 10000);
    t.check('when its code doesn\'t load, it says so', true);
    await h.button('Try Again');
    await t.waitFor(`[...document.querySelectorAll('.viewer-message button')].some(b => b.textContent === 'Reload Page')`, 'Reload Page', 10000);
    t.check('…and offers to reload the page the second time', true);
    await t.s('Network.setBlockedURLs', { urls: [] });
    await h.button('Try Again');
    await h.ready();
    t.check('Try Again works once it can load', await h.drawing());

    // ---- A phone (the phone's Dock leaves it out, so opened first, then the screen shrinks)
    await t.ev(`document.querySelector('.window-maximize').click()`);
    await t.s('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 3, mobile: true });
    await t.s('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 2 });
    await t.settle();
    await h.button('Reset');
    await checkFits(t, h, 'phone');
    const home = await h.picture();
    const at = await h.box();
    const touch = (type, ...points) => t.s('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], id) => ({ x, y, id })) });
    await touch('touchStart', [at.cx, at.cy]);
    const tapped = await h.down();
    await touch('touchEnd');
    t.check('phone: a tap presses a key', tapped !== '' && (await h.down()) === '', tapped);
    await touch('touchStart', [at.cx, at.cy]);
    for (let i = 1; i <= 6; i++) await touch('touchMove', [at.cx + i * 4, at.cy - i * 14]);
    await touch('touchEnd');
    const turned = await h.picture();
    t.check('phone: a finger turns it, and the page stays put', turned !== home && (await t.ev(`scrollY === 0 && document.scrollingElement.scrollTop === 0`)));
    await h.button('Reset');
    await h.still();
    await touch('touchStart', [at.cx - 30, at.cy], [at.cx + 30, at.cy]);
    for (let i = 1; i <= 5; i++) await touch('touchMove', [at.cx - 30 - i * 12, at.cy], [at.cx + 30 + i * 12, at.cy]);
    await touch('touchEnd');
    t.check('phone: a pinch zooms, pressing nothing', (await h.picture()) !== home && (await h.down()) === '' && (await t.ev('visualViewport.scale')) === 1);
    await h.button('Reset');
    t.check('phone: Reset puts it back exactly', (await h.picture()) === home);
    await t.shot('viewer-phone.png');

    // ---- The Wii
    await t.s('Emulation.setTouchEmulationEnabled', { enabled: false });
    await t.s('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
    await t.ev(`localStorage.setItem('site-settings-v1', JSON.stringify({ os: 'wii' })); location.reload()`);
    await sleep(500);
    await t.waitFor(`document.querySelector('.wii-tile[data-channel]')`, 'the Wii Menu', 20000);
    await spy(t);
    await t.openApp('3D Viewer');
    await h.ready();
    await checkFits(t, h, 'the Wii');
    await h.key('down', 'KeyW', 'w');
    t.check('the Wii: it can be typed on at once', (await h.down()) === 'KeyW', await h.down());
    await h.key('up', 'KeyW', 'w');
    await t.shot('viewer-wii.png');
    await h.button('Turn left');
    await t.wiiHome();
    t.check('the Wii: nothing is drawn behind the Wii Menu', !(await h.drawing(700)));
  } catch (e) { t.check('phone and Wii script', false, e.message); }
  finally { t.finish(); await t.close(); }
};

await Promise.all([laptop(), phoneAndWii()]);
