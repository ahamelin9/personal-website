// Does Computer still work? Drives it in headless Chrome with real mouse,
// key and touch events, and checks that:
//   - three isn't asked for until the app opens, and drawing stops once
//     nothing moves;
//   - a typed letter moves its key and letting go brings it back; Escape and
//     shortcuts move nothing; losing the focus lets go of every key;
//   - a click presses the 3D key under it, which types too; Shift waits for
//     the next key; a drag turns the computer without moving the window;
//   - the mouse on the desk slides the arrow on the screen, a tap on it or
//     its button clicks, and holding it turns nothing;
//   - every toolbar button changes the picture, and Reset brings back the
//     very same one;
//   - you can sit down at it (the button, or a click on the screen) and step
//     back (the button, the wheel); sitting, the pointer is the small
//     desktop's arrow, each icon opens its program,
//     typing writes, a game moves by itself and waits while you are in
//     another app; Shut Down and the power button turn it off and on;
//   - a note is still there after the app is closed and opened, and a note, a
//     score and the sound being off after the page is loaded again;
//   - a game pauses and goes on (P, its title's button, the toolbar's), makes
//     sounds, and none with the sound off;
//   - nothing is drawn while minimized; ten opens and closes leave no canvas
//     and no live 3D context;
//   - it fits at 400×300, maximized, on a phone (with a pinch, a tap and a
//     page that doesn't scroll), in dark, and full screen under the Wii;
//   - sitting down on a phone shows the keyboard and mouse under the screen,
//     and they work; a game has thumb-sized buttons; sideways it still fits;
//   - without 3D, or with its code missing, it says so, and Try Again works;
//   - no page errors.
// What the programs themselves do is unit-tested (Computer/desktop/*.test.ts).
//
//   node .claude/skills/know-how/computer-check.mjs http://127.0.0.1:5199 [outDir]
import { launch, sleep } from './cdp.mjs';

const [appUrl = 'http://127.0.0.1:5199', outDir] = process.argv.slice(2);
// A computer with no graphics card (a cloud one) draws WebGL in software, which Chrome wants asked for
const chromeArgs = ['--enable-unsafe-swiftshader'];
const APP = '.window:not(.window-hidden) .computer-app';
const STAGE = `document.querySelector('${APP} .computer-stage')`;

/** Counts what is drawn, and every 3D context made; call before the app opens */
const spy = (t) => t.ev(`(() => {
  window.__draws = 0;
  window.__contexts = [];
  // The small desktop's clock stands still, or a new minute between two pictures would look like a change
  Date.prototype.getHours = () => 9;
  Date.prototype.getMinutes = () => 41;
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
  const ready = () => t.waitFor(`document.querySelector('${APP} .computer-canvas') && !document.querySelector('${APP} .computer-message')`, 'the computer', 20000);
  const draws = () => t.ev('window.__draws');
  /** Whether anything is drawn in the next `ms` */
  const drawing = async (ms = 400) => { const before = await draws(); await sleep(ms); return (await draws()) > before; };
  /** Waits until the page has had 12 frames in a row with nothing drawn. Counted in frames, not
   *  time: on a busy computer a quarter of a second can pass without one, and look like rest */
  const still = () => t.ev(`new Promise(done => {
    let seen = window.__draws, quiet = 0;
    const end = Date.now() + 10000;
    const look = () => {
      quiet = window.__draws === seen ? quiet + 1 : 0;
      seen = window.__draws;
      if (quiet >= 12 || Date.now() > end) done(quiet >= 12);
      else requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  })`);
  /** The picture itself, to compare two; waits for it to be still first. Not the last few pixels round
   *  the edge: the window's round corners there are smoothed a hair differently from one shot to the next. And on
   *  plain white: Chrome draws the gradient behind it one shade in 255 lighter or darker as it likes */
  const picture = async () => {
    await still();
    const clip = await t.ev(`(() => { const b = ${STAGE}.getBoundingClientRect(); ${STAGE}.style.background = 'white'; return { x: b.x + 8, y: b.y + 8, width: b.width - 16, height: b.height - 16, scale: 1 }; })()`);
    const { data } = await t.s('Page.captureScreenshot', { format: 'png', clip });
    await t.ev(`${STAGE}.style.background = ''`);
    return data;
  };
  const down = () => t.ev(`${STAGE}.dataset.keysDown`);
  const showing = () => t.ev(`${STAGE}.dataset.showing`);
  const seated = () => t.ev(`${STAGE}.dataset.seated !== undefined`);
  const key = (type, code, name, modifiers = 0) => t.s('Input.dispatchKeyEvent', { type: type === 'down' ? 'rawKeyDown' : 'keyUp', code, key: name, modifiers });
  const tapKey = async (code, name) => { await key('down', code, name); await key('up', code, name); };
  const button = (label) => t.ev(`[...document.querySelectorAll('${APP} button')].find(b => (b.getAttribute('aria-label') ?? b.textContent) === ${JSON.stringify(label)}).click()`);
  const box = (expr = STAGE) => t.ev(`(() => { const b = (${expr}).getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height, cx: b.x + b.width / 2, cy: b.y + b.height / 2 }; })()`);
  const mouse = (type, x, y, held = type !== 'mouseReleased') => t.s('Input.dispatchMouseEvent', { type, x, y, button: held || type === 'mouseReleased' ? 'left' : 'none', buttons: held ? 1 : 0, clickCount: 1 });
  const click = async (x, y) => { await mouse('mousePressed', x, y); await mouse('mouseReleased', x, y); };
  /** Somewhere the mouse is over a `kind` (key, screen, power, mouse, button: the last is the mouse's), looked for from the bottom up: `skip` finds so many first */
  const find = async (kind, skip = 0) => {
    const b = await box();
    // The desk's mouse is only ever to the right of the keyboard
    const left = kind === 'mouse' || kind === 'button' ? 0.65 : 0.2;
    for (let y = b.h * 0.94; y > b.h * 0.1; y -= Math.max(2, b.h * 0.017)) for (let x = b.w * left; x < b.w * 0.8; x += b.w * 0.017) {
      await mouse('mouseMoved', b.x + x, b.y + y, false);
      if ((await t.ev(`${STAGE}.dataset.over`)) === kind && !skip--) return { x: b.x + x, y: b.y + y };
    }
    throw new Error(`no ${kind} found`);
  };
  /** Sitting down, where a dot of the small desktop's 320×240 is in the page: the sums are scene.ts's near() */
  const dot = async (x, y) => {
    const b = await box(), h = Math.min(b.h / 1.04, (b.w / 1.03) * 0.75), w = (h * 4) / 3;
    // With the desk under it, the screen is at the top
    const middle = (await t.ev(`${STAGE}.dataset.desk !== undefined`)) ? b.y + h / 2 + 10 : b.cy;
    return [b.cx + (x / 320 - 0.5) * w, middle + (y / 240 - 0.5) * h];
  };
  const clickDot = async (x, y) => click(...(await dot(x, y)));
  const icon = (n) => clickDot(294 - Math.floor(n / 5) * 50, 32 + (n % 5) * 43);
  const sit = async () => { if (!(await seated())) await button('Sit Down'); await still(); };
  const arrow = async () => (await t.ev(`${STAGE}.dataset.arrow`)).split(' ').map(Number);
  /** Slides the mouse on the desk, held at `at`, until the arrow is by a dot; says where the hand ended up, still holding */
  const slideTo = async (at, x, y) => {
    const hand = { ...at }, before = await arrow();
    await mouse('mousePressed', hand.x, hand.y);
    // How many dots a pixel is worth, from a first try towards it
    hand.x += x > before[0] ? 12 : -12;
    await mouse('mouseMoved', hand.x, hand.y);
    const dots = Math.abs((await arrow())[0] - before[0]) / 12;
    for (let i = 0; i < 6; i++) {
      const [ax, ay] = await arrow();
      if (Math.hypot(x - ax, y - ay) < 7) break;
      hand.x += Math.round((x - ax) / dots);
      hand.y += Math.round((y - ay) / dots);
      await mouse('mouseMoved', hand.x, hand.y);
    }
    return hand;
  };
  /** The canvas fills the stage, sharply; the toolbar isn't cut off; nothing scrolls */
  const fits = () => t.ev(`(() => {
    const stage = ${STAGE}, canvas = stage.querySelector('canvas'), app = stage.closest('.computer-app'), content = app.closest('.window-content');
    const ratio = Math.min(2, devicePixelRatio), edge = app.getBoundingClientRect();
    const cut = [...app.querySelectorAll('button')].filter(b => { const r = b.getBoundingClientRect(); return r.left < edge.left || r.right > edge.right + 0.5 || r.right > innerWidth; });
    const problems = [];
    if (Math.abs(canvas.width - stage.clientWidth * ratio) > 2 || Math.abs(canvas.height - stage.clientHeight * ratio) > 2) problems.push('canvas ' + canvas.width + 'x' + canvas.height + ' for ' + stage.clientWidth + 'x' + stage.clientHeight + ' at ' + ratio);
    if (stage.clientHeight < 150) problems.push('stage only ' + stage.clientHeight + ' tall');
    if (cut.length) problems.push(cut.length + ' buttons cut off');
    if (content.scrollHeight > content.clientHeight + 1 || content.scrollWidth > content.clientWidth + 1) problems.push('it scrolls');
    return problems.join('; ');
  })()`);
  return { ready, draws, drawing, still, picture, down, showing, seated, key, tapKey, button, box, mouse, click, find, dot, clickDot, icon, sit, fits, arrow, slideTo };
};
const checkFits = async (t, h, where) => { await h.still(); const wrong = await h.fits(); t.check(`${where}: it fits`, wrong === '', wrong); };
const isDrawn = (t) => t.ev('window.__draws > 0');

// The whole computer: keys, mouse, toolbar
const outside = async () => {
  const t = await launch(appUrl, outDir, { width: 1400, height: 900, chromeArgs });
  const h = helpers(t);
  try {
    await spy(t);
    const asked = () => t.ev(`performance.getEntriesByType('resource').filter(r => /\\/three|Computer\\/scene/.test(r.name)).length`);
    t.check('three is not asked for before the app opens', (await asked()) === 0);
    await t.openApp('Computer');
    await h.ready();
    t.check('…and is once it does', (await asked()) > 0);
    t.check('one canvas', (await t.ev(`document.querySelectorAll('.computer-canvas').length`)) === 1);
    t.check('it is drawn, switched on, and then rests', (await h.still()) && (await isDrawn(t)) && (await h.showing()) === 'Desktop', await h.showing());
    t.check('it is ready to type on', await t.ev(`document.activeElement === ${STAGE}`));

    // ---- Typing
    const rest = await h.picture();
    await h.key('down', 'KeyA', 'a');
    t.check('typing a letter presses its key', (await h.down()) === 'KeyA', await h.down());
    const held = await h.picture();
    await h.key('up', 'KeyA', 'a');
    t.check('the key is seen to move, and comes back', held !== rest && (await h.picture()) === rest && (await h.down()) === '');
    await h.key('down', 'ShiftLeft', 'Shift', 8);
    await h.key('down', 'Numpad5', '5', 8);
    t.check('two keys at once, the number pad too', (await h.down()) === 'ShiftLeft Numpad5', await h.down());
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
    t.check('Reset is the view it opened on', home === rest);
    const at = await h.find('key', 40);
    await h.mouse('mousePressed', at.x, at.y);
    const clicked = await h.down();
    await h.mouse('mouseReleased', at.x, at.y);
    t.check('a click presses the key under it', clicked !== '' && (/^Shift/.test(clicked) || (await h.down()) === ''), clicked);
    if (/^Shift/.test(clicked)) await h.click(at.x, at.y);
    t.check('…and it springs back, nothing else moved', (await h.picture()) === home);
    const windowBox = JSON.stringify(await h.box(`document.querySelector('.window')`));
    await h.mouse('mousePressed', at.x, at.y);
    for (let i = 1; i <= 6; i++) await h.mouse('mouseMoved', at.x + i * 12, at.y + i * 3);
    t.check('a drag lets go of the key', (await h.down()) === '' || /^Shift/.test(clicked));
    await sleep(120);
    await h.mouse('mouseReleased', at.x + 72, at.y + 18);
    t.check('a drag turns the computer', (await h.picture()) !== home);
    t.check('…and leaves the window where it was', JSON.stringify(await h.box(`document.querySelector('.window')`)) === windowBox);
    await h.button('Reset');
    t.check('Reset puts it back exactly', (await h.picture()) === home);
    await t.s('Input.dispatchMouseEvent', { type: 'mouseWheel', x: at.x, y: at.y, deltaX: 0, deltaY: -240 });
    t.check('the wheel zooms', (await h.picture()) !== home);

    // ---- The toolbar
    const same = [];
    for (const label of ['Turn left', 'Turn right', 'Tilt up', 'Tilt down', 'Zoom out', 'Zoom in', 'Sit Down']) {
      await h.button('Reset');
      await h.still();
      await h.button(label);
      if ((await h.picture()) === home) same.push(label);
    }
    await h.button('Reset');
    for (const label of ['Grape', 'Strawberry', 'Tangerine', 'Graphite']) {
      await h.button(label);
      if ((await h.picture()) === home) same.push(label);
      await t.shot(`computer-${label.toLowerCase()}.png`, '.window');
    }
    t.check('every toolbar button changes the picture', same.length === 0, same.join(', '));
    await h.button('Teal');
    t.check('teal again is the first picture again', (await h.picture()) === home);
    await checkFits(t, h, '400×300');
    await t.shot('computer-small.png', '.window');

    // ---- Maximized, and dark
    await t.ev(`document.querySelector('.window-maximize').click()`);
    await t.settle();
    await checkFits(t, h, 'maximized');
    await t.s('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'dark' }] });
    const mat = await t.ev(`getComputedStyle(${STAGE}).backgroundImage`);
    t.check('dark: what is behind it is dark', Math.max(...mat.match(/rgb\([^)]*\)/g).flatMap(c => c.match(/\d+/g).map(Number))) < 90, mat);
    await t.shot('computer-dark.png');
  } catch (e) { t.check('outside script', false, e.message); }
  finally { t.finish(); await t.close(); }
};

// Sitting down at it: the small desktop, the power, other apps, opening and closing
const inside = async () => {
  const t = await launch(appUrl, outDir, { width: 1400, height: 900, chromeArgs });
  const h = helpers(t);
  try {
    await spy(t);
    await t.openApp('Computer');
    await h.ready();
    await h.still();
    const screen = await h.find('screen', 60);
    await h.click(screen.x, screen.y);
    t.check('a click on the screen sits down at it', (await h.still()) && (await h.seated()) && (await h.showing()) === 'Desktop');
    t.check('…and the button now steps back', await t.ev(`[...document.querySelectorAll('${APP} button')].some(b => b.textContent === 'Step Back')`));
    const b = await h.box();
    await t.s('Input.dispatchMouseEvent', { type: 'mouseWheel', x: b.cx, y: b.cy, deltaX: 0, deltaY: 200 });
    t.check('the wheel steps back', !(await h.seated()));
    await h.still();
    await h.sit();

    // ---- The visitor's own pointer is the small desktop's arrow, so it never trails
    const desk = await h.box();
    await h.mouse('mouseMoved', desk.cx, desk.cy, false);
    await h.still();
    const cursor = await t.ev(`getComputedStyle(${STAGE}).cursor`);
    t.check('sitting, the pointer is the small desktop\'s arrow', /url\("data:image\/png/.test(cursor), cursor.slice(0, 40));
    const idle = await h.draws();
    for (let i = 1; i <= 5; i++) await h.mouse('mouseMoved', desk.cx + i * 6, desk.cy + i * 3, false);
    await sleep(100);
    t.check('…and moving it over nothing draws nothing', (await h.draws()) === idle);

    const opened = [];
    // The second column first: an open window can cover it
    for (const i of [5, 6, 0, 1, 2, 3, 4]) { await h.icon(i); opened.push(await h.showing()); }
    t.check('each icon opens its program', opened.join() === 'Pac-Man,Tetris,Note Pad,Paint,Snake,Bricks,Mines', opened.join());
    await t.shot('computer-desktop.png', '.window');

    // ---- Writing
    await h.icon(0);
    const blank = await h.picture();
    await h.tapKey('KeyH', 'h');
    await h.tapKey('KeyI', 'i');
    const written = await h.picture();
    await h.tapKey('Backspace', 'Backspace');
    await h.tapKey('Backspace', 'Backspace');
    t.check('typing writes in Note Pad, and delete takes it back', written !== blank && (await h.picture()) === blank);
    await h.button('Step Back');
    const empty = await h.picture();
    const at = await h.find('key', 40);
    await h.click(at.x, at.y);
    const pressed = await h.picture();
    await h.tapKey('Backspace', 'Backspace');
    t.check('a clicked 3D key types too', pressed !== empty && (await h.picture()) === empty);
    await h.tapKey('KeyH', 'h');

    // ---- A game moves by itself, and waits while another app has the keys
    await h.sit();
    await h.icon(2);
    await h.still();
    await h.tapKey('ArrowUp', 'ArrowUp');
    t.check('Snake moves by itself once started', await h.drawing(300));
    await t.openApp('Terminal');
    await t.ev(`document.querySelector('.terminal-input-field').focus()`);
    t.check('…and waits while you are in another app', await h.still());
    const drawn = await h.draws();
    await h.key('down', 'KeyA', 'a');
    t.check('typing in Terminal moves nothing here', (await h.down()) === '' && (await h.draws()) === drawn);
    await h.key('up', 'KeyA', 'a');
    await t.ev(`document.querySelector('.terminal-input-field').closest('.window').querySelector('.window-close').click()`);
    await t.settle();

    // ---- Off and on
    await t.ev(`${STAGE}.focus()`);
    await h.clickDot(12, 6);
    await h.clickDot(40, 14 + 2 + 13 + 5 + 7 * 13 + 5 + 6);
    t.check('Shut Down turns it off', (await h.showing()) === 'off', await h.showing());
    t.check('…and nothing is drawn while it is', await h.still());
    await h.clickDot(160, 120);
    t.check('a click on the dark screen starts it', (await h.showing()) === 'starting', await h.showing());
    await t.waitFor(`${STAGE}.dataset.showing === 'Desktop'`, 'it to start', 8000);
    await h.button('Step Back');
    await h.still();
    const power = await h.find('power');
    await h.click(power.x, power.y);
    t.check('a power button turns it off', (await h.showing()) === 'off', await h.showing());
    await h.click(power.x, power.y);
    await t.waitFor(`${STAGE}.dataset.showing === 'Desktop'`, 'it to start again', 8000);

    // ---- Closed and opened, and minimized
    await h.sit();
    await h.icon(0);
    const note = await h.picture();
    await t.closeApps();
    await t.openApp('Computer');
    await h.ready();
    await h.sit();
    await h.icon(0);
    t.check('a note is still there after the app is closed', (await h.picture()) === note);
    await h.tapKey('Backspace', 'Backspace');
    t.check('…and it was really a note', (await h.picture()) !== note);
    await h.icon(3);
    await h.tapKey('Space', ' ');
    t.check('Bricks plays', await h.drawing(300));
    await t.ev(`document.querySelector('.window-minimize').click()`);
    await sleep(450);
    t.check('minimized, nothing is drawn, even mid-game', !(await h.drawing(700)));
    await t.ev(`[...document.querySelectorAll('.dock-item')].find(d => d.textContent.trim() === 'Computer').click()`);
    await sleep(450);
    t.check('back from the Dock, the game is paused', !(await h.drawing()));
    await h.tapKey('Space', ' ');
    t.check('…and space goes on with it', await h.drawing());
    await h.key('down', 'KeyQ', 'q');
    t.check('…and it can be typed on at once', (await h.down()) === 'KeyQ', await h.down());
    await h.key('up', 'KeyQ', 'q');

    // ---- Reduced motion
    await t.closeApps();
    await t.s('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    await t.openApp('Computer');
    await h.ready();
    await h.still();
    const before = await h.draws();
    await h.button('Sit Down');
    await h.still();
    const once = (await h.draws()) - before;
    await h.icon(0);
    await h.still();
    t.check('with reduced motion it sits down in one step', once > 0 && once < 1500, `${once} draws`);
    await t.s('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });

    // ---- Ten times over
    await t.closeApps();
    for (let i = 0; i < 10; i++) {
      await t.openApp('Computer');
      await h.ready();
      await t.ev(`document.querySelector('.window-close').click()`);
      await t.waitFor(`!document.querySelector('.computer-app')`, 'it to close', 5000);
    }
    // Closed before its code has arrived, too
    await t.openApp('Computer');
    await t.closeApps();
    const left = await t.ev(`({ canvases: document.querySelectorAll('.computer-canvas').length, live: window.__contexts.filter(c => !c.isContextLost()).length, made: window.__contexts.length })`);
    t.check('opened and closed ten times, no canvas or 3D context is left', left.canvases === 0 && left.live === 0 && left.made >= 11, JSON.stringify(left));
    t.check('…and nothing is still drawing', !(await h.drawing()));

    // ---- No 3D
    await t.ev('window.__no3d = true');
    await t.openApp('Computer');
    t.check('without 3D it says so', await t.ev(`/WebGL/.test(document.querySelector('.computer-message')?.textContent) && !document.querySelector('.computer-canvas')`));
    t.check('…with its buttons off', await t.ev(`[...document.querySelectorAll('.computer-toolbar button')].every(b => b.disabled)`));
    await t.ev('window.__no3d = false');
  } catch (e) { t.check('inside script', false, e.message); }
  finally { t.finish(); await t.close(); }
};

// The mouse on the desk, by itself: finding it takes a while
const deskMouse = async () => {
  const t = await launch(appUrl, outDir, { width: 1400, height: 900, chromeArgs });
  const h = helpers(t);
  try {
    await spy(t);
    await t.openApp('Computer');
    await h.ready();
    await h.still();
    const icons = [294, 32], view = await h.find('mouse');
    let hand = await h.slideTo(view, icons[0], icons[1] + 43);
    const there = await h.arrow();
    t.check('sliding the mouse on the desk moves the arrow', Math.hypot(there[0] - icons[0], there[1] - icons[1] - 43) < 12, there.join());
    t.check('…without turning the computer or clicking', await t.ev(`${STAGE}.dataset.turning === undefined && ${STAGE}.dataset.showing === 'Desktop'`));
    await h.mouse('mouseReleased', hand.x, hand.y);
    await h.still();
    t.check('…and letting go after a slide is no click', (await h.showing()) === 'Desktop', await h.showing());
    const body = await h.find('mouse');
    await h.click(body.x, body.y);
    t.check('a tap on it clicks', (await h.showing()) === 'Paint', await h.showing());
    hand = await h.slideTo(await h.find('mouse'), ...icons);
    await h.mouse('mouseReleased', hand.x, hand.y);
    await h.still();
    const front = await h.find('button');
    await h.click(front.x, front.y);
    t.check('its button clicks too', (await h.showing()) === 'Note Pad', await h.showing());
    hand = await h.slideTo(await h.find('mouse'), -400, 120);
    await h.mouse('mouseReleased', hand.x, hand.y);
    t.check('the arrow stops at the edge', (await h.arrow())[0] === 0, (await h.arrow()).join());
  } catch (e) { t.check('desk mouse script', false, e.message); }
  finally { t.finish(); await t.close(); }
};

// Pause, sound, and what is still there after the page loads again
const games = async () => {
  const t = await launch(appUrl, outDir, { width: 1400, height: 900, chromeArgs });
  const h = helpers(t);
  const listenIn = () => t.ev(`(() => {
    window.__notes = 0;
    const start = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (...a) { window.__notes++; return start.apply(this, a); };
  })()`);
  const notes = () => t.ev('window.__notes');
  const has = (label) => t.ev(`[...document.querySelectorAll('${APP} button')].some(b => b.getAttribute('aria-label') === ${JSON.stringify(label)})`);
  try {
    await spy(t);
    await listenIn();
    await t.openApp('Computer');
    await h.ready();
    await h.sit();
    t.check('nothing is heard on opening it', (await notes()) === 0);
    await h.icon(0);
    await h.tapKey('KeyM', 'm');
    await h.icon(6);
    t.check('before a game starts there is no Pause', !(await has('Pause')) && (await has('Sound off')));
    await h.tapKey('ArrowLeft', 'ArrowLeft');
    await h.tapKey('Space', ' ');
    await sleep(400);
    const first = await notes();
    t.check('a landing piece is heard', first > 0, first);
    await h.tapKey('KeyP', 'p');
    t.check('P pauses it', (await has('Go on')) && (await h.still()));
    await t.shot('computer-paused.png', '.window');
    await h.button('Go on');
    t.check('…and the toolbar goes on with it', (await has('Pause')) && (await h.drawing(1200)));
    // The title's own two buttons: Tetris is 182 wide in all, 40 across and 22 down
    const right = 40 + await t.ev(`import('/src/components/Apps/Computer/desktop/tetris.ts').then(m => m.createTetris({ disk: { best: {} }, held: new Set(), play() {} }).width)`) + 6;
    await h.clickDot(right - 23, 30);
    t.check('its title\'s button pauses too', await has('Go on'));
    await h.clickDot(80, 120);
    t.check('…and a click in it goes on', await has('Pause'));
    await h.clickDot(right - 10, 30);
    t.check('its title\'s other button turns the sound off', await has('Sound on'));
    const quiet = await notes();
    await h.tapKey('Space', ' ');
    await h.tapKey('Space', ' ');
    await sleep(300);
    t.check('…and then nothing is heard', (await notes()) === quiet);
    const score = await t.ev(`new Promise(done => setTimeout(() => done(JSON.parse(localStorage.getItem('computer-disk-v1')).best.tetris), 1300))`);
    await t.ev('location.reload()');
    await sleep(500);
    await t.waitFor(`document.querySelector('.dock-item')`, 'the desktop', 20000);
    await spy(t);
    await t.openApp('Computer');
    await h.ready();
    await h.sit();
    await h.icon(6);
    const kept = await t.ev(`JSON.parse(localStorage.getItem('computer-disk-v1'))`);
    t.check('after the page loads again: the score, the note, and the sound still off', score > 0 && kept.best.tetris === score && kept.note === 'm' && (await has('Sound on')), JSON.stringify({ ...kept, score }));
    await h.icon(0);
    await h.tapKey('KeyN', 'n');
    await sleep(1300);
    t.check('…and the note goes on from where it was', (await t.ev(`JSON.parse(localStorage.getItem('computer-disk-v1')).note`)) === 'mn');
  } catch (e) { t.check('games script', false, e.message); }
  finally { t.finish(); await t.close(); }
};

const phone = async () => {
  const t = await launch(appUrl, outDir, { width: 1000, height: 844, chromeArgs });
  const h = helpers(t);
  try {
    // ---- Its code doesn't arrive, then does
    await spy(t);
    await t.s('Network.enable');
    await t.s('Network.setBlockedURLs', { urls: ['*Computer/scene.ts*'] });
    await t.openApp('Computer');
    await t.waitFor(`/didn’t load/.test(document.querySelector('.computer-message')?.textContent)`, 'the message', 10000);
    t.check('when its code doesn\'t load, it says so', true);
    await h.button('Try Again');
    await t.waitFor(`[...document.querySelectorAll('.computer-message button')].some(b => b.textContent === 'Reload Page')`, 'Reload Page', 10000);
    t.check('…and offers to reload the page the second time', true);
    await t.s('Network.setBlockedURLs', { urls: [] });
    await h.button('Try Again');
    await h.ready();
    t.check('Try Again works once it can load', (await h.still()) && (await isDrawn(t)));

    // ---- A phone (opened wide for the checks above, then the screen shrinks)
    await t.ev(`document.querySelector('.window-maximize').click()`);
    await t.s('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 3, mobile: true });
    await t.s('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 2 });
    await t.settle();
    await h.button('Reset');
    await checkFits(t, h, 'phone');
    const home = await h.picture();
    const at = await h.find('key', 30), mid = await h.box();
    const touch = (type, ...points) => t.s('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], id) => ({ x, y, id })) });
    await touch('touchStart', [at.x, at.y]);
    const tapped = await h.down();
    await touch('touchEnd');
    t.check('phone: a tap presses a key', tapped !== '', tapped);
    if (await h.down()) { await touch('touchStart', [at.x, at.y]); await touch('touchEnd'); }
    await touch('touchStart', [at.x, at.y]);
    for (let i = 1; i <= 6; i++) await touch('touchMove', [at.x + i * 4, at.y - i * 14]);
    await touch('touchEnd');
    const turned = await h.picture();
    t.check('phone: a finger turns it, and the page stays put', turned !== home && (await t.ev(`scrollY === 0 && document.scrollingElement.scrollTop === 0`)));
    await h.button('Reset');
    await h.still();
    await touch('touchStart', [mid.cx - 30, mid.cy], [mid.cx + 30, mid.cy]);
    for (let i = 1; i <= 5; i++) await touch('touchMove', [mid.cx - 30 - i * 12, mid.cy], [mid.cx + 30 + i * 12, mid.cy]);
    await touch('touchEnd');
    t.check('phone: a pinch zooms, pressing nothing', (await h.picture()) !== home && (await h.down()) === '' && (await t.ev('visualViewport.scale')) === 1);
    await h.button('Reset');
    t.check('phone: Reset puts it back exactly', (await h.picture()) === home);
    await t.shot('computer-phone.png');
    const glass = await h.find('screen', 60);
    await touch('touchStart', [glass.x, glass.y]);
    await touch('touchEnd');
    t.check('phone: a tap on the screen sits down', (await h.still()) && (await h.seated()));
    const tap = async (x, y, ms = 0) => { await touch('touchStart', [x, y]); await sleep(ms); await touch('touchEnd'); };
    const tapIcon = async (n) => tap(...(await h.dot(294 - Math.floor(n / 5) * 50, 32 + (n % 5) * 43)));
    const desk = () => t.ev(`Number(${STAGE}.dataset.desk ?? 0)`);
    const kept = () => t.ev(`JSON.parse(localStorage.getItem('computer-disk-v1') ?? '{}')`);
    t.check('phone: sitting, the desk shows under the screen', (await desk()) > 100, await desk());
    await t.shot('computer-phone-seated.png');
    await tapIcon(6);
    t.check('phone: a tap opens a program', (await h.showing()) === 'Tetris', await h.showing());
    await t.settle();
    const thumbs = await t.ev(`[...document.querySelectorAll('.computer-pad button')].map(b => { const r = b.getBoundingClientRect(); return { label: b.getAttribute('aria-label'), x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, h: r.height, right: r.right }; })`);
    t.check('phone: a game has thumb-sized buttons', thumbs.length === 6 && thumbs.every(b => b.w >= 44 && b.h >= 44 && b.right <= 390), JSON.stringify(thumbs.map(b => [b.label, Math.round(b.w), Math.round(b.h)])));
    await checkFits(t, h, 'phone, playing');
    const thumb = async (label, ms) => { const b = thumbs.find(one => one.label === label); await tap(b.x, b.y, ms); };
    await thumb('Left');
    const left = thumbs.find(b => b.label === 'Left');
    await touch('touchStart', [left.x, left.y]);
    t.check('phone: …which press the 3D keys too', (await h.down()) === 'ArrowLeft', await h.down());
    await touch('touchEnd');
    t.check('phone: …until they are let go of', (await h.down()) === '', await h.down());
    await thumb('Drop');
    await h.button('Pause');
    await sleep(1300);
    t.check('phone: the score is saved', (await kept()).best?.tetris > 0, JSON.stringify((await kept()).best));
    await t.shot('computer-phone-playing.png');
    // Note Pad, on the 3D keyboard: a letter is far bigger than when the whole desk shows
    await h.clickDot(47, 32);
    await tapIcon(0);
    await t.settle();
    await h.still();
    const letter = await h.find('key', 45);
    await tap(letter.x, letter.y);
    await tap(letter.x, letter.y);
    await sleep(1300);
    t.check('phone: tapping the 3D keys writes a note', (await kept()).note?.length === 2, JSON.stringify((await kept()).note));
    await t.shot('computer-phone-note.png');
    await h.clickDot(27, 34);
    await h.still();
    const body = await h.find('mouse'), was = await h.arrow();
    await touch('touchStart', [body.x, body.y]);
    for (let i = 1; i <= 5; i++) await touch('touchMove', [body.x - i * 5, body.y + i * 3]);
    await touch('touchEnd');
    const now = await h.arrow();
    t.check('phone: the mouse under the screen moves the arrow, still sitting', now[0] < was[0] && now[1] > was[1] && (await h.seated()), `${was} to ${now}`);
    await t.s('Emulation.setDeviceMetricsOverride', { width: 844, height: 390, deviceScaleFactor: 3, mobile: true });
    await t.settle();
    await tapIcon(5);
    await t.settle();
    const side = await t.ev(`(() => { const s = ${STAGE}.getBoundingClientRect(), half = s.height * 0.68, mid = s.x + s.width / 2; return { stage: s.height, over: [...document.querySelectorAll('.computer-pad button')].filter(b => { const r = b.getBoundingClientRect(); return r.right > mid - half && r.left < mid + half; }).length, buttons: document.querySelectorAll('.computer-pad button').length }; })()`);
    t.check('phone, sideways: the buttons are beside the screen, not over it', side.buttons === 5 && side.over === 0 && side.stage > 150, JSON.stringify(side));
    await t.shot('computer-phone-sideways.png');
  } catch (e) { t.check('phone script', false, e.message); }
  finally { t.finish(); await t.close(); }
};

const wii = async () => {
  const t = await launch(appUrl, outDir, { width: 1280, height: 800, chromeArgs });
  const h = helpers(t);
  try {
    await t.ev(`localStorage.setItem('site-settings-v1', JSON.stringify({ os: 'wii' })); location.reload()`);
    await sleep(500);
    await t.waitFor(`document.querySelector('.wii-tile[data-channel]')`, 'the Wii Menu', 20000);
    await spy(t);
    await t.openApp('Computer');
    await h.ready();
    await checkFits(t, h, 'the Wii');
    await h.key('down', 'KeyW', 'w');
    t.check('the Wii: it can be typed on at once', (await h.down()) === 'KeyW', await h.down());
    await h.key('up', 'KeyW', 'w');
    await t.shot('computer-wii.png');
    await h.sit();
    await h.icon(3);
    await h.tapKey('Space', ' ');
    t.check('the Wii: a game plays', await h.drawing(300));
    await t.wiiHome();
    t.check('the Wii: nothing is drawn behind the Wii Menu', !(await h.drawing(700)));
  } catch (e) { t.check('Wii script', false, e.message); }
  finally { t.finish(); await t.close(); }
};

await Promise.all([outside(), inside(), deskMouse(), games(), phone(), wii()]);
