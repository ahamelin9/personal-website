// React
import React, { useEffect, useRef, useState } from 'react';
// Context
import { useOwnWindow } from '../../../contexts/useWindows';
import { CASE_COLOURS, type CaseColourId } from './palette';
// Types only: scene.ts brings three with it, so it is loaded with import() below
import type { ViewerScene } from './scene';
// Styling
import './Viewer.css';

/** `failed`: scene.ts didn't load. `none`: this browser has no 3D. `lost`: the graphics card took it back */
type State = 'loading' | 'ready' | 'failed' | 'none' | 'lost';

const LESS_MOTION = '(prefers-reduced-motion: reduce)';
const TURN = Math.PI / 8;

/** The toolbar's pictures, drawn here: ◀ and its kin turn into emoji on a phone */
const Icon = ({ d }: { d: string }) => (
  <svg className="viewer-icon" viewBox="0 0 16 16" aria-hidden="true"><path d={d} /></svg>
);
const ICONS = {
  left: 'M10.5 3 5 8l5.5 5z',
  right: 'M5.5 3 11 8l-5.5 5z',
  up: 'M3 10.5 8 5l5 5.5z',
  down: 'M3 5.5 8 11l5-5.5z',
  out: 'M3 7h10v2H3z',
  in: 'M7 3h2v4h4v2H9v4H7V9H3V7h4z'
};

/**
 * 3D Viewer: a keyboard to turn round and type on. This is the light part (the
 * toolbar, loading, the messages); everything 3D is in scene.ts, which comes
 * down the first time the app opens.
 */
const Viewer: React.FC = () => {
  const stageRef = useRef<HTMLDivElement>(null);
  const [scene, setScene] = useState<ViewerScene | null>(null);
  const [state, setState] = useState<State>('loading');
  // Counts up with Try Again, which starts the whole thing afresh
  const [attempt, setAttempt] = useState(0);
  const [colour, setColour] = useState<CaseColourId>(CASE_COLOURS[0].id);
  const { minimized } = useOwnWindow();

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    // A new canvas each time (React's dev double-run included): one that has
    // given its 3D context back can't be used again
    const canvas = document.createElement('canvas');
    canvas.className = 'viewer-canvas';
    const context = canvas.getContext('webgl2', { alpha: true, antialias: true });
    if (!context) {
      setState('none');
      return;
    }
    let closed = false;
    let made: ViewerScene | undefined;
    const lost = () => setState('lost');
    canvas.addEventListener('webglcontextlost', lost);
    const start = async () => {
      let createScene;
      try {
        ({ createScene } = await import('./scene'));
      } catch (err) {
        console.warn('3D Viewer: the 3D part did not load', err);
        if (!closed) setState('failed');
        return;
      }
      if (closed) return;
      try {
        stage.append(canvas);
        made = createScene(stage, canvas, context);
        setScene(made);
        setState('ready');
      } catch (err) {
        console.warn('3D Viewer: could not start', err);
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

  const button = (label: string, icon: keyof typeof ICONS, act: (s: ViewerScene) => void) => (
    <button className="viewer-tool" aria-label={label} title={label} disabled={state !== 'ready'} onClick={() => scene && act(scene)}>
      <Icon d={ICONS[icon]} />
    </button>
  );
  const colourName = CASE_COLOURS.find(c => c.id === colour)!.name.toLowerCase();

  return (
    <div className="viewer-app">
      {/* A press here leaves the focus on the keyboard, so typing goes on working */}
      <div className="kit-toolbar viewer-toolbar" onMouseDown={e => e.preventDefault()}>
        <div className="viewer-group" role="group" aria-label="Turn">
          {button('Turn left', 'left', s => s.turn(-TURN, 0))}
          {button('Turn right', 'right', s => s.turn(TURN, 0))}
          {button('Tilt up', 'up', s => s.turn(0, -TURN))}
          {button('Tilt down', 'down', s => s.turn(0, TURN))}
        </div>
        <div className="viewer-group" role="group" aria-label="Zoom">
          {button('Zoom out', 'out', s => s.zoom(1.25))}
          {button('Zoom in', 'in', s => s.zoom(0.8))}
        </div>
        <button className="viewer-tool viewer-reset" disabled={state !== 'ready'} onClick={() => scene?.reset()}>Reset</button>
        <div className="viewer-group viewer-colours" role="group" aria-label="Case colour">
          {CASE_COLOURS.map(c => (
            <button
              key={c.id}
              className={`viewer-swatch viewer-swatch-${c.id}`}
              aria-label={c.name}
              title={c.name}
              aria-pressed={c.id === colour}
              disabled={state !== 'ready'}
              onClick={() => setColour(c.id)}
            />
          ))}
        </div>
      </div>

      <div className="viewer-view">
        <div
          ref={stageRef}
          className="viewer-stage"
          // It takes every key but Tab and Escape, which "application" tells a screen reader
          role="application"
          tabIndex={0}
          aria-label={`A ${colourName} computer keyboard in 3D. Type to press its keys, drag to turn it.`}
        />
        {state !== 'ready' && (
          <div className="viewer-message kit-message" role="status">
            {state === 'loading' && <p>Loading…</p>}
            {state === 'none' && <p>This needs 3D graphics (WebGL), which this browser doesn’t have or has turned off.</p>}
            {state === 'failed' && <p>The 3D part didn’t load. Check your connection and try again{attempt > 0 && ', or reload the page: the site may have been updated since you opened it'}.</p>}
            {state === 'lost' && <p>The browser stopped the 3D graphics.</p>}
            {(state === 'failed' || state === 'lost') && (
              <div className="viewer-message-buttons">
                <button className="kit-button-primary" onClick={tryAgain}>Try Again</button>
                {state === 'failed' && attempt > 0 && <button onClick={() => window.location.reload()}>Reload Page</button>}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Viewer;
