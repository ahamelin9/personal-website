// React
import React, { useEffect, useRef, useState } from 'react';
// Context
import { useOwnWindow } from '../../../contexts/useWindows';
import { CASE_COLOURS, type CaseColourId } from './palette';
// Types only: scene.ts brings three with it, so it is loaded with import() below
import type { ComputerScene, Now } from './scene';
// Styling
import './Computer.css';

/** `failed`: scene.ts didn't load. `none`: this browser has no 3D. `lost`: the graphics card took it back */
type State = 'loading' | 'ready' | 'failed' | 'none' | 'lost';

const LESS_MOTION = '(prefers-reduced-motion: reduce)';
const TURN = Math.PI / 8;
const STANDING: Now = { seated: false, typing: false, loud: false, muted: false, paused: false, canPause: false };

/** The toolbar's pictures, drawn here: ◀ and its kin turn into emoji on a phone */
const Icon = ({ d }: { d: string }) => (
  <svg className="computer-icon" viewBox="0 0 16 16" aria-hidden="true"><path d={d} /></svg>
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
  sound: 'M2 6h2.5L8 3v10L4.5 10H2zM10 5.2l1-1.2a5 5 0 0 1 0 8l-1-1.2a3.4 3.4 0 0 0 0-5.6z',
  muted: 'M2 6h2.5L8 3v10L4.5 10H2zM9.6 6.6l1-1L12.2 7.2l1.6-1.6 1 1L13.2 8.2l1.6 1.6-1 1-1.6-1.6-1.6 1.6-1-1 1.6-1.6z',
  // A turn back to where it started
  reset: 'M8 2.2a5.8 5.8 0 1 1-5.6 4.3l2 .5A3.8 3.8 0 1 0 8 4.2v2.3L3.9 3.3 8 .1z'
};

const WAYS = { Left: 'left', Right: 'right', Up: 'up', Down: 'down' } as const;

/** Thumb-sized buttons for a phone, which has no keys: only a finger sees them (Computer.css) */
const GamePad = ({ pad, onKey }: { pad: NonNullable<Now['pad']>; onKey: (key: string, down: boolean) => void }) => {
  const button = (key: string, label: string, name: string, face: React.ReactNode) => (
    <button
      key={key}
      className={`computer-pad-button computer-pad-${name}`}
      aria-label={label}
      onPointerDown={e => {
        e.currentTarget.setPointerCapture(e.pointerId);
        onKey(key, true);
      }}
      // However the finger goes away
      onLostPointerCapture={() => onKey(key, false)}
    >
      {face}
    </button>
  );
  return (
    <div className="computer-pad" role="group" aria-label="Game controls" onMouseDown={e => e.preventDefault()} onContextMenu={e => e.preventDefault()}>
      <div className="computer-ways">{pad.ways.map(way => button(`Arrow${way}`, way, WAYS[way], <Icon d={ICONS[WAYS[way]]} />))}</div>
      <div className="computer-acts">{pad.acts.map(act => button(act.key, act.label, 'act', act.label))}</div>
    </div>
  );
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
  // Counts up with Try Again, which starts the whole thing afresh
  const [attempt, setAttempt] = useState(0);
  const [colour, setColour] = useState<CaseColourId>(CASE_COLOURS[0].id);
  const [now, setNow] = useState(STANDING);
  const { seated, pad } = now;
  const { minimized } = useOwnWindow();

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    // A new canvas each time (React's dev double-run included): one that has
    // given its 3D context back can't be used again
    const canvas = document.createElement('canvas');
    canvas.className = 'computer-canvas';
    const context = canvas.getContext('webgl2', { alpha: true, antialias: true });
    if (!context) {
      setState('none');
      return;
    }
    let closed = false;
    let made: ComputerScene | undefined;
    const lost = () => setState('lost');
    canvas.addEventListener('webglcontextlost', lost);
    const start = async () => {
      let createScene;
      try {
        ({ createScene } = await import('./scene'));
      } catch (err) {
        console.warn('Computer: the 3D part did not load', err);
        if (!closed) setState('failed');
        return;
      }
      if (closed) return;
      try {
        stage.append(canvas);
        made = createScene(stage, canvas, context, setNow);
        setScene(made);
        setState('ready');
      } catch (err) {
        console.warn('Computer: could not start', err);
        canvas.remove();
        setState('none');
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

  useEffect(() => scene?.setColour(colour), [scene, colour]);

  // Nothing is drawn while the window is minimized (or hidden under the Wii) or the browser tab is
  useEffect(() => {
    if (!scene) return;
    const follow = () => scene.setRunning(!minimized && !document.hidden);
    follow();
    document.addEventListener('visibilitychange', follow);
    return () => document.removeEventListener('visibilitychange', follow);
  }, [scene, minimized]);

  useEffect(() => {
    if (!scene) return;
    const query = window.matchMedia(LESS_MOTION);
    const follow = () => scene.setCalm(query.matches);
    follow();
    query.addEventListener('change', follow);
    return () => query.removeEventListener('change', follow);
  }, [scene]);

  // Ready to type on as it opens and as it comes back from the Dock
  useEffect(() => {
    if (!minimized) stageRef.current?.focus({ preventScroll: true });
  }, [minimized]);

  const tryAgain = () => {
    setState('loading');
    setAttempt(n => n + 1);
  };

  const button = (label: string, icon: keyof typeof ICONS, act: (s: ComputerScene) => void) => (
    <button className="computer-tool" aria-label={label} title={label} disabled={state !== 'ready'} onClick={() => scene && act(scene)}>
      <Icon d={ICONS[icon]} />
    </button>
  );
  const colourName = CASE_COLOURS.find(c => c.id === colour)!.name.toLowerCase();

  return (
    <div className={`computer-app${seated ? ' computer-seated' : ''}`}>
      {/* A press here leaves the focus on the keyboard, so typing goes on working */}
      <div className="kit-toolbar computer-toolbar" onMouseDown={e => e.preventDefault()}>
        <div className="computer-group computer-standing" role="group" aria-label="Turn">
          {button('Turn left', 'left', s => s.turn(-TURN, 0))}
          {button('Turn right', 'right', s => s.turn(TURN, 0))}
          {button('Tilt up', 'up', s => s.turn(0, -TURN))}
          {button('Tilt down', 'down', s => s.turn(0, TURN))}
        </div>
        <div className="computer-group computer-standing" role="group" aria-label="Zoom">
          {button('Zoom out', 'out', s => s.zoom(1.25))}
          {button('Zoom in', 'in', s => s.zoom(0.8))}
          {button('Reset', 'reset', s => s.reset())}
        </div>
        <button className="computer-tool computer-sit" disabled={state !== 'ready'} onClick={() => scene?.sit(!seated)}>{seated ? 'Step Back' : 'Sit Down'}</button>
        {seated && now.loud && (
          <div className="computer-group computer-game" role="group" aria-label="Game">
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
        </div>
      </div>

      <div className="computer-view">
        <div
          ref={stageRef}
          className="computer-stage"
          // It takes every key but Tab and Escape, which "application" tells a screen reader
          role="application"
          tabIndex={0}
          aria-label={`A ${colourName} late-90s computer in 3D, with a small desktop you can use. Sit down at it to use its screen, type to press its keys, drag to turn it.`}
        />
        {state !== 'ready' && (
          <div className="computer-message kit-message" role="status">
            {state === 'loading' && <p>Loading…</p>}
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
      </div>
    </div>
  );
};

export default Computer;
