// React
import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
// Context
import { useOwnWindow, useWindows } from '../../../contexts/useWindows';
import Opening from './Opening';
import { CAPITAL, glyph } from './desktop/font';
import { CASE_COLOURS, type CaseColourId } from './palette';
// Types only: scene.ts brings three with it, so it is loaded with import() below
import type { ComputerScene, Now } from './scene';
// Styling
import './Computer.css';

/** Only whoever goes over to the piano needs it */
const SheetMusic = lazy(() => import('./SheetMusic'));
/** The sheet music's share of the height over the keys (Computer.css has it from here) */
const MUSIC = { upright: 0.4, sideways: 0.37 };

/** `failed`: scene.ts didn't load. `none`: this browser has no 3D. `lost`: the graphics card took it back */
type State = 'loading' | 'ready' | 'failed' | 'none' | 'lost';

/** Milliseconds Opening is up for at the least, which the room is got ready in, and the time it takes to go (Opening.css) */
const MOVIE = 5000, GOES = 1040;
const sleep = (ms: number) => new Promise<void>(done => { setTimeout(done, ms); });
/** Once what is on the page now has been drawn: building the room lets nothing else begin. A tab behind another draws nothing, so not for ever */
const painted = () => new Promise<void>(done => {
  requestAnimationFrame(() => setTimeout(done, 0));
  setTimeout(done, 100);
});

const LESS_MOTION = '(prefers-reduced-motion: reduce)', DARK = '(prefers-color-scheme: dark)';
const STANDING: Now = { seated: false, playing: false, drawer: false, pedal: false, grand: true, upright: false, nearer: false, further: false, sideways: false, typing: false, closer: false, larger: undefined, steady: false, loud: false, muted: false, paused: false, canPause: false, canPick: false, picking: false, followed: false, shared: false };

/** The toolbar's pictures, drawn here: ◀ and its kin turn into emoji on a phone */
const Icon = ({ d, big = false }: { d: string; big?: boolean }) => (
  <svg className={`computer-icon${big ? ' computer-icon-big' : ''}`} viewBox="0 0 16 16" aria-hidden="true"><path d={d} /></svg>
);
const ICONS = {
  left: 'M10.5 3 5 8l5.5 5z',
  right: 'M5.5 3 11 8l-5.5 5z',
  up: 'M3 10.5 8 5l5 5.5z',
  down: 'M3 5.5 8 11l5-5.5z',
  out: 'M3 7h10v2H3z',
  in: 'M7 3h2v4h4v2H9v4H7V9H3V7h4z',
  pause: 'M4 3h3v10H4zM9 3h3v10H9z',
  go: 'M4 2.5 13 8l-9 5.5z',
  // A keyboard: its case, three rows of keys and the space bar
  desk: 'M0 3h16v10.5H0zM1.5 4.5V12h13V4.5zM2.5 5.5h2v1.4h-2zM5.5 5.5h2v1.4h-2zM8.5 5.5h2v1.4h-2zM11.5 5.5h2v1.4h-2zM2.5 7.7h2v1.4h-2zM5.5 7.7h2v1.4h-2zM8.5 7.7h2v1.4h-2zM11.5 7.7h2v1.4h-2zM4 9.8h8v1.4H4z',
  // Four tiles, for the level select
  levels: 'M2.5 2.5H7V7H2.5zM9 2.5h4.5V7H9zM2.5 9H7v4.5H2.5zM9 9h4.5v4.5H9z',
  sound: 'M2 6h2.5L8 3v10L4.5 10H2zM10 5.2l1-1.2a5 5 0 0 1 0 8l-1-1.2a3.4 3.4 0 0 0 0-5.6z',
  muted: 'M2 6h2.5L8 3v10L4.5 10H2zM9.6 6.6l1-1L12.2 7.2l1.6-1.6 1 1L13.2 8.2l1.6 1.6-1 1-1.6-1.6-1.6 1.6-1-1 1.6-1.6z',
  // A page with two joined notes on it
  sheet: 'M1.5 0h13v16h-13zM3 1.5v13h10v-13zM6 5.2 11.6 4v6.4a1.7 1.4 0 1 1-1.3-1.35V6.5L7.3 7.15v4.8A1.7 1.4 0 1 1 6 10.6z',
  // A phone on its side, and an arrow round to it
  sideways: 'M1.5 8.5h13v6h-13zM3.5 10v3H11v-3zM3 7a5 5 0 0 1 7.2-4.6l.8-1.4L13 5 8.7 5.2l.7-1.3A3.3 3.3 0 0 0 4.7 7z',
  // A turn back to where it started
  reset: 'M8 2.2a5.8 5.8 0 1 1-5.6 4.3l2 .5A3.8 3.8 0 1 0 8 4.2v2.3L3.9 3.3 8 .1z'
};

const WAYS = { Left: 'left', Right: 'right', Up: 'up', Down: 'down' } as const;

type OnKey = (key: string, down: boolean) => void;
/** The buttons of a pad that are down: `ref` for the pad, and `on(key)` for each button */
const useThumbs = (onKey: OnKey) => {
  const [down] = useState(() => new Map<HTMLElement, { key: string; touch: boolean }>());
  const lift = useCallback((button: HTMLElement) => {
    const was = down.get(button);
    if (!was) return;
    down.delete(button);
    // An iPhone has no :active here, as `ref` takes its touches
    delete button.dataset.down;
    onKey(was.key, false);
  }, [down, onKey]);
  const ref = useCallback((pad: HTMLElement | null) => {
    if (!pad) return;
    const stop = new AbortController(), { signal } = stop;
    // Tapping and then holding brings up an iPhone's magnifying glass, whatever user-select says. React's own onTouchStart can't stop it
    pad.addEventListener('touchstart', e => e.preventDefault(), { passive: false, signal });
    // A phone can lose the news that a finger went, and the button stayed down (Alex). Any touch says which are still there
    const count = (e: TouchEvent) => {
      const there = Array.from(e.touches, t => t.target as Node);
      for (const [button, { touch }] of [...down]) if (touch && !there.some(one => button.contains(one))) lift(button);
    };
    for (const kind of ['touchstart', 'touchend', 'touchcancel'] as const) document.addEventListener(kind, count, { capture: true, passive: true, signal });
    return () => stop.abort();
  }, [down, lift]);
  const on = (key: string) => {
    const up = (e: React.PointerEvent<HTMLElement>) => lift(e.currentTarget);
    return {
      onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
        const button = e.currentTarget;
        button.setPointerCapture(e.pointerId);
        button.dataset.down = '';
        down.set(button, { key, touch: e.pointerType === 'touch' });
        onKey(key, true);
      },
      onPointerUp: up,
      onPointerCancel: up,
      onLostPointerCapture: up
    };
  };
  return { ref, on };
};

/** Thumb-sized buttons for a phone, which has no keys: only a finger sees them (Computer.css) */
const GamePad = ({ pad, onKey }: { pad: NonNullable<Now['pad']>; onKey: OnKey }) => {
  const thumbs = useThumbs(onKey);
  const button = (key: string, label: string, name: string, face: React.ReactNode) => (
    <button
      key={key}
      className={`computer-pad-button computer-pad-${name}`}
      aria-label={label}
      {...thumbs.on(key)}
    >
      {face}
    </button>
  );
  return (
    <div ref={thumbs.ref} className="computer-pad" role="group" aria-label="Game controls" onMouseDown={e => e.preventDefault()} onContextMenu={e => e.preventDefault()}>
      <div className="computer-ways">{pad.ways.map(way => button(`Arrow${way}`, way, WAYS[way], <Icon d={ICONS[WAYS[way]]} />))}</div>
      <div className="computer-acts">{pad.acts.map(({ key, label, way }) => (way ? button(key, label, WAYS[way], <Icon d={ICONS[WAYS[way]]} />) : button(key, label, 'act', label)))}</div>
    </div>
  );
};

const LETTER_ROWS = [['qwert', 'yuiop'], ['asdfg', 'hjkl'], ['zxcv', 'bnm']];
const MARKS: Record<string, { name: string; says: string }> = { r: { name: 'right', says: ', in its place' }, n: { name: 'near', says: ', elsewhere in the word' }, x: { name: 'no', says: ', not in the word' } };
/** In the small desktop's own lettering, each dot `size` pixels */
const Pixels = ({ text, size, bold = false }: { text: string; size: number; bold?: boolean }) => {
  let x = 0;
  const d = [...text].map(letter => {
    const { width, runs } = glyph(letter, bold), path = runs.map(([dx, y, long]) => `M${x + dx} ${y}h${long + +bold}v1h-${long + +bold}z`).join('');
    x += width + 1 + +bold;
    return path;
  }).join('');
  return <svg className="computer-pixels" viewBox={`0 0 ${x - 1} ${CAPITAL}`} width={(x - 1) * size} height={CAPITAL * size} aria-hidden="true"><path d={d} /></svg>;
};
/** Letters big enough for a thumb, drawn as the ones on the small screen are (Alex), for Word Processor and the Dictionary: the 3D ones are too small to type on. In two halves, which go either side of the screen on a phone held sideways */
const LetterPad = ({ marks, onKey }: { marks: string; onKey: OnKey }) => {
  const thumbs = useThumbs(onKey);
  const button = (key: string, label: string, face: React.ReactNode, name: string) => (
    <button
      key={key}
      className={`computer-letter ${name}`}
      aria-label={label}
      {...thumbs.on(key)}
    >
      {face}
    </button>
  );
  return (
    <div ref={thumbs.ref} className="computer-pad computer-letters" role="group" aria-label="Keyboard" onMouseDown={e => e.preventDefault()} onContextMenu={e => e.preventDefault()}>
      {LETTER_ROWS.map((halves, row) => (
        <div key={row} className="computer-letter-row">
          {halves.map((letters, side) => (
            <div key={side} className="computer-letter-half">
              {row === 2 && side === 0 && button('Enter', 'Enter', <Pixels text="Enter" size={2} />, 'computer-letter-wide')}
              {[...letters].map(letter => {
                const mark = MARKS[marks[letter.charCodeAt(0) - 97]];
                return button(letter, `${letter.toUpperCase()}${mark?.says ?? ''}`, <Pixels text={letter.toUpperCase()} size={3} bold={!!mark} />, mark ? `computer-letter-${mark.name}` : '');
              })}
              {row === 2 && side === 1 && button('Backspace', 'Delete', <Pixels text="Delete" size={2} />, 'computer-letter-wide')}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
};

/** With ?sound in the address: how the sound is doing, as a phone can't be looked into any other way */
const SoundReport = ({ scene }: { scene: ComputerScene }) => {
  const [line, setLine] = useState('');
  useEffect(() => {
    const timer = window.setInterval(() => setLine(scene.sound()), 250);
    return () => window.clearInterval(timer);
  }, [scene]);
  return <output className="computer-sound">{line}</output>;
};

/**
 * Computer: a late-90s all-in-one in 3D, with a small desktop of its own to
 * use. This is the light part (the toolbar, loading, the messages);
 * everything 3D is in scene.ts, which comes down the first time the app opens.
 */
const Computer: React.FC = () => {
  const stageRef = useRef<HTMLDivElement>(null);
  const [scene, setScene] = useState<ComputerScene | null>(null);
  const [state, setState] = useState<State>('loading');
  /** The room is ready, and Opening is on its way out */
  const [closing, setClosing] = useState(false);
  // Counts up with Try Again, which starts the whole thing afresh
  const [attempt, setAttempt] = useState(0);
  const [colour, setColour] = useState<CaseColourId>(CASE_COLOURS[0].id);
  const [now, setNow] = useState(STANDING);
  const { seated, playing, pad } = now;
  // Put away until it is asked for (Alex)
  const [music, setMusic] = useState(false);
  const share = now.sideways ? MUSIC.sideways : MUSIC.upright;
  const { minimized } = useOwnWindow();
  // A book on the shelf opens its app. In a ref, as the 3D part is made only once
  const { showApp } = useWindows(), showRef = useRef(showApp);
  useEffect(() => { showRef.current = showApp; }, [showApp]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    // A new canvas each time (React's dev double-run included): one that has
    // given its 3D context back can't be used again
    const canvas = document.createElement('canvas');
    canvas.className = 'computer-canvas';
    // Kept between pictures, so a game can draw the glass alone over the last one (scene.ts)
    const context = canvas.getContext('webgl2', { alpha: true, antialias: true, preserveDrawingBuffer: true });
    if (!context) {
      setState('none');
      return;
    }
    let closed = false;
    const began = performance.now();
    let made: ComputerScene | undefined;
    const lost = () => setState('lost');
    canvas.addEventListener('webglcontextlost', lost);
    const start = async () => {
      let createScene;
      try {
        [{ createScene }] = await Promise.all([import('./scene'), painted()]);
      } catch (err) {
        console.warn('Computer: the 3D part did not load', err);
        if (!closed) setState('failed');
        return;
      }
      if (closed) return;
      try {
        stage.append(canvas);
        made = createScene(stage, canvas, context, setNow, app => showRef.current(app));
        setScene(made);
        // For the piano: here by the time anyone goes over to it. If it isn't, it is asked for again then
        import('./SheetMusic').catch(() => {});
        // Its colour and the time of day come first (the effects below), and then everything that would hold it up later
        await painted();
        if (closed) return;
        await made.warm();
        // Nothing moves for whoever asks for less of that, so there is nothing to stay for
        const calm = window.matchMedia(LESS_MOTION).matches;
        if (!calm) await sleep(MOVIE - (performance.now() - began));
        if (closed) return;
        setClosing(!calm);
        setState(was => (was === 'loading' ? 'ready' : was));
      } catch (err) {
        console.warn('Computer: could not start', err);
        canvas.remove();
        setState(was => (was === 'lost' ? was : 'none'));
      }
    };
    void start();
    return () => {
      closed = true;
      canvas.removeEventListener('webglcontextlost', lost);
      if (made) made.dispose();
      else context.getExtension('WEBGL_lose_context')?.loseContext();
      canvas.remove();
      setScene(null);
      setNow(STANDING);
    };
  }, [attempt]);

  useEffect(() => {
    if (!closing) return;
    const gone = setTimeout(() => setClosing(false), GOES);
    return () => clearTimeout(gone);
  }, [closing]);
  useEffect(() => scene?.setColour(colour), [scene, colour]);
  useEffect(() => scene?.setMusic(playing && music ? share : 0), [scene, playing, music, share]);

  // Nothing is drawn while the window is minimized (or hidden under the Wii) or the browser tab is, or behind Opening
  const ready = state === 'ready';
  useEffect(() => {
    if (!scene || !ready) return;
    const follow = () => scene.setRunning(!minimized && !document.hidden);
    follow();
    document.addEventListener('visibilitychange', follow);
    return () => document.removeEventListener('visibilitychange', follow);
  }, [scene, ready, minimized]);

  useEffect(() => {
    if (!scene) return;
    const query = window.matchMedia(LESS_MOTION);
    const follow = () => scene.setCalm(query.matches);
    follow();
    query.addEventListener('change', follow);
    return () => query.removeEventListener('change', follow);
  }, [scene]);

  // It is night in the room in dark mode, however that was turned on (tokens.css says so with color-scheme)
  useEffect(() => {
    if (!scene) return;
    const follow = () => scene.setNight(getComputedStyle(document.documentElement).colorScheme === 'dark');
    follow();
    const query = window.matchMedia(DARK), watcher = new MutationObserver(follow);
    query.addEventListener('change', follow);
    watcher.observe(document.documentElement, { attributeFilter: ['data-theme'] });
    return () => {
      query.removeEventListener('change', follow);
      watcher.disconnect();
    };
  }, [scene]);

  // Ready to type on as it opens and as it comes back from the Dock
  useEffect(() => {
    if (!minimized) stageRef.current?.focus({ preventScroll: true });
  }, [minimized]);

  const tryAgain = () => {
    setState('loading');
    setAttempt(n => n + 1);
  };

  const button = (label: string, icon: keyof typeof ICONS, act: (s: ComputerScene) => void, idle = false) => (
    <button className="computer-tool" aria-label={label} title={label} disabled={state !== 'ready' || idle} onClick={() => scene && act(scene)}>
      <Icon d={ICONS[icon]} />
    </button>
  );
  const colourName = CASE_COLOURS.find(c => c.id === colour)!.name.toLowerCase();

  return (
    <div className={`computer-app${seated || playing ? ' computer-seated' : ''}`}>
      {/* A press here leaves the focus on the keyboard, so typing goes on working */}
      <div className="kit-toolbar computer-toolbar" onMouseDown={e => e.preventDefault()}>
        {/* At the piano, more of its keys or fewer */}
        <div className={`computer-group${playing ? '' : ' computer-standing'}`} role="group" aria-label="Zoom">
          {button('Zoom out', 'out', s => s.zoom(1.25), now.drawer || (playing && !now.further))}
          {button('Zoom in', 'in', s => s.zoom(0.8), now.drawer || (playing && !now.nearer))}
          {!playing && button('Reset', 'reset', s => s.reset())}
        </div>
        <button className="computer-tool computer-sit" disabled={state !== 'ready'} onClick={() => (playing ? scene?.play(false) : now.drawer ? scene?.reset() : scene?.sit(!seated))}>{seated || playing || now.drawer ? 'Step Back' : 'Sit Down'}</button>
        {seated && now.bare !== undefined && <button className="computer-tool" aria-label="Hide the keyboard and mouse" title={now.bare ? 'Bring the keyboard and mouse back' : 'Put the keyboard and mouse away, for more room'} aria-pressed={now.bare} onClick={() => scene?.bare()}><Icon d={ICONS.desk} big /></button>}
        {!seated && !playing && <button className="computer-tool" title="Go over to the piano" disabled={state !== 'ready'} onClick={() => scene?.play(true)}>Piano</button>}
        {playing && (
          <div className="computer-group computer-game" role="group" aria-label="Piano">
            {button('Octave down', 'left', s => s.octave(-1))}
            {button('Octave up', 'right', s => s.octave(1))}
            <button className="computer-tool" aria-pressed={now.pedal} title="Notes ring on, as with a foot on the pedal (or hold Space)" onClick={() => scene?.pedal()}>Pedal</button>
            <button className="computer-tool" aria-pressed={now.grand} title={now.grand ? 'Recorded from a real grand piano. Press for the made-up sound' : 'Made up by the browser. Press for the recorded piano'} onClick={() => scene?.grand()}>Grand</button>
            {now.labels !== undefined && <button className="computer-tool" aria-label="Key letters" title={now.labels ? 'Hide the letters on the piano, which are your keyboard’s' : 'Show which of your keyboard’s letters play the piano'} aria-pressed={now.labels} onClick={() => scene?.labels()}>Keys</button>}
            <button className="computer-tool" aria-label="Sheet music" title="Sheet music" aria-pressed={music} onClick={() => setMusic(!music)}><Icon d={ICONS.sheet} big /></button>
            {/* The way back: Play sideways, under the keys, is the way there */}
            {now.sideways && <button className="computer-tool" aria-label="Sideways" title="Turn the piano upright again" aria-pressed onClick={() => scene?.sideways(false)}><Icon d={ICONS.sideways} /></button>}
          </div>
        )}
        {seated && now.loud && (
          <div className="computer-group computer-game" role="group" aria-label="Game">
            {now.canPick && <button className="computer-tool" aria-label="Levels" title="Levels" aria-pressed={now.picking} onClick={() => scene?.levels()}><Icon d={ICONS.levels} /></button>}
            {now.canPause && button(now.paused ? 'Go on' : 'Pause', now.paused ? 'go' : 'pause', s => s.pause())}
            {button(now.muted ? 'Sound on' : 'Sound off', now.muted ? 'muted' : 'sound', s => s.mute())}
          </div>
        )}
        <div className="computer-group computer-standing computer-colours" role="group" aria-label="Case colour">
          {CASE_COLOURS.map(c => (
            <button
              key={c.id}
              className={`computer-swatch computer-swatch-${c.id}`}
              aria-label={c.name}
              title={c.name}
              aria-pressed={c.id === colour}
              disabled={state !== 'ready'}
              onClick={() => setColour(c.id)}
            />
          ))}
          {/* On a phone, instead of the dots (Computer.css). The toolbar keeps the focus where it is, which would keep this shut */}
          <label className={`computer-picker computer-swatch-${colour}`} onMouseDown={e => e.stopPropagation()}>
            <select aria-label="Case colour" value={colour} disabled={state !== 'ready'} onChange={e => setColour(e.target.value as CaseColourId)}>
              {CASE_COLOURS.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
        </div>
      </div>

      <div className="computer-view" style={{ '--computer-music': share } as React.CSSProperties}>
        <div
          ref={stageRef}
          className="computer-stage"
          // It takes every key but Tab and Escape, which "application" tells a screen reader
          role="application"
          tabIndex={0}
          aria-label={playing
            ? 'A piano. The letters from A to K play the white keys and the row above plays the black ones, Z and X move by an octave, and Space is the pedal.'
            : `A ${colourName} late-90s computer in 3D, with a small desktop you can use, in a room with a piano, a clock that changes the time of day and a drawer of watches. Sit down at it to use its screen, type to press its keys, drag to turn it.`}
        />
        {/* Shown by Computer.css when the mouse is over the piano; for a finger, whenever the sheet music is in the picture */}
        {scene && <button ref={scene.float} className="computer-float" tabIndex={-1} aria-hidden="true" onClick={() => scene.play(true)}>♪ Play</button>}
        {scene && new URLSearchParams(location.search).has('sound') && <SoundReport scene={scene} />}
        {playing && scene && music && (
          <Suspense fallback={null}>
            <SheetMusic scene={scene} sideways={now.sideways} />
          </Suspense>
        )}
        {playing && now.upright && !now.sideways && <button className="computer-turn" onClick={() => scene?.sideways(true)}><Icon d={ICONS.sideways} /> Play sideways</button>}
        {(state === 'loading' || closing) && <Opening colour={colour} closing={closing} />}
        {state !== 'ready' && state !== 'loading' && (
          <div className="computer-message kit-message" role="status">
            {state === 'none' && <p>This needs 3D graphics (WebGL), which this browser doesn’t have or has turned off.</p>}
            {state === 'failed' && <p>The 3D part didn’t load. Check your connection and try again{attempt > 0 && ', or reload the page: the site may have been updated since you opened it'}.</p>}
            {state === 'lost' && <p>The browser stopped the 3D graphics.</p>}
            {(state === 'failed' || state === 'lost') && (
              <div className="computer-message-buttons">
                <button className="kit-button-primary" onClick={tryAgain}>Try Again</button>
                {state === 'failed' && attempt > 0 && <button onClick={() => window.location.reload()}>Reload Page</button>}
              </div>
            )}
          </div>
        )}
        {seated && pad && scene && <GamePad pad={pad} onKey={scene.hold} />}
        {seated && now.keys && scene && <LetterPad marks={now.keys} onKey={scene.hold} />}
      </div>
    </div>
  );
};

export default Computer;
