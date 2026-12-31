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
//     desktop's arrow, each icon opens its program, Games opens them all and
//     what was played last is on the desktop, the computer answers at chess,
//     typing writes, a game moves by itself and waits while you are in
//     another app; Shut Down and the power button turn it off and on;
//   - a note is still there after the app is closed and opened, and a note, a
//     score and the sound being off after the page is loaded again;
//   - a level that hasn't been reached doesn't start, and one that has does;
//     Solitaire turns a card, and Undo puts it back;
//   - a game pauses and goes on (P, its title's button, the toolbar's), makes
//     sounds, and none with the sound off;
//   - nothing is drawn while minimized; ten opens and closes leave no canvas
//     and no live 3D context;
//   - it fits at 400×300, maximized, on a phone (with a pinch, a tap and a
//     page that doesn't scroll), in dark, and full screen under the Wii;
//   - sitting down on a phone shows the keyboard and mouse under the screen,
//     and they work; a game has thumb-sized buttons; sideways it still fits;
//     two fingers at Pong each move a bat, and nothing zooms;
//   - the room: it is night in dark mode, the view stops level with the desk,
//     what melts out of the way comes back, and a slow device draws less
//     sharply while it moves;
//   - outside the windows it snows (or its season's like) and the mill turns
//     with nothing touched, and nothing is drawn for them sitting down, out
//     of sight or minimized;
//   - the piano: its floating button and the toolbar's walk over to it, keys
//     and letters play, several at once, the pedal and octaves work;
//   - its sheet music: following along moves the mark on, to the next page and
//     round to the start; pages turn; a picture of your own goes up, is there
//     after the page loads again, and can be taken down;
//   - a folk tune can be found, put up, followed and is kept; one by a living
//     composer is not shown. The Session's replies are made up here: its tunes
//     must never go through an AI (the apis skill, the-session.md), so never
//     record them;
//   - the recorded piano comes down only at the piano, and can be switched off;
//   - on a phone the piano turns sideways: low keys at the top, more of them,
//     the music along the side, and everything still fits;
//   - a finger's swipe turns the snake that way, wherever the finger is;
//   - what is hidden in the room can be found by hovering, and answers;
//   - without 3D, or with its code missing, it says so, and Try Again works;
//   - no page errors.
// What the programs themselves do is unit-tested (Computer/desktop/*.test.ts).
//
//   node .claude/skills/know-how/computer-check.mjs http://127.0.0.1:5199 [outDir] [--part room,phone]
import { writeFileSync } from 'node:fs';
import { launch as open, PATIENCE, sleep } from './cdp.mjs';

const [appUrl = 'http://127.0.0.1:5199', outDir] = process.argv.slice(2);
// A computer with no graphics card (a cloud one) draws WebGL in software, which Chrome wants asked for
const chromeArgs = ['--enable-unsafe-swiftshader'];
/** Each part opens one browser, first thing. How each part did and how long it took is said at its end, for check.mjs */
let starting;
/** How many dots to a pixel: a phone's three only for a picture somebody will look at. Without a graphics card a quarter
 *  of the dots takes half the time, and a finger or mouse lands the same. Parts that compare pictures need whole ones: a
 *  window that opens a pixel along looks different at half */
const SHARP = process.env.CHECK_SHOTS === '1' ? 3 : 0.5, WHOLE = Math.max(1, SHARP), COMPARES = ['inside', 'outside', 'music', 'phone'];
const launch = async (app, dir, options) => {
  const part = starting, began = Date.now(), t = await open(app, dir, { sharp: COMPARES.includes(part) ? 1 : Math.min(1, SHARP), ...options }), { finish } = t;
  let ok = true;
  const { check } = t;
  t.check = (name, passed, detail) => { ok &&= !!passed; check(name, passed, detail); };
  t.finish = (...a) => {
    ok = finish(...a) && ok;
    console.log(`PART ${part} ${ok ? 'ok' : 'failed'} ${Math.round((Date.now() - began) / 1000)}s`);
    return ok;
  };
  return t;
};
const APP = '.window:not(.window-hidden) .computer-app';
const STAGE = `document.querySelector('${APP} .computer-stage')`;

/** The weather never rests, so two pictures would never match: reduced motion holds it still, unless `moving`.
 *  Each call replaces the one before, so both are always said */
const media = (t, { dark = false, moving = false } = {}) => t.s('Emulation.setEmulatedMedia', { features: [
  { name: 'prefers-color-scheme', value: dark ? 'dark' : 'light' }, { name: 'prefers-reduced-motion', value: moving ? 'no-preference' : 'reduce' }
] });

/** Counts what is drawn, and every 3D context made, with the weather held still; call before the app opens */
const spy = async (t) => {
  await media(t);
  await t.ev(`(() => {
  window.__draws = 0;
  window.__contexts = [];
  // The small desktop's clock stands still, or a new minute between two pictures would look like a change
  Date.prototype.getHours = () => 9;
  Date.prototype.getMinutes = () => 41;
  // The wall clock's seconds hand would make any two pictures differ
  Date.prototype.getSeconds = Date.prototype.getMilliseconds = () => 0;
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
};

/** Keeps the small desktop's own picture as window.__screen, to see where something in it is. Before the app opens */
const seeScreen = (t) => t.ev(`(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...a) {
      const c = get.call(this, kind, ...a);
      // The wallpaper's is the same size, but is drawn once and never read
      if (kind === '2d' && a[0]?.willReadFrequently && this.width === 320 && this.height === 240) window.__screen = c;
      return c;
    };
  })()`);
const helpers = (t) => {
  // Until its first picture is up too: in software, with other checks beside it, that alone can take 15 seconds
  const ready = () => t.waitFor(`document.querySelector('${APP} .computer-canvas') && !document.querySelector('${APP} .computer-message, ${APP} .computer-opening')`, 'the computer', 50000);
  const draws = () => t.ev('window.__draws');
  /** Whether anything is drawn in the next `ms` */
  const drawing = async (ms = 400) => { const before = await draws(); await sleep(ms); return (await draws()) > before; };
  /** Waits until the page has had 12 frames in a row with nothing drawn. Counted in frames, not
   *  time: on a busy computer a quarter of a second can pass without one, and look like rest */
  const still = () => t.ev(`new Promise(done => {
    let seen = window.__draws, quiet = 0;
    const end = Date.now() + ${10000 * PATIENCE};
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
  /** Whether two pictures are the same to look at. Chrome shades a soft edge or a gradient a step of 255 lighter or
   *  darker as it likes, more so on a busy computer, so two steps are let go. If they differ, both are kept in outDir */
  const same = async (a, b, name = 'picture') => {
    if (a === b) return true;
    const most = await t.ev(`(async () => {
      const [a, b] = await Promise.all(${JSON.stringify([a, b])}.map(async data => {
        const image = new Image();
        image.src = 'data:image/png;base64,' + data;
        await image.decode();
        const c = new OffscreenCanvas(image.width, image.height).getContext('2d');
        c.drawImage(image, 0, 0);
        return c.getImageData(0, 0, image.width, image.height);
      }));
      if (a.width !== b.width || a.height !== b.height) return 255;
      let most = 0;
      for (let i = 0; i < a.data.length; i++) most = Math.max(most, Math.abs(a.data[i] - b.data[i]));
      return most;
    })()`);
    if (most > 2 && outDir) for (const [i, data] of [a, b].entries()) writeFileSync(`${outDir}/differs-${name}-${i + 1}.png`, Buffer.from(data, 'base64'));
    return most <= 2;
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
  /** Drags the view by so much, and holds still before letting go, so it doesn't glide on. It starts up on the wall or low on the left, never on the desk's mouse, which would slide */
  const drag = async (dx, dy) => {
    const b = await box(), x = dx ? b.cx - dx / 2 : b.x + b.w * 0.08, y = dy ? b.y + b.h * 0.92 : b.y + b.h * 0.08;
    await mouse('mousePressed', x, y);
    for (let i = 1; i <= 8; i++) await mouse('mouseMoved', x + (dx * i) / 8, y + (dy * i) / 8);
    await sleep(120);
    await mouse('mouseReleased', x + dx, y + dy);
  };
  /** Somewhere the mouse is over a `kind` (key, screen, power, mouse, button: the last is the mouse's), looked for from the bottom up: `skip` finds so many first */
  const find = async (kind, skip = 0) => {
    const b = await box();
    // The desk's mouse is only ever to the right of the keyboard
    const left = kind === 'mouse' || kind === 'button' ? 0.65 : 0.2;
    // The mouse's button is thin from this low, and the power button is the smallest, and on the computer, so above the keyboard
    const step = kind === 'power' ? 0.008 : kind === 'button' ? 0.01 : 0.017, start = kind === 'power' ? 0.75 : 0.94;
    // The page looks by itself, in the same order as a hand would: asking it after each of thousands of
    // moves took most of this check's time. A real move then has to agree
    for (let from = skip, tries = 0; tries < 20; from++, tries++) {
      const at = await t.ev(`(() => {
        const s = ${STAGE}, skip = ${from};
        let found = 0;
        for (let y = ${b.h * start}; y > ${b.h * 0.1}; y -= ${Math.max(2, b.h * step)}) for (let x = ${b.w * left}; x < ${b.w * 0.8}; x += ${b.w * step}) {
          s.dispatchEvent(new PointerEvent('pointermove', { clientX: ${b.x} + x, clientY: ${b.y} + y, pointerId: 99, pointerType: 'mouse', bubbles: true }));
          if (s.dataset.over === '${kind}' && found++ === skip) return { x: ${b.x} + x, y: ${b.y} + y };
        }
      })()`);
      if (!at) break;
      await mouse('mouseMoved', at.x, at.y, false);
      if ((await t.ev(`${STAGE}.dataset.over`)) === kind) return at;
    }
    throw new Error(`no ${kind} found`);
  };
  /** Sitting down, where a dot of the small desktop's 320×240 is in the page: the sums are scene.ts's near() */
  const dot = async (x, y) => {
    const b = await box(), closer = await t.ev(`${STAGE}.dataset.closer`), full = closer ? 1 : +(await t.ev(`${STAGE}.dataset.full`) ?? 1);
    // A game with the whole screen is the middle of the picture, so many times as big
    if (full > 1) [x, y] = [(x - 160) * full + 160, (y - 120) * full + 120];
    if (closer) {
      const [left, top, one] = closer.split(' ').map(Number);
      return [b.x + left + x * one, b.y + top + y * one];
    }
    const h = Math.min(b.h / 1.04, (b.w / 1.03) * 0.75), w = (h * 4) / 3;
    // With the desk under it, the screen is at the top
    const middle = (await t.ev(`${STAGE}.dataset.desk !== undefined`)) ? b.y + h / 2 + 10 : b.cy;
    return [b.cx + (x / 320 - 0.5) * w, middle + (y / 240 - 0.5) * h];
  };
  const clickDot = async (x, y) => click(...(await dot(x, y)));
  /** Down the right: Games, then the three games last played. In the column beside them, where a window can be on top: Note Pad, Paint and Dictionary */
  const icon = (n, column = 0) => clickDot(294 - column * 50, 32 + n * 43);
  /** From the apple menu, whatever is open */
  const program = async (title) => {
    await clickDot(12, 6);
    await clickDot(40, title === 'Paint' ? 65 : 52);
  };
  /** Where a game is in Games, five to a row */
  const tileOf = async (id) => {
    const i = await t.ev(`import('/src/components/Apps/Computer/desktop/program.ts').then(m => m.GAMES.indexOf(${JSON.stringify(id)}))`);
    return [36 + (i % 5) * 62, Math.min(228, 60 + Math.floor(i / 5) * 59)];
  };
  const game = async (id) => {
    await icon(0);
    await clickDot(...(await tileOf(id)));
  };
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
  return { ready, draws, drawing, still, picture, same, down, showing, seated, key, tapKey, button, box, mouse, click, drag, find, dot, clickDot, icon, program, tileOf, game, sit, fits, arrow, slideTo };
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
    t.check('the key is seen to move, and comes back', held !== rest && (await h.same(rest, await h.picture())) && (await h.down()) === '');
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
    t.check('Reset is the view it opened on', await h.same(home, rest));
    const at = await h.find('key', 40);
    await h.mouse('mousePressed', at.x, at.y);
    const clicked = await h.down();
    await h.mouse('mouseReleased', at.x, at.y);
    t.check('a click presses the key under it', clicked !== '' && (/^Shift/.test(clicked) || (await h.down()) === ''), clicked);
    if (/^Shift/.test(clicked)) await h.click(at.x, at.y);
    t.check('…and it springs back, nothing else moved', (await h.same(home, await h.picture())));
    const windowBox = JSON.stringify(await h.box(`document.querySelector('.window')`));
    await h.mouse('mousePressed', at.x, at.y);
    for (let i = 1; i <= 6; i++) await h.mouse('mouseMoved', at.x + i * 12, at.y + i * 3);
    t.check('a drag lets go of the key', (await h.down()) === '' || /^Shift/.test(clicked));
    await sleep(120);
    await h.mouse('mouseReleased', at.x + 72, at.y + 18);
    t.check('a drag turns the computer', !(await h.same(home, await h.picture())));
    t.check('…and leaves the window where it was', JSON.stringify(await h.box(`document.querySelector('.window')`)) === windowBox);
    await h.button('Reset');
    t.check('Reset puts it back exactly', (await h.same(home, await h.picture())));
    await t.s('Input.dispatchMouseEvent', { type: 'mouseWheel', x: at.x, y: at.y, deltaX: 0, deltaY: -240 });
    t.check('the wheel zooms', !(await h.same(home, await h.picture())));

    // ---- The toolbar
    const same = [];
    for (const label of ['Zoom out', 'Zoom in', 'Sit Down']) {
      await h.button('Reset');
      await h.still();
      await h.button(label);
      if ((await h.same(home, await h.picture()))) same.push(label);
    }
    await h.button('Reset');
    for (const label of ['Grape', 'Strawberry', 'Tangerine', 'Graphite']) {
      await h.button(label);
      if ((await h.same(home, await h.picture()))) same.push(label);
      await t.shot(`computer-${label.toLowerCase()}.png`, '.window');
    }
    t.check('every toolbar button changes the picture', same.length === 0, same.join(', '));
    await h.button('Teal');
    t.check('teal again is the first picture again', (await h.same(home, await h.picture())));
    await checkFits(t, h, '400×300');
    await t.shot('computer-small.png', '.window');

    // ---- Maximized, and dark
    await t.ev(`document.querySelector('.window-maximize').click()`);
    await t.settle();
    await checkFits(t, h, 'maximized');

    // ---- The room round it
    await h.button('Reset');
    /** How bright the whole picture is, from 0 to 255 */
    const brightness = async () => t.ev(`(async () => {
      const image = new Image();
      image.src = 'data:image/png;base64,${await h.picture()}';
      await image.decode();
      const c = Object.assign(document.createElement('canvas'), { width: 40, height: 30 }).getContext('2d');
      c.drawImage(image, 0, 0, 40, 30);
      const { data } = c.getImageData(0, 0, 40, 30);
      return Math.round(data.reduce((sum, v, i) => (i % 4 === 3 ? sum : sum + v), 0) / (data.length * 0.75));
    })()`);
    const day = await h.picture(), light = await brightness();
    await h.drag(0, -300);
    await h.still();
    const up = await h.picture();
    await h.drag(0, -200);
    t.check('it tilts no lower than level with the desk', (await h.same(up, await h.picture())) && up !== day);
    // All the way round, and back to the same view: everything that melted is back
    await h.button('Reset');
    await h.still();
    for (let i = 0; i < 6; i++) await h.drag(300, 0);
    await h.still();
    await h.button('Reset');
    t.check('what melts out of the way as it turns all comes back', await h.same(day, await h.picture(), 'melts'));

    await media(t, { dark: true });
    const mat = await t.ev(`getComputedStyle(${STAGE}).backgroundImage`);
    t.check('dark: what is behind it is dark', Math.max(...mat.match(/rgb\([^)]*\)/g).flatMap(c => c.match(/\d+/g).map(Number))) < 90, mat);
    await sleep(1200);
    const dark = await brightness();
    t.check('dark: it is night in the room', dark < light * 0.6, `${light} by day, ${dark} by night`);
    await media(t);
    await sleep(1200);
    t.check('…and light again is the same day as before', (await h.same(day, await h.picture())));
    await media(t, { dark: true });
    await sleep(1200);
    await t.shot('computer-dark.png');
  } catch (e) { t.check('outside script', false, e.message); }
  finally { t.finish(); await t.close(); }
};

// The room with everything moving: the weather, the piano, what is hidden in it
const room = async () => {
  const t = await launch(appUrl, outDir, { width: 1400, height: 900, chromeArgs });
  const h = helpers(t);
  const data = (name) => t.ev(`${STAGE}.dataset.${name}`);
  /** Everything the mouse is over somewhere in the view, and a place where it is: the middle one found */
  const around = () => t.ev(`(() => {
    const s = ${STAGE}, b = s.getBoundingClientRect(), found = {};
    const over = (type, x, y) => s.dispatchEvent(new PointerEvent(type, { clientX: x, clientY: y, pointerId: 99, pointerType: 'mouse', bubbles: true }));
    for (let y = 6; y < b.height; y += 14) for (let x = 6; x < b.width; x += 14) {
      over('pointermove', b.left + x, b.top + y);
      if (s.dataset.over) (found[s.dataset.over] ??= []).push([b.left + x, b.top + y]);
    }
    return Object.fromEntries(Object.entries(found).map(([name, at]) => [name, at[at.length >> 1]]));
  })()`);
  const floating = () => t.ev(`(() => { const f = document.querySelector('${APP} .computer-float'); return !!f && getComputedStyle(f).visibility === 'visible' && Number(getComputedStyle(f).opacity) > 0.5; })()`);
  /** The view has stopped moving, however long that takes: a glide goes a twentieth of a second at most with each picture, so
   *  on a computer that draws three a second it takes ten times as long: 14 s to the piano in the cloud, with nothing beside it. It is less sharp until then */
  const arrived = () => t.waitFor(`(() => { const s = ${STAGE}; return Math.abs(s.querySelector('canvas').width - s.clientWidth * Math.min(2, devicePixelRatio)) <= 2; })()`, 'the view to come to rest');
  try {
    await spy(t);
    await media(t, { moving: true });
    await t.openApp('Computer');
    await h.ready();
    await sleep(1500);

    // ---- The weather. Not maximized: past the sides of the computer a wide window still shows some, sitting
    t.check('the weather moves with nothing touched', await h.drawing(500));
    await h.button('Sit Down');
    await sleep(1500);
    await arrived();
    await h.still();
    t.check('…and draws nothing while you sit at the screen', !(await h.drawing(500)));
    await h.button('Step Back');
    await sleep(1500);
    t.check('…and is there again when you step back', await h.drawing(500));
    await media(t);
    t.check('…and holds still with reduced motion', await h.still());
    await media(t, { moving: true });
    await t.ev(`document.querySelector('.window-minimize').click()`);
    await sleep(600);
    t.check('…and minimized', !(await h.drawing(700)));
    await t.ev(`[...document.querySelectorAll('.dock-item')].find(d => d.textContent.trim() === 'Computer').click()`);
    await sleep(600);

    await t.ev(`document.querySelector('.window-maximize').click()`);
    await sleep(800);

    // ---- What is hidden: found by hovering, and each answers without a page error
    for (let i = 0; i < 3; i++) await h.button('Zoom out');
    await sleep(900);
    const seen = await around();
    const missing = ['lamp', 'window', 'cactus', 'calendar', 'piano', 'drawer'].filter(name => !seen[name]);
    t.check('hovering finds what is hidden in the opening view', missing.length === 0, missing.length ? `no ${missing.join(', ')}` : Object.keys(seen).join(' '));
    for (const name of ['lamp', 'cactus', 'calendar', 'window']) if (seen[name]) { await h.click(...seen[name]); await sleep(300); }
    await sleep(2500);
    await t.ev(`(() => { window.notes = 0; const start = OscillatorNode.prototype.start; OscillatorNode.prototype.start = function (...a) { window.notes++; return start.apply(this, a); }; })()`);
    if (seen.mug) await h.click(...seen.mug);
    t.check('…the mug rings', (await t.ev('window.notes')) === 2, String(await t.ev('window.notes')));
    t.check('…and a click on one leaves you where you were', !(await h.seated()) && (await data('playing')) === undefined);

    // ---- The wall clock, and the watches in the drawer that it can be
    const theme = () => t.ev(`document.documentElement.dataset.theme + getComputedStyle(document.documentElement).colorScheme`);
    const site = await theme(), hours = [await data('hour')];
    // Level with the desk, it shows over the computer
    await h.drag(0, -60);
    await arrived();
    const clock = (await around()).clock;
    for (let i = 0; clock && i < 4; i++) {
      await h.click(...clock);
      hours.push(await data('hour'));
    }
    t.check('the wall clock goes round the day, and only in the room', hours.join(' ') === 'day sunset night sunrise day' && (await theme()) === site, hours.join(' '));
    await h.button('Reset');
    await arrived();
    const { drawer } = await around();
    if (drawer) await h.click(...drawer);
    await sleep(900);
    await arrived();
    const boxes = await around(), watches = Object.keys(boxes).filter(name => name.startsWith('watch-')), up = () => t.ev(`localStorage.getItem('computer-watch-v1')`);
    t.check('the drawer opens on the watches', (await data('drawer')) !== undefined && watches.length >= 2, watches.join(' '));
    if (boxes['watch-classic']) await h.click(...boxes['watch-classic']);
    await t.waitFor(`!('drawer' in ${STAGE}.dataset)`, 'the drawer to shut', 8000).catch(() => {});
    await arrived();
    t.check('…and one that is picked goes up on the wall, where the view goes too', (await up()) === 'classic 0' && (await data('drawer')) === undefined && !!(await around()).clock, String(await up()));
    await h.button('Reset');
    await arrived();
    for (let i = 0; i < 3; i++) await h.button('Zoom out');
    await arrived();

    // ---- The piano
    await t.ev(`${STAGE}.dispatchEvent(new PointerEvent('pointerleave', { pointerId: 99, pointerType: 'mouse' }))`);
    if (seen.piano) await h.mouse('mouseMoved', ...seen.piano, false);
    await sleep(400);
    t.check('no Play button while the sheet music is out of the picture', !(await floating()));
    /** Turns the room by dragging the wall */
    const turn = async (far) => {
      const b = await h.box(), x = b.x + 200, y = b.y + 60;
      await h.mouse('mousePressed', x, y);
      for (let i = 1; i <= 10; i++) await h.mouse('mouseMoved', x + (far * i) / 10, y);
      await sleep(200);
      await h.mouse('mouseReleased', x + far, y);
      await sleep(900);
    };
    await turn(135);
    const over = (await around()).piano;
    if (over) await h.mouse('mouseMoved', ...over, false);
    await sleep(400);
    t.check('hovering over the piano shows its button', await floating());
    const [bx, by] = await t.ev(`(() => { const b = document.querySelector('${APP} .computer-float').getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; })()`);
    for (let i = 1; i <= 6; i++) await h.mouse('mouseMoved', over[0] + ((bx - over[0]) * i) / 6, over[1] + ((by - over[1]) * i) / 6, false);
    await sleep(400);
    t.check('…above it, and it stays as the mouse goes up to it', by < over[1] && (await floating()), JSON.stringify([over, bx, by]));
    await t.ev(`document.querySelector('${APP} .computer-float').click()`);
    await sleep(1500);
    t.check('…which walks you over to it', (await data('playing')) !== undefined && !(await floating()));
    await arrived();
    const wrong = await h.fits();
    t.check('…and it fits', wrong === '', wrong);
    await t.ev(`${STAGE}.focus()`);
    await h.key('down', 'KeyA', 'a');
    await h.key('down', 'KeyT', 't');
    await sleep(100);
    const chord = (await data('notes'))?.split(' ').map(Number) ?? [];
    await h.key('up', 'KeyA', 'a');
    await h.key('up', 'KeyT', 't');
    await sleep(100);
    t.check('two letters play two notes at once, and letting go ends them', chord.length === 2 && chord[1] - chord[0] === 6 && !(await data('notes')), chord.join(' '));
    await h.button('Octave up');
    await sleep(900);
    await h.key('down', 'KeyA', 'a');
    await sleep(100);
    const higher = Number(await data('notes'));
    await h.key('up', 'KeyA', 'a');
    t.check('an octave up is twelve notes higher', higher === chord[0] + 12, `${chord[0]} then ${higher}`);
    const key = (await around()).note;
    if (key) await h.mouse('mousePressed', ...key);
    const clicked = await data('notes');
    if (key) await h.mouse('mouseReleased', ...key);
    t.check('a click on a key plays it', /^\d+$/.test(clicked ?? ''), clicked);
    await t.shot('computer-piano.png');
    await h.button('Step Back');
    await sleep(1500);
    t.check('and you can step back from it', (await data('playing')) === undefined);

    // ---- A device that can't keep up draws less sharply while it turns, never at rest
    await h.button('Reset');
    await sleep(900);
    await arrived();
    const wide = () => t.ev(`document.querySelector('.computer-canvas').width`);
    const full = await wide();
    // Slowed until its pictures really come late: at 20 times an M2 still kept up, once games stopped redrawing the room.
    // Every frame is looked at, as it is sharp again a moment after the hand stops
    await t.s('Emulation.setCPUThrottlingRate', { rate: 60 });
    await t.ev(`(() => { window.least = Infinity; const look = () => { window.least = Math.min(window.least, document.querySelector('.computer-canvas').width); if (window.least) requestAnimationFrame(look); }; look(); })()`);
    let least = full;
    const mid = await h.box();
    await h.mouse('mousePressed', mid.cx, mid.cy);
    for (let i = 0; i < 150 && least === full; i++) {
      await h.mouse('mouseMoved', mid.cx + (i % 2 ? 60 : -60), mid.cy);
      least = await t.ev('window.least');
    }
    await t.ev('window.least = 0');
    await h.mouse('mouseReleased', mid.cx, mid.cy);
    await t.s('Emulation.setCPUThrottlingRate', { rate: 1 });
    await h.button('Reset');
    await sleep(1500);
    await arrived();
    t.check('a slow device draws less sharply while it moves', least < full, `${least} of ${full}`);
    t.check('…and sharply again once only the weather moves', (await wide()) === full);

    // ---- The books that open an app, on the bookcase behind the visitor
    await h.button('Reset');
    await sleep(900);
    await turn(215);
    const shelf = Object.entries(await around()).filter(([name]) => name.startsWith('book-')), opens = shelf.map(([name]) => name.split('-')[1]).sort().join(' ');
    t.check('the bookcase has a book for each of four apps', opens === 'fieldguide music nasa planes', opens);
    const sky = shelf.find(([name]) => name.includes('nasa'));
    if (sky) await h.click(...sky[1]);
    await sleep(900);
    const front = await t.ev(`[...document.querySelectorAll('.window')].sort((a, b) => b.style.zIndex - a.style.zIndex)[0].textContent.slice(0, 9)`);
    t.check('…and a click on The Night Sky opens NASA News in front', front === 'Nasa News', front);
  } catch (e) { t.check('room script', false, e.message); }
  finally { t.finish(); await t.close(); }
};

// What The Session would say, made up
const TUNES = {
  popular: { pages: 2, tunes: [{ id: 101, name: 'The Test Card', type: 'jig' }, { id: 102, name: 'The Living Composer', type: 'reel' }] },
  search: { pages: 1, tunes: [{ id: 103, name: 'The Blank Page', type: 'reel' }, { id: 101, name: 'The Test Card', type: 'jig' }] },
  101: { name: 'The Test Card', type: 'jig', settings: [{ key: 'Gmajor', abc: '|:GAB c2d|1e3 d3:|2g3 G3||' }] },
  102: { name: 'The Living Composer', type: 'reel', composer: 'Someone Living', settings: [{ key: 'Gmajor', abc: 'G4' }] },
  103: { name: 'The Blank Page', type: 'reel', settings: [{ key: 'Gmajor', abc: '???' }] }
};
const fakeSession = (t) => t.ev(`(() => {
  const real = window.fetch, tunes = ${JSON.stringify(TUNES)};
  window.asked = [];
  window.brought = 0;
  window.fetch = async (what, how) => {
    const at = new URL(what.url ?? what, location.href);
    if (at.pathname.endsWith('.m4a')) window.brought++;
    if (at.host !== 'thesession.org') return real(what, how);
    window.asked.push(at.pathname + at.search);
    return new Response(JSON.stringify(tunes[at.pathname.split('/').pop()]));
  };
})()`);

// The piano's sheet music, and the piano sideways on a phone
const music = async () => {
  const t = await launch(appUrl, outDir, { width: 1000, height: 844, chromeArgs });
  const h = helpers(t);
  const has = (selector) => t.ev(`!!document.querySelector('${APP} ${selector}')`);
  const label = () => t.ev(`document.querySelector('${APP} .computer-music canvas')?.getAttribute('aria-label')`);
  /** Puts something up from the song screen, by its name there */
  const choose = async (name) => {
    await h.button('Find a Song');
    await sleep(60);
    await t.ev(`[...document.querySelectorAll('${APP} .computer-tunes-list button')].find(b => (b.querySelector('span') ?? b).textContent.startsWith(${JSON.stringify(name)})).click()`);
    await sleep(60);
  };
  /** Of the piano's recordings, how many have been asked for */
  const recordings = () => t.ev('window.brought');
  let early = 0;
  const open = async () => {
    await spy(t);
    await fakeSession(t);
    await t.openApp('Computer');
    await h.ready();
    await t.ev(`document.querySelector('.window-maximize').click()`);
    early = await recordings();
    await h.button('Piano');
    await sleep(300);
    t.check('the music is put away until it is asked for, and there is nothing to mute', !(await has('.computer-music')) && !(await has('[aria-label="Sound off"]')) && (await has('[aria-label="Sheet music"]')));
    await h.button('Sheet music');
    await t.waitFor(`document.querySelector('${APP} .computer-music canvas, ${APP} .computer-music img')`, 'the sheet music', 5000);
    await h.still();
  };
  /** The music as it looks once whatever was pressed has been drawn: a set wait is too short on a slow computer */
  const ink = async () => { await h.still(); return t.ev(`document.querySelector('${APP} .computer-music canvas').toDataURL()`); };
  try {
    await open();
    t.check('at the piano there is sheet music', /Satie/.test(await label()), await label());
    await choose('Twinkle');
    await sleep(150);
    const start = await ink(), first = await label();
    await h.tapKey('KeyD', 'd');
    await sleep(100);
    t.check('a wrong note moves nothing on', (await ink()) === start);
    await h.tapKey('KeyA', 'a');
    await sleep(100);
    t.check('…and the right one does', (await ink()) !== start);
    // The rest of it: its tune is all in reach of the letters
    const rest = 'A G G H H G F F D D S S A G G F F D D S G G F F D D S A A G G H H G F F D D S S A'.split(' ');
    const pages = new Set();
    for (const key of rest) {
      await h.tapKey(`Key${key}`, key.toLowerCase());
      await sleep(30);
      pages.add(await label());
    }
    t.check('it turns the pages as it is played, and starts again at the end', pages.size > 1 && (await ink()) === start && (await label()) === first, [...pages].join(' / '));
    await h.button('Next page');
    await sleep(100);
    t.check('a page can be turned by hand', (await label()) !== first, await label());

    // ---- The keyboard's letters on the piano's keys
    await h.still();
    const labelled = await h.picture();
    await h.button('Key letters');
    await h.still();
    const plain = await h.picture(), kept = await t.ev(`localStorage.getItem('computer-key-letters-v1')`);
    await h.button('Key letters');
    await h.still();
    t.check('the letters on the keys can be hidden, which is remembered, and shown', plain !== labelled && kept === 'off' && (await h.same(labelled, await h.picture(), 'key-letters')), kept);

    // ---- Each note's letter under it
    const lettered = await ink();
    await h.button('Note letters');
    await sleep(100);
    const bare = await ink();
    await h.button('Note letters');
    await sleep(100);
    t.check('the notes have their letters under them, until they are switched off', bare !== lettered && (await ink()) === lettered);

    // ---- A picture of the visitor's own
    await t.ev(`(async () => {
      const c = Object.assign(document.createElement('canvas'), { width: 600, height: 800 });
      c.getContext('2d').fillRect(100, 100, 300, 20);
      const file = new File([await new Promise(r => c.toBlob(r))], 'My song.png', { type: 'image/png' }), put = new DataTransfer();
      put.items.add(file);
      const input = document.querySelector('${APP} .computer-music input');
      input.files = put.files;
      input.dispatchEvent(new Event('change', { bubbles: true }));
    })()`);
    const mine = `document.querySelector('${APP} .computer-music img[alt="My song"]')?.naturalWidth === 600`;
    await t.waitFor(mine, 'the picture', 25000).catch(() => {});
    t.check('a picture of your own goes up, by its name', await t.ev(mine));
    await sleep(500);
    await t.ev('location.reload()');
    await sleep(600);
    await t.waitFor(`document.querySelector('.dock-item')`, 'the desktop', 20000);
    await open();
    await t.waitFor(mine, 'the picture again', 25000).catch(() => {});
    t.check('…and is there after the page loads again', await t.ev(mine));
    await choose('Remove My Picture');
    await h.button('Cancel');
    await sleep(200);
    t.check('…until it is removed', !(await has('.computer-music img')) && /Satie/.test(await label()));
    await h.button('Sheet music');
    t.check('the music can be put away', !(await has('.computer-music')));
    await h.button('Sheet music');

    // ---- The recorded piano
    await t.waitFor('window.brought >= 30', 'the recordings', 5000).catch(() => {});
    t.check('the recordings come down at the piano, and not before', early === 0 && (await recordings()) === 30, `${early}, then ${await recordings()}`);
    const grand = () => t.ev(`[...document.querySelectorAll('${APP} button')].find(b => b.textContent === 'Grand').ariaPressed`);
    const at = await grand();
    await h.button('Grand');
    await sleep(60);
    t.check('…and can be switched for the made-up sound', at === 'true' && (await grand()) === 'false');
    await t.ev(`localStorage.getItem('computer-piano-v1')`).then(kept => t.check('…which is remembered', kept === 'made', kept));
    await h.button('Grand');

    // ---- Finding a folk tune
    const list = () => t.ev(`[...document.querySelectorAll('${APP} .computer-tunes-folk button > span')].map(b => b.textContent).join()`);
    const note = () => t.ev(`document.querySelector('${APP} .computer-tunes-note')?.textContent ?? ''`);
    const pick = (name) => t.ev(`[...document.querySelectorAll('${APP} .computer-tunes-list button')].find(b => b.textContent.startsWith(${JSON.stringify(name)})).click()`);
    await h.button('Find a Song');
    const known = () => t.ev(`[...document.querySelectorAll('${APP} .computer-tunes-known span')].map(b => b.textContent)`);
    const all = await known();
    t.check('looking for a song starts with ones people know, asking no one', all[0] === 'Happy Birthday' && all.length > 15 && (await t.ev('window.asked.length')) === 0, `${all.length} songs`);
    await h.button('Browse folk tunes too');
    await t.waitFor(`document.querySelector('${APP} .computer-tunes-folk button')`, 'the tunes', 5000);
    t.check('…and has the folk tunes for the asking', (await list()) === 'The Test Card,The Living Composer', await list());
    await t.ev(`document.querySelector('${APP} .computer-tunes input').focus()`);
    const struck = await t.ev(`${STAGE}.dataset.notes`);
    for (const key of ['A', 'S', 'D']) await h.tapKey(`Key${key}`, key.toLowerCase());
    t.check('typing a name plays no notes', (await t.ev(`${STAGE}.dataset.notes`)) === struck);
    await t.ev(`(() => { const i = document.querySelector('${APP} .computer-tunes input'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, 'a & b'); i.dispatchEvent(new Event('input', { bubbles: true })); })()`);
    await sleep(60);
    await h.button('Search');
    await t.waitFor(`document.querySelector('${APP} .computer-tunes-folk').textContent.startsWith('The Blank')`, 'what was found', 5000);
    t.check('…and finds none of the known ones by those', (await known()).length === 0);
    t.check('a search asks once, for the words', (await t.ev('window.asked.filter(a => a.includes("search")).join()')).endsWith('q=a+%26+b'), await t.ev('window.asked.join()'));
    await pick('The Blank Page');
    await sleep(150);
    t.check('a tune that can’t be read says so', /can’t read/.test(await note()), await note());
    await h.button('Search');
    await sleep(150);
    await pick('The Test Card');
    await sleep(300);
    t.check('one that can goes up on the piano', !(await has('.computer-tunes')) && /The Test Card, by Traditional jig/.test(await label()), await label());
    const before = await ink();
    await h.tapKey('KeyG', 'g');
    await sleep(100);
    t.check('…and is followed as it is played, with the letters at once', (await ink()) !== before);
    await h.button('Find a Song');
    await h.button('Browse folk tunes too');
    await t.waitFor(`document.querySelector('${APP} .computer-tunes-folk button')`, 'the tunes', 5000);
    await pick('The Living Composer');
    await sleep(150);
    t.check('one by a living composer is not shown', /Someone Living wrote/.test(await note()) && (await has('.computer-tunes')), await note());
    await pick('Für Elise');
    await sleep(200);
    t.check('a known song goes up at a press', !(await has('.computer-tunes')) && /Für Elise/.test(await label()), await label());
    await choose('The Test Card');
    await t.ev('location.reload()');
    await sleep(600);
    await t.waitFor(`document.querySelector('.dock-item')`, 'the desktop', 20000);
    await open();
    t.check('a tune found is still there after the page loads again', /The Test Card/.test(await label()), await label());

    // ---- A phone, upright and then sideways
    await t.s('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: WHOLE, mobile: true });
    await t.s('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    await t.settle();
    await checkFits(t, h, 'phone, at the piano');
    /** The notes down the screen's left side or along its foot, by pressing there */
    const keys = (sideways) => t.ev(`(() => {
      const s = ${STAGE}, b = s.getBoundingClientRect(), found = [];
      s.setPointerCapture = () => {};
      for (let i = 0.01; i < 1; i += 0.01) {
        const at = { clientX: b.left + b.width * (${sideways} ? 0.1 : i), clientY: b.top + b.height * (${sideways} ? i : 0.8), pointerId: 5, pointerType: 'touch', bubbles: true };
        s.dispatchEvent(new PointerEvent('pointerdown', at));
        if (s.dataset.notes) found.push(Number(s.dataset.notes));
        s.dispatchEvent(new PointerEvent('pointerup', at));
      }
      return [...new Set(found)];
    })()`);
    const upright = await keys(false);
    await h.button('Zoom out');
    await sleep(700);
    const more = await keys(false);
    for (let i = 0; i < 3; i++) await h.button('Zoom in');
    await sleep(700);
    const fewer = await keys(false);
    t.check('phone: the piano zooms out to more keys and in to fewer, but never under an octave', more.length > upright.length && fewer.length < upright.length && fewer.length >= 6 && (await t.ev(`document.querySelector('${APP} [aria-label="Zoom in"]').disabled`)), `${more.length}, ${upright.length}, ${fewer.length} white keys`);
    await h.button('Zoom out');
    await sleep(700);
    const again = await keys(false);
    await h.button(' Play sideways');
    await sleep(900);
    const sideways = await keys(true);
    t.check('phone: sideways, the low keys are at the top, and there are more of them', sideways.length > upright.length * 1.5 && sideways.every((n, i) => !i || n > sideways[i - 1]), `${upright.length} white keys, then ${sideways.length}`);
    const beside = await t.ev(`(() => { const m = document.querySelector('${APP} .computer-music').getBoundingClientRect(), s = ${STAGE}.getBoundingClientRect(); return Math.abs(m.right - s.right) < 1.5 && Math.abs(m.height - s.height) < 1.5 && m.width < s.width / 2; })()`);
    t.check('…with the music along the side', beside);
    await checkFits(t, h, 'phone, sideways');
    await t.shot('computer-piano-phone.png');
    await h.button('Find a Song');
    await sleep(700);
    t.check('looking for a tune turns it upright, for the phone’s keyboard', !(await t.ev(`${STAGE}.hasAttribute('data-sideways')`)));
    await checkFits(t, h, 'phone, looking for a tune');
    await h.button('Cancel');
    await sleep(700);
    t.check('…and back again after', await t.ev(`${STAGE}.hasAttribute('data-sideways')`));
    await h.button('Sideways');
    await sleep(700);
    t.check('…and upright again', !(await t.ev(`${STAGE}.hasAttribute('data-sideways')`)) && (await keys(false)).length === again.length);

    // An iPhone with Safari's own bars up: the piano's toolbar is taller sideways, which once turned it back, and so on, 30 times a second
    for (const [width, height] of [[375, 610], [393, 640], [393, 660], [402, 670], [430, 690]]) {
      await t.s('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: WHOLE, mobile: true });
      await sleep(400);
      const rows = await t.ev(`new Set([...document.querySelectorAll('${APP} .computer-toolbar .computer-tool')].filter(b => b.offsetWidth).map(b => Math.round(b.getBoundingClientRect().top))).size`);
      t.check(`phone ${width}x${height}: the piano's buttons are on one row`, rows === 1, `${rows}`);
      await h.button(' Play sideways');
      const flips = await t.ev(`new Promise(done => { let n = 0; const m = new MutationObserver(l => { n += l.length; }); m.observe(${STAGE}, { attributeFilter: ['data-sideways'] }); setTimeout(() => { m.disconnect(); done(n); }, 600); })`);
      t.check(`phone ${width}x${height}: sideways, it stays there`, flips === 0 && (await t.ev(`${STAGE}.hasAttribute('data-sideways')`)), `${flips} changes`);
      await h.button('Sideways');
      await sleep(300);
    }
    await h.button(' Play sideways');
    await t.s('Emulation.setDeviceMetricsOverride', { width: 844, height: 340, deviceScaleFactor: WHOLE, mobile: true });
    await sleep(500);
    t.check('phone: turning the phone itself puts the piano upright', !(await t.ev(`${STAGE}.hasAttribute('data-sideways')`)));
  } catch (e) { t.check('music script', false, e.message); }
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
    // Each closed again, by its box or by Back, as a window can cover the second column
    for (const [n, column, ...shut] of [[0, 1, 26, 31], [1, 1, 30, 39], [2, 1, 14, 27], [0, 0, 30, 28], [1, 0, 46, 41], [2, 0], [3, 0]]) {
      await h.icon(n, column);
      opened.push(await h.showing());
      if (shut.length) await h.clickDot(...shut);
    }
    t.check('each icon opens its program', opened.join() === 'Note Pad,Paint,Dictionary,Games,Snake,Tetris,Pac-Man', opened.join());
    await h.game('solitaire');
    const dealt = await h.picture();
    await h.clickDot(27, 56);
    const turned = await h.picture();
    await h.clickDot(99, 46);
    t.check('Solitaire turns a card with a click on the pack, and Undo puts it back', !(await h.same(dealt, turned)) && (await h.same(dealt, await h.picture(), 'solitaire')));
    await h.game('chess');
    await h.icon(2);
    t.check('a game opened from Games is first of the three on the desktop, and the one before it second', (await h.showing()) === 'Solitaire', await h.showing());
    await h.icon(2);
    await h.tapKey('Enter', 'Enter');
    /** The middle of a square of the chess board: its window is at 1, 19 */
    const square = (name) => h.clickDot(1 + 3 + 2 + 'abcdefgh'.indexOf(name[0]) * 24 + 12, 19 + 13 + 2 + 2 + (8 - Number(name[1])) * 24 + 12);
    await square('e2');
    await square('e4');
    const played = () => t.ev(`JSON.parse(localStorage.getItem('computer-disk-v1') ?? '{}').boards?.chess?.moves?.length ?? 0`);
    await t.waitFor(`JSON.parse(localStorage.getItem('computer-disk-v1') ?? '{}').boards?.chess?.moves?.length === 2`, 'the computer to move', 9000).catch(() => {});
    t.check('Chess: a click on a piece and a square moves it, and the computer moves back', (await played()) === 2, `${await played()} moves`);
    t.check('…and nothing is drawn while it waits for you', await h.still());
    await t.shot('computer-desktop.png', '.window');

    // ---- Words
    const wordsKept = () => t.ev(`JSON.parse(localStorage.getItem('computer-disk-v1') ?? '{}').words ?? {}`);
    const write = async (text) => { for (const letter of text) await h.tapKey(`Key${letter.toUpperCase()}`, letter); };
    await h.game('words');
    await sleep(700);
    await h.tapKey('Enter', 'Enter');
    await sleep(700);
    const its = await t.ev(`Promise.all([import('/src/components/Apps/Computer/desktop/words/answers.ts'), import('/src/components/Apps/Computer/desktop/words/rules.ts')]).then(([{ ANSWERS }, r]) => r.wordOfDay(ANSWERS, r.dayOf(new Date())).word)`);
    // M is a letter here, not the way to turn the sound off
    const first = { 4: 'moms', 5: 'mamma', 6: 'mammal', 7: 'mammals' }[its.length];
    await write(first);
    await h.tapKey('Enter', 'Enter');
    await sleep(4000);
    await t.shot('computer-words.png', '.window');
    // No letters are taken until the tiles have turned over, which is slow when other checks run beside this one
    for (let i = 0; i < 4 && (await wordsKept()).today?.guesses?.length !== 2; i++) {
      for (let n = 0; i && n < its.length; n++) await h.tapKey('Backspace', 'Backspace');
      await write(its);
      await h.tapKey('Enter', 'Enter');
      await t.waitFor(`JSON.parse(localStorage.getItem('computer-disk-v1') ?? '{}').words?.today?.guesses?.length === 2`, 'the second guess', 5000).catch(() => {});
    }
    await t.waitFor(`JSON.parse(localStorage.getItem('computer-disk-v1') ?? '{}').words?.played?.length`, 'the word to be over', 15000).catch(() => {});
    await sleep(1500);
    const after = await wordsKept();
    t.check("Word Processor: typed on the keyboard, the day's word is got in two and counts as a day", after.today?.guesses?.join() === `${first},${its}` && after.streak === 1 && after.played?.[0]?.tries === 2, JSON.stringify(after));
    t.check('…and M did not turn the sound off', (await t.ev(`JSON.parse(localStorage.getItem('computer-disk-v1')).muted`)) === false);
    await t.shot('computer-words-end.png', '.window');
    // By its My words button, once the meaning is up: with other parts running beside this one, that can take a while
    for (let i = 0; i < 8 && (await h.showing()) !== 'Dictionary'; i++) {
      await h.clickDot(10 + 3 + 120, 20 + 16 + 183);
      await sleep(700);
    }
    await t.shot('computer-my-words.png', '.window');
    // Only so many are remembered, and the dev server's own fill it
    await t.ev('performance.clearResourceTimings()');
    // From My words to all of them, then to Q on the strip of letters
    await h.clickDot(6 + 3 + 150, 20 + 16 + 12);
    await sleep(300);
    await h.clickDot(6 + 3 + 4 + 16.5 * (232 / 26), 20 + 16 + 29);
    await t.waitFor(`performance.getEntriesByName(location.origin + '/dictionary/q.json').length > 0`, 'the words with Q', 4000).catch(() => {});
    t.check('Dictionary turns to any letter of all its words', (await t.ev(`performance.getEntriesByName(location.origin + '/dictionary/q.json').length`)) === 1);
    await sleep(400);
    await t.shot('computer-all-words.png', '.window');
    await write('fern');
    await t.waitFor(`performance.getEntriesByName(location.origin + '/dictionary/f.json').length > 0`, 'the page of the dictionary', 4000).catch(() => {});
    await sleep(400);
    const pages = await t.ev(`performance.getEntriesByType('resource').map(e => e.name).filter(n => /dictionary/.test(n)).join(' ')`);
    t.check('Dictionary looks a word up as it is typed, from the site itself', (await h.showing()) === 'Dictionary' && /\/dictionary\/f\.json$/.test(pages), `${await h.showing()}: ${pages}`);
    await t.shot('computer-dictionary.png', '.window');
    await h.clickDot(14, 27);

    // ---- Writing
    await h.program('Note Pad');
    const blank = await h.picture();
    await h.tapKey('KeyH', 'h');
    await h.tapKey('KeyI', 'i');
    const written = await h.picture();
    await h.tapKey('Backspace', 'Backspace');
    await h.tapKey('Backspace', 'Backspace');
    t.check('typing writes in Note Pad, and delete takes it back', written !== blank && (await h.same(blank, await h.picture())));
    await h.button('Step Back');
    const empty = await h.picture();
    // A letter: the ones lower down are Space, Escape and the like, which write nothing
    let typed = '';
    for (let skip = 45; skip > 20 && !/^Key/.test(typed); skip -= 3) {
      const at = await h.find('key', skip);
      await h.mouse('mousePressed', at.x, at.y);
      typed = await h.down();
      await h.mouse('mouseReleased', at.x, at.y);
      // Whatever another key wrote
      if (!/^Key/.test(typed)) await h.tapKey('Backspace', 'Backspace');
    }
    const pressed = await h.picture();
    await h.tapKey('Backspace', 'Backspace');
    t.check('a clicked 3D key types too', pressed !== empty && (await h.same(empty, await h.picture())), typed);
    await h.tapKey('KeyH', 'h');

    // ---- A game moves by itself, and waits while another app has the keys
    await h.sit();
    await h.game('snake');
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
    await h.clickDot(40, 14 + 2 + 13 + 5 + 4 * 13 + 5 + 6);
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
    await h.program('Note Pad');
    const note = await h.picture();
    await t.closeApps();
    await t.openApp('Computer');
    await h.ready();
    await h.sit();
    await h.program('Note Pad');
    t.check('a note is still there after the app is closed', await h.same(note, await h.picture(), 'note'));
    await h.tapKey('Backspace', 'Backspace');
    t.check('…and it was really a note', !(await h.same(note, await h.picture())));
    await h.game('bricks');
    await h.tapKey('Space', ' ');
    t.check('Bricks plays', await h.drawing(300));
    await t.ev(`document.querySelector('.window-minimize').click()`);
    await sleep(450);
    t.check('minimized, nothing is drawn, even mid-game', !(await h.drawing(700)));
    await t.ev(`[...document.querySelectorAll('.dock-item')].find(d => d.textContent.trim() === 'Computer').click()`);
    await sleep(450);
    t.check('back from the Dock, the game is paused', !(await h.drawing()));
    await h.tapKey('Space', ' ');
    // It counts 3, 2, 1 first, and draws only as the number changes
    t.check('…and space goes on with it', await h.drawing(1300));
    await h.key('down', 'KeyQ', 'q');
    t.check('…and it can be typed on at once', (await h.down()) === 'KeyQ', await h.down());
    await h.key('up', 'KeyQ', 'q');

    // ---- Reduced motion
    await t.closeApps();
    await media(t);
    await t.openApp('Computer');
    await h.ready();
    await h.still();
    const before = await h.draws();
    await h.button('Sit Down');
    await h.still();
    const once = (await h.draws()) - before;
    await h.program('Note Pad');
    await h.still();
    t.check('with reduced motion it sits down in one step', once > 0 && once < 1500, `${once} draws`);
    await media(t, { moving: true });
  } catch (e) { t.check('inside script', false, e.message); }
  finally { t.finish(); await t.close(); }
};

// ---------- Opened again and again, and without 3D ----------
const again = async () => {
  const t = await launch(appUrl, outDir, { width: 1400, height: 900, chromeArgs });
  const h = helpers(t);
  try {
    await spy(t);
    // ---- Ten times over
    for (let i = 0; i < 10; i++) {
      await t.openApp('Computer');
      // The first few once it is all there; the rest as soon as it draws, under its loading screen, which stays five seconds
      if (i < 3) await h.ready();
      else await t.waitFor(`document.querySelector('${APP} .computer-canvas')`, 'its canvas', 50000);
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
  } catch (e) { t.check('again script', false, e.message); }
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
    t.check('a tap on it clicks', (await h.showing()) === 'Snake', await h.showing());
    hand = await h.slideTo(await h.find('mouse'), ...icons);
    await h.mouse('mouseReleased', hand.x, hand.y);
    await h.still();
    const front = await h.find('button');
    await h.click(front.x, front.y);
    t.check('its button clicks too', (await h.showing()) === 'Games', await h.showing());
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
    // Music goes on by itself: more notes with nothing pressed
    const goesOn = async () => { const before = await notes(); await sleep(900); return (await notes()) - before; }, hasMusic = () => t.ev(`!!document.querySelector('${APP} [data-music]')`);
    await h.game('tunnel');
    const atFirst = await goesOn();
    t.check('Tunnel Hopper has music on its first screen', atFirst > 3 && (await hasMusic()), `${atFirst} notes`);
    await h.tapKey('Space', ' ');
    const going = await goesOn();
    await h.tapKey('KeyP', 'p');
    const paused = await goesOn();
    t.check('…and as it goes, but not while it is paused', going > 1 && paused === 0 && !(await hasMusic()), `${going}, then ${paused}`);
    await h.program('Note Pad');
    await h.tapKey('KeyM', 'm');
    await h.game('tetris');
    t.check('no music with another game in front', !(await hasMusic()));
    t.check('before a game starts there is no Pause', !(await has('Pause')) && (await has('Sound off')));
    await h.tapKey('ArrowLeft', 'ArrowLeft');
    await sleep(100);
    const begun = await notes();
    await h.tapKey('Space', ' ');
    await sleep(400);
    const first = await notes();
    // Its windows opening and the game's own tune were heard before it
    t.check('a landing piece is heard', first > begun, `${begun}, then ${first}`);
    await h.tapKey('KeyP', 'p');
    t.check('P pauses it', (await has('Go on')) && (await h.still()));
    await t.shot('computer-paused.png', '.window');
    await h.button('Go on');
    t.check('…and the toolbar goes on with it', (await has('Pause')) && (await h.drawing(1200)));
    // The title's own two buttons: Tetris is 182 wide in all, 40 across and 22 down
    const right = 40 + await t.ev(`Promise.all(['tetris', 'program'].map(f => import('/src/components/Apps/Computer/desktop/' + f + '.ts'))).then(([m, { createDisk }]) => m.createTetris({ disk: createDisk(), held: new Set(), play() {} }).width)`) + 6;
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
    await h.game('solitaire');
    await h.clickDot(27, 56);
    await h.clickDot(27, 56);
    const score = await t.ev(`new Promise(done => setTimeout(() => done(JSON.parse(localStorage.getItem('computer-disk-v1')).best.tetris), 1300))`);
    await t.ev('location.reload()');
    await sleep(500);
    await t.waitFor(`document.querySelector('.dock-item')`, 'the desktop', 20000);
    await spy(t);
    await seeScreen(t);
    await t.openApp('Computer');
    await h.ready();
    await h.sit();
    await h.game('tetris');
    const kept = await t.ev(`JSON.parse(localStorage.getItem('computer-disk-v1'))`);
    t.check('…and the game of Solitaire left part way', kept.solitaire?.table.waste.length === 2, JSON.stringify(kept.solitaire?.table.waste));
    t.check('after the page loads again: the score, the note, and the sound still off', score > 0 && kept.best.tetris === score && kept.note === 'm' && (await has('Sound on')), JSON.stringify({ ...kept, score }));
    const picking = () => t.ev(`document.querySelector('${APP} button[aria-label="Levels"]')?.getAttribute('aria-pressed') === 'true'`);
    await h.tapKey('ArrowLeft', 'ArrowLeft');
    await h.button('Levels');
    t.check('the toolbar opens the level select, and the game waits', (await picking()) && !(await has('Pause')) && (await h.still()));
    await t.shot('computer-levels.png', '.window');
    await h.tapKey('ArrowRight', 'ArrowRight');
    await h.tapKey('Space', ' ');
    t.check('a level not reached yet is locked, and does not start', await picking());
    await h.button('Levels');
    t.check('…closed, the game is still there, paused', !(await picking()) && (await has('Go on')));
    // Its title's own button: the third from the right
    await h.clickDot(right - 36, 30);
    await h.tapKey('Space', ' ');
    t.check('its title\'s button opens it too, and a level reached starts a new game', !(await picking()) && !(await has('Go on')) && !(await has('Pause')));
    await h.tapKey('ArrowLeft', 'ArrowLeft');
    t.check('…which plays', await has('Pause'));
    await h.program('Note Pad');
    await h.tapKey('KeyN', 'n');
    await sleep(1300);
    t.check('…and the note goes on from where it was', (await t.ev(`JSON.parse(localStorage.getItem('computer-disk-v1')).note`)) === 'mn');

    // Bricks by the mouse: under the game's window, and outside the computer altogether
    await h.game('bricks');
    await h.tapKey('Space', ' ');
    /** The left end of the bat, across the small desktop */
    const bat = () => t.ev(`(async () => {
      const { createDisk } = await import('/src/components/Apps/Computer/desktop/program.ts'), { createBricks } = await import('/src/components/Apps/Computer/desktop/bricks.ts');
      const { SCREEN_COLOURS } = await import('/src/components/Apps/Computer/palette.ts');
      let ink;
      const game = createBricks({ disk: createDisk(), held: new Set(), play() {}, pick() {} }), nothing = () => {}, seen = [];
      const pen = { frame: nothing, sprite: nothing, picture: nothing, text: nothing, middle: nothing, button: nothing, rect: (x, y, w, h, c) => seen.push([y, w, h, c]), box: (x, y, w, h, c) => seen.push([y, w, h, c]), within: (x, y, w, h, draw) => draw(pen) };
      game.draw(pen);
      ink = seen.filter(([y, w, h]) => w > 15 && w < 60 && h < 9).sort((a, b) => b[0] - a[0])[0][3];
      const colour = SCREEN_COLOURS[ink].match(/\\w\\w/g).map(c => parseInt(c, 16)), { data } = window.__screen.getImageData(0, 0, 320, 240);
      for (let y = 215; y > 150; y--) for (let x = 0, run = 0; x < 320; x++) {
        run = colour.every((c, i) => data[(y * 320 + x) * 4 + i] === c) ? run + 1 : 0;
        if (run === 12) return x - 11;
      }
      return -1;
    })()`);
    const over = async (x, y) => {
      await h.mouse('mouseMoved', x, y, false);
      await sleep(150);
      return bat();
    };
    const [x1, low] = await h.dot(90, 236), [x2] = await h.dot(170, 236), under = [await over(x1, low), await over(x2, low)];
    t.check('Bricks: the bat goes on following the mouse below the game\'s window', under[0] >= 0 && Math.abs(under[1] - under[0] - 80) < 8, under.join());
    const edge = await t.ev(`document.querySelector('${APP}').closest('.window').getBoundingClientRect().bottom`), outside = [await over(x1, edge + 12), await over(x2, edge + 12)];
    t.check('…and outside the whole app', edge < 880 && outside[0] >= 0 && Math.abs(outside[1] - outside[0] - 80) < 8, `${edge}: ${outside}`);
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
    // The room waits until the trick has been heard. A sound the browser is more than 0.6 s in allowing is dropped (`catchUp`,
    // speaker.ts), as late is worse than none: on a busy computer that can happen to the first, and with the room built there is no second go
    const letIn = await t.hold('Computer/scene.ts');
    await media(t, { moving: true });
    // Looked at in the same breath as the press, before it can have loaded
    const opening = await t.ev(`new Promise(done => {
      window.pressed = performance.now();
      [...document.querySelectorAll('.computer-message button')].find(b => b.textContent === 'Try Again').click();
      requestAnimationFrame(() => requestAnimationFrame(() => {
        const at = s => document.querySelector('.computer-opening ' + s), moves = document.getAnimations().filter(a => a.effect.target.closest?.('.computer-opening-picture, .computer-opening-stage'));
        const art = at('.computer-opening-art').getBoundingClientRect(), view = document.querySelector('.computer-view').getBoundingClientRect();
        done({
          who: !!at('.computer-opening-who rect'), fits: art.top >= view.top && art.bottom <= view.bottom, moves: moves.length,
          held: moves.filter(a => a.effect.getTiming().delay || a.effect.getKeyframes().some(k => /steps/.test(k.easing) || Object.keys(k).some(p => !/^(offset|computedOffset|easing|composite|transform|opacity)$/.test(p)))).map(a => a.animationName)
        });
      }));
    })`);
    t.check('while it loads, somebody is on the progress bar and it all fits', opening.who && opening.fits, JSON.stringify(opening));
    t.check('…and what moves there can go on while the page is busy: no delay, no steps, only transform and opacity', opening.moves > 10 && !opening.held.length, JSON.stringify(opening));
    await t.ev(`(() => { window.notes = 0; for (const k of ['OscillatorNode', 'AudioBufferSourceNode']) { const start = window[k].prototype.start; window[k].prototype.start = function (...a) { if (a[0] > 0) window.notes++; return start.apply(this, a); }; } })()`);
    // Counted by the page, as a trick's parts begin, and poked again at once: on a busy computer a trick can be over before it is asked about
    await t.ev(`(() => {
      const animate = Element.prototype.animate, seen = window.tricks = { parts: 0, once: 0 };
      Element.prototype.animate = function (...a) {
        if (this.closest('.computer-opening-who') && !seen.parts++) queueMicrotask(() => { seen.once = seen.parts; document.querySelector('.computer-opening').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); });
        return animate.apply(this, a);
      };
    })()`);
    const middle = await t.ev(`(() => { const r = document.querySelector('.computer-opening').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
    const before = await t.ev('window.tricks.parts');
    // A real press: only one of those may make a sound
    for (const type of ['mousePressed', 'mouseReleased']) await t.s('Input.dispatchMouseEvent', { type, ...middle, button: 'left', clickCount: 1 });
    await t.waitFor('window.tricks.once', 'the trick', 15000).catch(() => {});
    await sleep(80);
    const poked = { before, ...(await t.ev('window.tricks')) };
    t.check('poked, they do a trick, one at a time', !poked.before && poked.once > 6 && poked.parts === poked.once, JSON.stringify(poked));
    let pokes = 1;
    const heard = () => t.waitFor('window.notes > 1', 'the trick’s sound', 1500).then(() => true, () => false);
    while (!(await heard()) && pokes < 3) {
      // A poke in the middle of a trick does nothing
      await t.waitFor(`!document.querySelector('.computer-opening-who').getAnimations({ subtree: true }).some(a => a.playState === 'running' && a.effect.getTiming().iterations !== Infinity)`, 'the end of the trick', 15000);
      for (const type of ['mousePressed', 'mouseReleased']) await t.s('Input.dispatchMouseEvent', { type, ...middle, button: 'left', clickCount: 1 });
      pokes++;
    }
    t.check('…and it makes a sound', (await t.ev('window.notes')) > 1, `${await t.ev('window.notes')} notes, ${pokes} pokes`);
    letIn();
    await h.ready();
    const up = await t.ev('performance.now() - window.pressed');
    t.check('…and it is up for five seconds at the least', up >= 5000, `${Math.round(up)} ms`);
    await media(t);
    t.check('Try Again works once it can load', (await h.still()) && (await isDrawn(t)));

    // ---- A phone (opened wide for the checks above, then the screen shrinks)
    await t.ev(`document.querySelector('.window-maximize').click()`);
    await t.s('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: WHOLE, mobile: true });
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
    const picker = await t.ev(`(() => { const one = (s) => document.querySelector('${APP} ' + s).getBoundingClientRect(), a = one('.computer-picker'), b = one('.computer-sit'); return { width: a.width, level: Math.abs(a.y - b.y) < 2, dots: one('.computer-swatch').width }; })()`);
    t.check('phone: the colours are one menu, on the same row as the buttons', picker.width > 40 && picker.level && picker.dots === 0, JSON.stringify(picker));
    const pick = (colour) => t.ev(`(() => { const s = document.querySelector('${APP} .computer-picker select'); Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(s, '${colour}'); s.dispatchEvent(new Event('change', { bubbles: true })); })()`);
    await pick('grape');
    t.check('phone: …which changes the case', (await t.ev(`document.querySelector('${APP} .computer-swatch-grape[aria-pressed]').getAttribute('aria-pressed')`)) === 'true');
    await pick('teal');
    // An iPhone's magnifying glass comes up on a tap and then a hold unless the page takes the touch
    const taken = (selector) => t.ev(`!document.querySelector('${APP} ${selector}').dispatchEvent(new TouchEvent('touchstart', { bubbles: true, cancelable: true }))`);
    t.check('phone: a hold on the room brings up no magnifying glass', await taken('.computer-stage'));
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
    t.check('phone: a pinch zooms, pressing nothing', !(await h.same(home, await h.picture())) && (await h.down()) === '' && (await t.ev('visualViewport.scale')) === 1);
    await h.button('Reset');
    await h.still();
    t.check('phone: Reset puts it back exactly', await h.same(home, await h.picture(), 'phone-reset'));
    await t.shot('computer-phone.png');
    const glass = await h.find('screen', 60);
    await touch('touchStart', [glass.x, glass.y]);
    await touch('touchEnd');
    t.check('phone: a tap on the screen sits down', (await h.still()) && (await h.seated()));
    const tap = async (x, y, ms = 0) => { await touch('touchStart', [x, y]); await sleep(ms); await touch('touchEnd'); };
    const tapIcon = async (n, column = 0) => tap(...(await h.dot(294 - column * 50, 32 + n * 43)));
    const desk = () => t.ev(`Number(${STAGE}.dataset.desk ?? 0)`);
    const kept = () => t.ev(`JSON.parse(localStorage.getItem('computer-disk-v1') ?? '{}')`);
    t.check('phone: sitting, the desk shows under the screen', (await desk()) > 100, await desk());
    await t.shot('computer-phone-seated.png');
    // The desk has a camera of its own: a drag that ran on to it once jumped somewhere else, at full power in Mini Golf
    const arrowAt = async () => (await t.ev(`${STAGE}.dataset.arrow`)).split(' ').map(Number), ran = [];
    const [fromX, fromY] = await h.dot(100, 190), to = await t.ev(`${STAGE}.getBoundingClientRect().bottom - 10`);
    await touch('touchStart', [fromX, fromY]);
    for (let i = 0; i <= 10; i++) {
      await touch('touchMove', [fromX, fromY + ((to - fromY) * i) / 10]);
      ran.push(await arrowAt());
    }
    await touch('touchEnd');
    t.check('phone: a finger dragged off the screen on to the desk carries straight on', ran.every(([x, y], i) => Math.abs(x - 100) < 12 && (!i || y >= ran[i - 1][1])) && ran.at(-1)[1] > 230, ran.join(' | '));
    await tapIcon(0);
    await t.shot('computer-phone-games.png');
    await tap(...(await h.dot(...(await h.tileOf('tetris')))));
    t.check('phone: a tap opens a program', (await h.showing()) === 'Tetris', await h.showing());
    await t.settle();
    const thumbs = await t.ev(`[...document.querySelectorAll('.computer-pad button')].map(b => { const r = b.getBoundingClientRect(); return { label: b.getAttribute('aria-label'), x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, h: r.height, right: r.right }; })`);
    t.check('phone: a game has thumb-sized buttons', thumbs.length === 5 && thumbs.every(b => b.w >= 44 && b.h >= 44 && b.right <= 390), JSON.stringify(thumbs.map(b => [b.label, Math.round(b.w), Math.round(b.h)])));
    await checkFits(t, h, 'phone, playing');
    t.check('phone: …or on a game\'s buttons', await taken('.computer-pad-button'));
    const thumb = async (label, ms) => { const b = thumbs.find(one => one.label === label); await tap(b.x, b.y, ms); };
    await thumb('Left');
    const left = thumbs.find(b => b.label === 'Left');
    await touch('touchStart', [left.x, left.y]);
    t.check('phone: …which press the 3D keys too', (await h.down()) === 'ArrowLeft', await h.down());
    await touch('touchEnd');
    t.check('phone: …until they are let go of', (await h.down()) === '', await h.down());
    // A phone can lose the news that a finger went. The next touch says which are still there (Alex: Tetris held left by itself)
    const deaf = () => t.ev(`(() => { window.__deaf = new AbortController(); for (const kind of ['pointerup', 'pointercancel', 'lostpointercapture', 'touchend', 'touchcancel']) window.addEventListener(kind, e => e.stopImmediatePropagation(), { capture: true, signal: window.__deaf.signal }); })()`);
    const hears = () => t.ev('window.__deaf.abort()');
    await deaf();
    await thumb('Left');
    const stuck = await h.down();
    await hears();
    await thumb('Turn');
    t.check('phone: …even if the page never heard a finger go', stuck === 'ArrowLeft' && (await h.down()) === '', `${stuck}, then ${await h.down()}`);
    const paused = () => t.ev(`!!document.querySelector('${APP} button[aria-label="Go on"]')`);
    const onGame = await h.dot(80, 100);
    await deaf();
    await tap(...onGame);
    await hears();
    await h.button('Pause');
    await t.settle();
    await tap(...onGame);
    await sleep(300);
    t.check('phone: …and a tap after one on the screen is still a tap, not a pinch', !(await paused()));
    // Back from another app, an iPhone's page is told it lost the focus and never that it has it again: pieces moved, and none ever fell (Alex)
    const leave = () => t.ev(`${STAGE}.dispatchEvent(new FocusEvent('blur'))`);
    for (const [how, goOn] of [['its button', () => h.button('Go on')], ['a tap on the game', () => tap(...onGame)]]) {
      await leave();
      await t.settle();
      const waited = await paused();
      await goOn();
      await sleep(300);
      t.check(`phone: back from another app, ${how} sets the game going again`, waited && !(await paused()) && (await h.drawing(1500)), `paused ${waited}`);
    }
    // Until it has counted 3, 2, 1: a press before that scores nothing
    await sleep(3200);
    await thumb('Down', 500);
    await h.button('Pause');
    await sleep(1300);
    t.check('phone: the score is saved', (await kept()).best?.tetris > 0, JSON.stringify((await kept()).best));
    await t.shot('computer-phone-playing.png');
    // Note Pad, on the 3D keyboard: a letter is far bigger than when the whole desk shows
    await h.clickDot(47, 32);
    await tapIcon(0, 1);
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
    await t.s('Emulation.setDeviceMetricsOverride', { width: 844, height: 390, deviceScaleFactor: WHOLE, mobile: true });
    await t.settle();
    await tapIcon(1);
    await t.settle();
    const side = await t.ev(`(() => { const s = ${STAGE}.getBoundingClientRect(), half = s.height * 0.68, mid = s.x + s.width / 2; return { stage: s.height, over: [...document.querySelectorAll('.computer-pad button')].filter(b => { const r = b.getBoundingClientRect(); return r.right > mid - half && r.left < mid + half; }).length, buttons: document.querySelectorAll('.computer-pad button').length }; })()`);
    t.check('phone, sideways: the buttons are beside the screen, not over it', side.buttons === 5 && side.over === 0 && side.stage > 150, JSON.stringify(side));
    await t.shot('computer-phone-sideways.png');
  } catch (e) { t.check('phone script', false, e.message); }
  finally { t.finish(); await t.close(); }
};

// A phone from the start, as the games ask once whether a finger plays them
const swipes = async () => {
  const t = await launch(appUrl, outDir, { width: 390, height: 844, chromeArgs });
  const h = helpers(t);
  try {
    await t.s('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 2 });
    await spy(t);
    await seeScreen(t);
    await t.openApp('Computer');
    await h.ready();
    await t.ev(`document.querySelector('.window-maximize').click()`);
    await t.settle();
    await h.sit();
    const touch = (type, ...points) => t.s('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], id) => ({ x, y, id })) });
    const tap = async (x, y) => { await touch('touchStart', [x, y]); await touch('touchEnd'); };
    const swipe = async ([x1, y1], [x2, y2]) => {
      await touch('touchStart', [x1, y1]);
      for (let i = 1; i <= 5; i++) await touch('touchMove', [x1 + ((x2 - x1) * i) / 5, y1 + ((y2 - y1) * i) / 5]);
      await touch('touchEnd');
    };
    /** The row of the small desktop the snake's head is in: the one lime square, left of the icons */
    const head = () => t.ev(`(async () => {
      const { SCREEN_COLOURS } = await import('/src/components/Apps/Computer/palette.ts');
      const lime = SCREEN_COLOURS.lime.match(/\\w\\w/g).map(c => parseInt(c, 16)), { data } = window.__screen.getImageData(0, 0, 320, 240);
      for (let y = 30; y < 240; y++) for (let x = 20, run = 0; x < 240; x++) {
        run = lime.every((c, i) => data[(y * 320 + x) * 4 + i] === c) ? run + 1 : 0;
        if (run === 7) return y;
      }
      return -1;
    })()`);
    // Words are typed on the page, with thumbs, not on the small 3D keys
    await tap(...(await h.dot(294, 32)));
    await tap(...(await h.dot(...(await h.tileOf('words')))));
    const movedIn = (yes) => t.waitFor(`${yes ? '!!' : '!'}${STAGE}.dataset.closer`, yes ? 'the view to move in' : 'the view to move back', 15000);
    await movedIn(true);
    await sleep(300);
    const letters = () => t.ev(`[...document.querySelectorAll('.computer-letter')].map(b => { const r = b.getBoundingClientRect(); return { label: b.getAttribute('aria-label'), x: r.x + r.width / 2, y: r.y + r.height / 2, left: r.left, right: r.right, bottom: r.bottom, w: r.width, h: r.height }; })`);
    t.check('phone: Word Processor shows no letters until there is a word to type', (await letters()).length === 0);
    const [leftOf] = await h.dot(10, 100), [rightOf] = await h.dot(256, 100);
    t.check('phone: …and the view moves in on it, with no desk, 3D keys or mouse', leftOf >= 0 && rightOf <= 390 && rightOf - leftOf > 360 && !(await t.ev(`${STAGE}.dataset.desk`)), `${Math.round(leftOf)} to ${Math.round(rightOf)}`);
    // Today's word: Play
    await tap(...(await h.dot(10 + 3 + 197, 20 + 16 + 50)));
    await sleep(900);
    const pad = await letters();
    t.check('phone: …then 26 and two more, big enough for a thumb and all on the screen', pad.length === 28 && pad.every(b => b.w >= 32 && b.h >= 44 && b.left >= 0 && b.right <= 390 && b.bottom <= 844), JSON.stringify(pad.map(b => [b.label, Math.round(b.w)])));
    const many = await t.ev(`Promise.all([import('/src/components/Apps/Computer/desktop/words/answers.ts'), import('/src/components/Apps/Computer/desktop/words/rules.ts')]).then(([{ ANSWERS }, r]) => r.wordOfDay(ANSWERS, r.dayOf(new Date())).word.length)`);
    const guess = { 4: 'mist', 5: 'plant', 6: 'planet', 7: 'planted' }[many];
    for (const label of [...guess.toUpperCase(), 'Enter']) { const b = pad.find(one => one.label === label); await tap(b.x, b.y); }
    await t.waitFor(`document.querySelectorAll('.computer-letter[aria-label*=","]').length > 0`, 'the letters to be marked', 15000).catch(() => {});
    const marked = (await letters()).filter(b => b.label.includes(',')).length;
    t.check('phone: …a guess is taken, and its letters are marked on them', marked === new Set(guess).size, `${marked} marked of ${guess}`);
    await t.shot('computer-phone-words.png');
    await t.s('Emulation.setDeviceMetricsOverride', { width: 844, height: 390, deviceScaleFactor: SHARP, mobile: true });
    await t.settle();
    const beside = await t.ev(`(() => { const s = ${STAGE}.getBoundingClientRect(), half = s.height * 0.68, mid = s.x + s.width / 2; return [...document.querySelectorAll('.computer-letter')].filter(b => { const r = b.getBoundingClientRect(); return (r.right > mid - half && r.left < mid + half) || r.left < 0 || r.right > innerWidth || r.width < 28; }).length; })()`);
    t.check('phone, sideways: the letters are in two halves, beside the screen and not over it', beside === 0, `${beside} in the way`);
    await t.shot('computer-phone-words-sideways.png');
    await t.s('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: SHARP, mobile: true });
    await t.settle();
    await movedIn(true);
    await sleep(300);
    await tap(...(await h.dot(18, 27)));
    await movedIn(false);
    await tap(...(await h.dot(294, 32)));
    await tap(...(await h.dot(...(await h.tileOf('snake')))));
    await h.still();
    // Up, but all of it below the snake: a press there would turn it down
    await swipe(await h.dot(140, 188), await h.dot(140, 160));
    await t.waitFor(`document.querySelector('${APP} button[aria-label="Pause"]')`, 'the game to start', 5000).catch(() => {});
    const from = await head();
    await h.still();
    const to = await head();
    t.check('a finger: Snake goes the way it is swiped, wherever the finger is', from > 0 && to > 0 && to < from, `row ${from} to ${to}`);

    // ---- Mini Golf's worlds, by a finger
    await tap(...(await h.dot(294, 32)));
    await tap(...(await h.dot(...(await h.tileOf('golf')))));
    await h.button('Levels');
    await h.still();
    const picking = () => t.ev(`document.querySelector('${APP} button[aria-label="Levels"]')?.getAttribute('aria-pressed') === 'true'`);
    const list = () => t.ev(`window.__screen.getImageData(8, 60, 220, 138).data.join()`), top = await list();
    for (let i = 0; i < 2; i++) await swipe(await h.dot(120, 185), await h.dot(120, 65));
    await h.still();
    const end = await list();
    t.check('a finger: the list of worlds scrolls, and presses nothing as it does', end !== top && (await picking()));
    // The last world, and then its first hole
    await tap(...(await h.dot(120, 178)));
    await sleep(700);
    await h.still();
    t.check('a finger: a world opens where it is pressed', (await list()) !== end && (await picking()));
    await t.shot('computer-phone-worlds.png');
    await tap(...(await h.dot(33, 122)));
    await h.still();
    t.check('a finger: its first hole starts', !(await picking()));
    await t.shot('computer-phone-golf.png');

    // ---- Frogger's first screen, and then a hop, by a finger
    await tap(...(await h.dot(294, 32)));
    await tap(...(await h.dot(...(await h.tileOf('frogger')))));
    await h.still();
    const plate = () => t.ev(`window.__screen.getImageData(44, 60, 172, 126).data.join()`), playing = () => t.ev(`!!document.querySelector('${APP} button[aria-label="Pause"]')`), seen = [await plate()];
    // Who hops, then endless mode, and back
    for (const at of [[194, 104], [175, 175], [175, 175]]) {
      await tap(...(await h.dot(...at)));
      await h.still();
      seen.push(await plate());
    }
    t.check("a finger: Frogger's characters and Endless answer a tap, and it doesn't start", new Set(seen).size >= 3 && !(await playing()), `${new Set(seen).size} different of 4`);
    await swipe(await h.dot(130, 200), await h.dot(130, 140));
    await t.waitFor(`document.querySelector('${APP} button[aria-label="Pause"]')`, 'Frogger to start', 5000).catch(() => {});
    t.check('a finger: a swipe hops, and that starts it', await playing());
    await t.shot('computer-phone-frogger.png');

    // ---- Cooking Alex: the sixteenth game, at the foot of the list, and a dish by a finger
    await tap(...(await h.dot(294, 32)));
    await tap(...(await h.dot(...(await h.tileOf('cooking')))));
    // Its first screen never rests: the tap drips
    await sleep(700);
    await tap(...(await h.dot(51, 186)));
    await sleep(300);
    // The book is opened at its contents, which a finger scrolls, and the pizza is part of the way down
    await swipe(await h.dot(37, 180), await h.dot(37, 86));
    await sleep(200);
    await tap(...(await h.dot(37, 148)));
    await sleep(700);
    const page = () => t.ev(`window.__screen.getImageData(20, 62, 100, 100).data.join()`), pizza = await page();
    await swipe(await h.dot(180, 120), await h.dot(110, 120));
    await sleep(700);
    const next = await page();
    await swipe(await h.dot(110, 120), await h.dot(180, 120));
    await sleep(700);
    t.check('a finger: a swipe turns a page of the cookbook, and turns it back', next !== pizza && (await page()) === pizza);
    await t.shot('computer-phone-book.png');
    await tap(...(await h.dot(186, 205)));
    await t.waitFor(`document.querySelector('${APP} button[aria-label="Pause"]')`, 'the cooking to start', 5000).catch(() => {});
    t.check('a finger: Cooking Alex opens from the foot of the list, and a dish begins', await playing());
    // How far the dough is rolled, by the left end of its bar
    const rolled = () => t.ev(`window.__screen.getImageData(73, 206, 4, 2).data.join()`), flat = await rolled();
    await sleep(1300);
    for (const [y1, y2] of [[125, 175], [175, 125]]) await swipe(await h.dot(131, y1), await h.dot(131, y2));
    await sleep(200);
    t.check('a finger: …and the dough is rolled by a swipe', (await rolled()) !== flat);
    await t.shot('computer-phone-cooking.png');

    // ---- Two players at Pong, a finger each
    await tap(...(await h.dot(294, 32)));
    await tap(...(await h.dot(...(await h.tileOf('pong')))));
    await h.tapKey('Digit2', '2');
    const across = async () => (await h.dot(250, 100))[0] - (await h.dot(10, 100))[0], small = await across();
    // The button in its title that gives it the whole screen: found by its place in the window, 242 across
    const fill = () => t.ev(`!!${STAGE}.dataset.full`);
    await tap(...(await h.dot(10 + 242 - 15 - 34, 30 + 8)));
    await t.waitFor(`!!${STAGE}.dataset.full`, 'the whole screen', 5000);
    const large = await across();
    t.check('a game takes the whole screen by the button in its title', large > small * 1.15, `${Math.round(small)} to ${Math.round(large)}`);
    /** The middle of each bat, down the small desktop */
    const bats = () => t.ev(`(async () => {
      const { SCREEN_COLOURS } = await import('/src/components/Apps/Computer/palette.ts');
      const { data } = window.__screen.getImageData(0, 0, 320, 240);
      return [['sky', 30, 90], ['orange', 200, 300]].map(([ink, from, to]) => {
        const colour = SCREEN_COLOURS[ink].match(/\\w\\w/g).map(c => parseInt(c, 16)), rows = [];
        for (let y = 62; y < 225; y++) for (let x = from; x < to; x++) if (colour.every((c, i) => data[(y * 320 + x) * 4 + i] === c)) { rows.push(y); break; }
        return rows.length ? (rows[0] + rows.at(-1) + 1) / 2 : -1;
      });
    })()`);
    const near = ([a, b], [x, y]) => Math.abs(a - x) < 4 && Math.abs(b - y) < 4;
    await touch('touchStart', await h.dot(40, 110));
    await touch('touchStart', await h.dot(40, 110), await h.dot(220, 170));
    for (let i = 1; i <= 5; i++) await touch('touchMove', await h.dot(40, 110 + i * 14), await h.dot(220, 170 - i * 16));
    await sleep(150);
    const both = await bats();
    t.check('two fingers: each moves its own bat', near(both, [180, 90]), both.join());
    t.check('two fingers: …and nothing zooms', (await t.ev('visualViewport.scale')) === 1 && (await h.seated()) && (await fill()));
    await t.shot('computer-phone-pong.png');
    await touch('touchEnd');
    await t.settle();
    const pads = await t.ev(`[...document.querySelectorAll('.computer-pad button')].map(b => { const r = b.getBoundingClientRect(); return { label: b.textContent.trim() || b.getAttribute('aria-label'), x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, h: r.height }; })`);
    t.check('two players: the same up and down each, on either side', pads.length === 4 && pads.every(b => b.w >= 44 && b.h >= 44) && pads[0].x < 195 && [0, 1].every(i => Math.abs(pads[i].x + pads[i + 2].x - 390) < 2 && pads[i].y === pads[i + 2].y), JSON.stringify(pads.map(b => [b.label, Math.round(b.x), Math.round(b.w)])));
    const rest = await bats();
    await touch('touchStart', [pads[0].x, pads[0].y], [pads[3].x, pads[3].y]);
    await sleep(350);
    await touch('touchEnd');
    const moved = await bats();
    t.check('two players: …which work both at once', moved[0] < rest[0] - 5 && moved[1] > rest[1] + 5, `${rest} to ${moved}`);

    // Two fingers together, once it is paused: still no pinch, as they are two players
    await h.button('Pause');
    const [px, py] = await h.dot(130, 120);
    await touch('touchStart', [px - 60, py], [px + 60, py]);
    for (let i = 1; i <= 5; i++) await touch('touchMove', [px - 60 + i * 8, py], [px + 60 - i * 8, py]);
    await touch('touchEnd');
    await sleep(300);
    t.check('two fingers: …nor once it is paused', (await h.seated()) && (await fill()));
    await h.button('Hide the keyboard and mouse');
    await movedIn(true);
    const most = await across();
    t.check('without the keyboard and mouse it moves in past the black, and all of it is on the screen', most > large * 1.03 && (await h.dot(39, 100))[0] >= 0 && (await h.dot(281, 100))[0] <= 390, `${Math.round(large)} to ${Math.round(most)}`);
    await h.button('Hide the keyboard and mouse');
    await movedIn(false);
    await tap(...(await h.dot(39 + 242 - 15 - 34, 23 + 8)));
    await t.waitFor(`!${STAGE}.dataset.full`, 'its window back', 5000);
    await h.still();

    // ---- Off to another app while the computer thinks: nothing says that waits, so coming back has to be enough
    await tap(...(await h.dot(294, 32)));
    await tap(...(await h.dot(...(await h.tileOf('connect')))));
    await h.tapKey('Digit1', '1');
    await h.still();
    const away = (yes) => t.ev(`(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => ${yes} });
      if (${yes}) ${STAGE}.dispatchEvent(new FocusEvent('blur'));
      document.dispatchEvent(new Event('visibilitychange'));
    })()`);
    const moves = () => t.ev(`JSON.parse(localStorage.getItem('computer-disk-v1'))?.boards.connect?.moves.length ?? 0`);
    await h.tapKey('ArrowDown', 'ArrowDown');
    await h.tapKey('Enter', 'Enter');
    await away(true);
    const made = await moves();
    await sleep(300);
    await away(false);
    await t.waitFor(`JSON.parse(localStorage.getItem('computer-disk-v1')).boards.connect?.moves.length === 2`, 'the other to move', 12000).catch(() => {});
    t.check('back from another app, the computer still makes its move, with nothing pressed', made === 1 && (await moves()) === 2, `${made} move, then ${await moves()}`);
  } catch (e) { t.check('swipes script', false, e.message); }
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
    await h.game('bricks');
    await h.tapKey('Space', ' ');
    t.check('the Wii: a game plays', await h.drawing(300));
    await t.wiiHome();
    t.check('the Wii: nothing is drawn behind the Wii Menu', !(await h.drawing(700)));
  } catch (e) { t.check('Wii script', false, e.message); }
  finally { t.finish(); await t.close(); }
};

// `--part room,phone` runs only those. Four at a time, the longest first: each is a Chrome drawing in 3D, and with
// other checks running too, all of them at once is more than the computer can take
const parts = { room, music, swipes, inside, phone, outside, again, games, wii, deskMouse }, named = process.argv.indexOf('--part');
const queue = named > 0 ? process.argv[named + 1].split(',') : Object.keys(parts);
await Promise.all(Array.from({ length: 4 }, async () => { while (queue.length) await parts[(starting = queue.shift())](); }));
