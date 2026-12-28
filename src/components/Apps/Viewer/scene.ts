// The 3D scene: the camera, the lamps, the drawing loop and what each control
// does. This and keyboard.ts are the only files that touch three, and
// Viewer.tsx loads this one with import(), so three comes down only when the
// app is opened. Import three nowhere else, or it lands in the main chunk.
import {
  CanvasTexture, DirectionalLight, HemisphereLight, Mesh, MeshBasicMaterial, PCFShadowMap, PerspectiveCamera, PlaneGeometry,
  Raycaster, Scene, Vector2, Vector3, WebGLRenderer
} from 'three';
import { listen, type Controls } from './input';
import { COIL, GROUND, TRAVEL, buildKeyboard, layoutPoint } from './keyboard';
import { keyAt } from './layout';
import { ease, nearestTurn, stepKey, type KeyMotion } from './motion';
import { CASE_COLOURS, SCENE_COLOURS, type CaseColourId } from './palette';

export interface ViewerScene {
  setColour: (id: CaseColourId) => void;
  /** Turns the keyboard by angles, in radians, the way a drag right and a drag down do */
  turn: (right: number, down: number) => void;
  /** Closer (under 1) or further (over 1) */
  zoom: (factor: number) => void;
  reset: () => void;
  /** Off while the window or the browser tab is hidden: nothing is drawn */
  setRunning: (running: boolean) => void;
  /** Reduced motion: never moves by itself, glides or bounces */
  setCalm: (calm: boolean) => void;
  dispose: () => void;
}

/** The view it opens on and goes back to: a little to one side, looking down */
const HOME = { round: -0.32, over: 0.72, zoom: 1 };
/** Nearly straight down to nearly straight up, short of where the picture would flip */
const OVER = { min: -1.45, max: 1.5 };
const ZOOM = { min: 0.42, max: 1.7 };
const IDLE_TURN = 0.28;        // radians a second
const TURN_PER_PIXEL = 0.009;
const FIELD_OF_VIEW = 32;
/** Easing, per second: the buttons and Reset are brisk, a flung turn glides */
const BRISK = 11, GLIDE = 4.5;

/** What the view turns about: the middle of the keyboard and its cord together */
const MIDDLE = new Vector3(0, -0.3, -1.3);

const clamp = (v: number, { min, max }: { min: number; max: number }) => Math.min(max, Math.max(min, v));

/** The soft shadow under it: a picture, as there is no table to catch a real one */
const shadowPicture = () => {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const c = canvas.getContext('2d');
  if (c) {
    const image = c.createImageData(128, 128);
    for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
      const edge = Math.max(Math.abs(x - 63.5), Math.abs(y - 63.5)) / 64, round = Math.hypot(x - 63.5, y - 63.5) / 64;
      const fade = Math.max(0, 1 - (edge * 0.6 + round * 0.4));
      image.data[(y * 128 + x) * 4 + 3] = 255 * Math.min(1, fade * 2.2) ** 2 * 0.42;
    }
    c.putImageData(image, 0, 0);
  }
  return new CanvasTexture(canvas);
};

/**
 * Draws into `canvas`, whose WebGL context the caller has already got (so a
 * browser without 3D never downloads this file), and listens on `stage`,
 * which it fills. `data-keys-down` on the stage names the keys held down.
 */
export const createScene = (stage: HTMLElement, canvas: HTMLCanvasElement, context: WebGL2RenderingContext): ViewerScene => {
  const renderer = new WebGLRenderer({ canvas, context, antialias: true, alpha: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  // The lamp and the keyboard keep still (the view moves), so the shadows only change with a key
  renderer.shadowMap.autoUpdate = false;

  const scene = new Scene();
  const camera = new PerspectiveCamera(FIELD_OF_VIEW, 1, 1, 200);
  const keyboard = buildKeyboard();
  scene.add(keyboard.object);

  scene.add(new HemisphereLight(SCENE_COLOURS.sky, SCENE_COLOURS.ground, 1.55));
  const lamp = new DirectionalLight(SCENE_COLOURS.lamp, 1.6);
  lamp.position.set(-7, 14, -5);
  lamp.castShadow = true;
  lamp.shadow.mapSize.set(2048, 2048);
  Object.assign(lamp.shadow.camera, { left: -11, right: 11, top: 10, bottom: -10, near: 2, far: 32 });
  lamp.shadow.radius = 3;
  lamp.shadow.normalBias = 0.03;
  scene.add(lamp);
  // From the typist's side, so the fronts of the keys aren't dark
  const fill = new DirectionalLight(SCENE_COLOURS.lamp, 0.6);
  fill.position.set(5, 5, 12);
  scene.add(fill);

  const shadow = new Mesh(
    new PlaneGeometry(22, 12.5).rotateX(-Math.PI / 2),
    new MeshBasicMaterial({ map: shadowPicture(), color: SCENE_COLOURS.shadow, transparent: true, depthWrite: false })
  );
  shadow.position.set(0, keyboard.object.position.y + GROUND, 0.1);
  // Under everything see-through, whatever the angle
  shadow.renderOrder = -1;
  scene.add(shadow);
  // …and a smaller one under the cord
  const cordShadow = new Mesh(shadow.geometry, shadow.material);
  cordShadow.scale.set(0.46, 1, 0.34);
  cordShadow.position.set(COIL.x, shadow.position.y + 0.005, COIL.z);
  cordShadow.renderOrder = -1;
  scene.add(cordShadow);

  // ---- What is moving
  const view = { ...HOME }, goal = { ...HOME };
  let rate = BRISK;
  let idle = true, calm = false, running = false;
  const moving = new Map<string, KeyMotion>();
  const showKeysDown = () => {
    stage.dataset.keysDown = [...moving].filter(([, k]) => k.held).map(([code]) => code).join(' ');
  };
  showKeysDown();

  // ---- Drawing, only while something changes
  let frame = 0, last = 0;
  let width = 0, height = 0;

  const placeCamera = () => {
    // Far enough for the whole width to show in a narrow window, or the whole height in a wide one
    const tall = Math.tan((FIELD_OF_VIEW * Math.PI) / 360), wide = tall * (width / Math.max(1, height));
    const distance = (Math.max(9.9 / wide, 6.6 / tall) + 3) * view.zoom;
    camera.position.set(
      Math.sin(view.round) * Math.cos(view.over) * distance,
      Math.sin(view.over) * distance,
      Math.cos(view.round) * Math.cos(view.over) * distance
    ).add(MIDDLE);
    camera.lookAt(MIDDLE);
    camera.updateMatrixWorld();
  };

  /** Moves everything on by dt; true while anything still has to move */
  const step = (dt: number) => {
    let more = false;
    if (idle && !calm) {
      goal.round = view.round += IDLE_TURN * dt;
      more = true;
    }
    for (const part of ['round', 'over', 'zoom'] as const) {
      view[part] = ease(view[part], goal[part], rate, dt);
      if (view[part] !== goal[part]) more = true;
    }
    for (const [code, key] of moving) {
      const still = stepKey(key, dt, calm);
      keyboard.keys.get(code)!.position.y = -TRAVEL * key.down;
      renderer.shadowMap.needsUpdate = true;
      if (still) more = true;
      else if (!key.held) moving.delete(code);
    }
    return more;
  };

  const draw = () => {
    if (!width || !height) return;
    placeCamera();
    renderer.render(scene, camera);
  };

  const tick = (now: number) => {
    frame = 0;
    // The first picture after a rest has no picture before it to measure from
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
    const more = step(dt);
    draw();
    last = more ? now : 0;
    if (more) wake();
  };
  const wake = () => {
    if (running && !frame) frame = requestAnimationFrame(tick);
  };
  const rest = () => {
    cancelAnimationFrame(frame);
    frame = last = 0;
  };

  const resize = () => {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    width = w;
    height = h;
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    // A resized canvas is empty until drawn on, so draw now rather than flicker
    if (running) draw();
  };
  const watcher = new ResizeObserver(resize);
  watcher.observe(stage);
  resize();

  // ---- What the visitor does
  const moveTo = (to: Partial<typeof HOME>, how = BRISK) => {
    idle = false;
    rate = how;
    Object.assign(goal, to);
    if (calm) Object.assign(view, goal);
    wake();
  };
  const reset = () => {
    // The short way round, from wherever it is now
    moveTo({ ...HOME, round: nearestTurn(HOME.round, view.round) });
  };

  const raycaster = new Raycaster();
  let capsLight = false;
  const setCapsLight = (on: boolean) => {
    if (on === capsLight) return;
    capsLight = on;
    keyboard.setCapsLight(on);
    wake();
  };

  const controls: Controls = {
    keyAt: (clientX, clientY) => {
      const box = canvas.getBoundingClientRect();
      placeCamera();
      scene.updateMatrixWorld();
      raycaster.setFromCamera(new Vector2(((clientX - box.left) / box.width) * 2 - 1, 1 - ((clientY - box.top) / box.height) * 2), camera);
      const hit = raycaster.intersectObjects(keyboard.targets, false)[0];
      if (!hit) return undefined;
      // Between two caps: whichever key's place it is
      if (hit.object === keyboard.board) {
        const p = layoutPoint(keyboard.board.parent!.worldToLocal(hit.point));
        return keyAt(p.x, p.y)?.code;
      }
      return hit.object.name || undefined;
    },
    press: code => {
      const key = moving.get(code) ?? { down: 0, speed: 0, held: true, since: 0 };
      key.held = true;
      key.since = 0;
      moving.set(code, key);
      showKeysDown();
      wake();
    },
    release: code => {
      const key = moving.get(code);
      if (!key?.held) return;
      key.held = false;
      showKeysDown();
      wake();
    },
    releaseAll: () => {
      for (const key of moving.values()) key.held = false;
      showKeysDown();
      wake();
    },
    drag: (dx, dy) => {
      idle = false;
      goal.round = view.round -= dx * TURN_PER_PIXEL;
      goal.over = view.over = clamp(view.over + dy * TURN_PER_PIXEL, OVER);
      wake();
    },
    fling: (vx, vy) => {
      if (calm) return;
      // Eased at GLIDE, this far ahead, it starts off exactly as fast as the hand was going
      const ahead = TURN_PER_PIXEL / GLIDE;
      const spin = clamp(vx * ahead, { min: -4, max: 4 });
      moveTo({ round: view.round - spin, over: clamp(view.over + vy * ahead, OVER) }, GLIDE);
    },
    zoomBy: factor => {
      goal.zoom = clamp(goal.zoom * factor, ZOOM);
      if (calm) view.zoom = goal.zoom;
      wake();
    },
    startTyping: () => {
      if (idle) reset();
    },
    touched: () => {
      idle = false;
      // Catches a glide or an eased turn under the finger
      goal.round = view.round;
      goal.over = view.over;
    },
    setCapsLight,
    toggleCapsLight: () => setCapsLight(!capsLight)
  };
  const stopListening = listen(stage, controls);

  return {
    setColour: id => {
      keyboard.setColour(CASE_COLOURS.find(c => c.id === id)!);
      renderer.shadowMap.needsUpdate = true;
      wake();
    },
    turn: (right, down) => moveTo({ round: goal.round - right, over: clamp(goal.over + down, OVER) }),
    zoom: factor => moveTo({ zoom: clamp(goal.zoom * factor, ZOOM) }),
    reset,
    setRunning: on => {
      if (on === running) return;
      running = on;
      if (on) wake();
      else {
        controls.releaseAll();
        rest();
      }
    },
    setCalm: on => {
      calm = on;
      wake();
    },
    dispose: () => {
      running = false;
      rest();
      watcher.disconnect();
      stopListening();
      delete stage.dataset.keysDown;
      keyboard.dispose();
      shadow.geometry.dispose();
      shadow.material.map?.dispose();
      shadow.material.dispose();
      lamp.dispose();
      renderer.dispose();
      // Hands the browser its 3D context back now, not whenever it tidies up: it allows only a few
      renderer.forceContextLoss();
    }
  };
};
