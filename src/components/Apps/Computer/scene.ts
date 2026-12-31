// The 3D scene: the camera, the lamps, the drawing loop, and what each
// control does. Everything that touches three is imported from here, and
// Computer.tsx loads this one with import(), so three comes down only when
// the app is opened. Import three from nothing outside, or it lands in the
// main chunk.
import {
  CanvasTexture, Group, LinearMipmapLinearFilter, Mesh, MeshBasicMaterial, NeutralToneMapping, PCFShadowMap, PerspectiveCamera, PlaneGeometry,
  Raycaster, SRGBColorSpace, Scene, Vector2, Vector3, WebGLRenderer, type Object3D
} from 'three';
import type { AppId } from '../apps';
import { PICTURE, sag } from './crt';
import { COIL, MOUSE, buildDesk } from './desk';
import { ARROW_SIZE, SCREEN, createDesktop, drawArrow, type Front } from './desktop/desktop';
import { createPen } from './desktop/pen';
import type { SoundName } from './desktop/sounds';
import { DISK_KEY, GONE } from './desktop/program';
import { keepBest, packDisk, unpackDisk } from './desktop/save';
import { listen, type Controls, type Spot } from './input';
import { HAND, createEar, noteFor } from './music';
import { KEY, OVER_MUSIC, alongOf } from './piano';
import type { Piece } from './pieces';
import { TRAVEL, buildKeyboard, layoutPoint } from './keyboard';
import { FULL, SHORT, keyAt, typedBy } from './layout';
import { buildMachine } from './machine';
import { createSharpness, ease, nearestTurn, stepKey, type KeyMotion } from './motion';
import { CASE_COLOURS, SCENE_COLOURS, type CaseColourId } from './palette';
import { LAMP, buildRoom, type Thing } from './room';
import { hourAfter, isSkyAt, packWorn, skyAt, skyTowards, unpackWorn, type Hour } from './hours';
import { DIALS } from './watches';
import { createSpeaker } from './speaker';
import { lightScene } from './studio';
import { readStored, writeStored } from '../../../contexts/storage';

/** What the buttons round the picture need to know */
export interface Now extends Front {
  seated: boolean;
  playing: boolean;
  /** Leaning over the open drawer */
  drawer: boolean;
  pedal: boolean;
  /** Taller than it is wide, so the piano is better sideways; and whether it is */
  /** The piano's sound is the recorded one */
  grand: boolean;
  /** Whether the piano's keys show the letters that play them. Undefined with only a finger, when they never do */
  labels?: boolean;
  upright: boolean;
  /** Too short for the keys and the music both to be any size */
  /** Whether the piano's view can come closer, and go further off */
  nearer: boolean;
  further: boolean;
  sideways: boolean;
  /** Whether the keyboard and mouse under the screen are put away. Undefined where they don't show anyway */
  bare?: boolean;
}

export interface ComputerScene {
  setColour: (id: CaseColourId) => void;
  /** Closer (under 1) or further (over 1) */
  zoom: (factor: number) => void;
  /** In until the screen fills the window, or back to the whole computer */
  sit: (down: boolean) => void;
  /** Over to the piano, or back */
  play: (on: boolean) => void;
  /** The hand on the piano, by whole octaves */
  octave: (by: number) => void;
  /** Puts the keyboard and mouse under the screen away, or back */
  bare: () => void;
  pedal: () => void;
  /** The piano along the longer side of a tall window, for a phone turned on its side with its screen kept upright */
  sideways: (on: boolean) => void;
  /** Between the recorded piano and the made-up one */
  grand: () => void;
  /** Shows the letters on the piano's keys, or hides them, which is remembered */
  labels: () => void;
  /** How much of the height over the keys the sheet music takes, 0 to 1 */
  setMusic: (share: number) => void;
  /** Puts a piece's pages on the stand */
  setPiece: (piece: Piece) => void;
  /** Calls back with every note as it is played; hands back what stops that */
  onNote: (heard: (note: number) => void) => () => void;
  celebrate: () => void;
  /** The button that floats over the piano: kept above its sheet music, with `data-near` while that is in the picture */
  float: (button: HTMLElement | null) => void;
  reset: () => void;
  /** Pauses the game in front, or goes on with it */
  pause: () => void;
  mute: () => void;
  /** Opens the level select of the game in front, or closes it */
  levels: () => void;
  /** How the sound is doing, for `?sound` */
  sound: () => string;
  /** A button on the page that stands for a key: ' ', a letter or an arrow's name */
  hold: (key: string, down: boolean) => void;
  /** Does now, before anyone looks, what would hold up the first picture of each part of the room */
  warm: () => Promise<void>;
  /** Off while the window or the browser tab is hidden: nothing is drawn, and a game waits */
  setRunning: (running: boolean) => void;
  /** Reduced motion: the view and the keys never glide or bounce */
  setCalm: (calm: boolean) => void;
  /** Night in the room, or day, until the wall clock says otherwise */
  setNight: (night: boolean) => void;
  dispose: () => void;
}

/** The view it opens on and goes back to: from the front, a little to one side and above */
const HOME = { round: -0.5, over: 0.23, zoom: 1.08, sit: 0, play: 0, drawer: 0 };
/** At the piano: how wide a white key is, in pixels, and how many show; how steeply they are looked down on */
const KEYS = { wide: 46, least: 7.6, most: 22, over: 0.98, tall: 8.5 };
/** How far that can be zoomed: never under an octave, so the octave buttons reach every key, nor keys narrower than so many pixels; and all there are */
const REACH = { least: 7, wide: 15, all: 52 };
/** With nothing moving but the weather, this many pictures a second are plenty */
const DRIFTING = 24;
/** With only the small desktop changing, the glass is drawn each time, and the light it throws on the front this many times a second */
const GLOWING = 10;
/** Sitting down in a tall window (a phone), what is left under the screen shows the desk, unless it is under `min` pixels; `most` is a share of the width */
const DESK = { min: 84, most: 0.45, edge: 10, field: 24, over: 1.08 };
/** What shows there, in the world's units: the keyboard and the mouse, or just the letters while writing */
const WHOLE = { x: 1.2, z: -0.3, wide: 11.9, deep: 4.4 }, LETTERS = { x: -2.3, z: 0.1, wide: 7.9, deep: 3.3 };
/** Level with the desk to nearly straight down, short of where the picture would flip */
const OVER = { min: 0, max: 1.5 };
/** How steeply the open drawer is looked down on, and how long a watch that is picked is seen there before the view goes to the wall, in milliseconds */
const INTO = 1.27, PICKED = 750;
const ZOOM = { min: 0.42, max: 1.7 };
const TURN_PER_PIXEL = 0.009;
const FIELD_OF_VIEW = 32;
/** Dots to spare round a window the view has moved in on */
const LEAN = 8;
/** Easing, per second: the buttons and Reset are brisk, a flung turn glides, sitting down takes a moment */
const BRISK = 11, GLIDE = 4.5, SITTING = 7;
/** How long the picture takes to come up, and to collapse to a dot, in seconds */
const WARMING = 0.7, FADING = 0.45;
/** How long the sun takes to go down, or come up, in seconds; and with the clock's hands, which are slower */
const SUNSET = 0.9, BY_CLOCK = 1.7;
/** A hand that turned it this lately, in milliseconds, is still turning it */
const TURNING = 150;

/** What the view turns about: the middle of everything on the desk */
const MIDDLE = new Vector3(1.6, 7.5, -9);
/** Half of what has to show, across and up */
const ROOM = { wide: 17.2, tall: 14.8 };
/** The front of the computer, behind the keyboard */
const MACHINE_Z = -6.6;

/** How far the mouse on the desk travels as its arrow crosses the screen: as far as it can without touching the keyboard, to keep up with the hand */
const MOUSE_ROOM = { x: 3.6, z: 4 };
/** On a phone the keyboard has no number pad, and the mouse is this much closer to it, with this much less room across */
const CLOSER = 6.4, LESS_ROOM = 1.4;

/** Which of the piano's two sounds was last chosen */
const PIANO_KEY = 'computer-piano-v1';
/** Whether the piano's keys show the letters that play them */
const LABELS_KEY = 'computer-key-letters-v1';
const BARE_KEY = 'computer-desk-v1';
/** Which watch is the wall clock */
const WATCH_KEY = 'computer-watch-v1';
/** What was written, painted and scored, from last time too */
const disk = unpackDisk(readStored(DISK_KEY));
let saved = packDisk(disk);
const save = () => {
  if (packDisk(disk) === saved) return;
  // Another tab may have a better score by now
  keepBest(disk, unpackDisk(readStored(DISK_KEY)));
  saved = packDisk(disk);
  writeStored(DISK_KEY, saved);
};
/** How long after a change it is saved, in milliseconds, so a game doesn't save at every step */
const SAVE_AFTER = 1000;

/** The key on the keyboard that types this */
const codeOf = (key: string) => (key === ' ' ? 'Space' : key.length === 1 ? `Key${key.toUpperCase()}` : key);

/** Part of the way from one to another */
const between = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number, { min, max }: { min: number; max: number }) => Math.min(max, Math.max(min, v));

/** The soft shadow under things, darkest where they meet the desk: a picture, as the lamps' own are only their edges */
const shadowPicture = () => {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const c = canvas.getContext('2d');
  if (c) {
    const image = c.createImageData(128, 128);
    for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
      const edge = Math.max(Math.abs(x - 63.5), Math.abs(y - 63.5)) / 64, round = Math.hypot(x - 63.5, y - 63.5) / 64;
      const fade = Math.max(0, 1 - (edge * 0.2 + round * 0.8));
      image.data[(y * 128 + x) * 4 + 3] = 255 * Math.min(1, fade * 2.2) ** 2 * 0.42;
    }
    c.putImageData(image, 0, 0);
  }
  return new CanvasTexture(canvas);
};

/** The small desktop's canvas, which is the picture on the glass: the glass (crt.ts) draws its dots bigger */
const createPicture = () => {
  const canvas = document.createElement('canvas');
  canvas.width = SCREEN.w;
  canvas.height = SCREEN.h;
  // It is read as often as it is drawn on, each time it goes to the card
  const pen = createPen(canvas.getContext('2d', { willReadFrequently: true })!), texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.anisotropy = 8;
  return { pen, texture };
};

/**
 * The small desktop's arrow as the visitor's own pointer, `dot` page pixels to
 * a dot. The computer moves that one itself, so unlike anything drawn in the
 * scene it is never a frame behind the hand. Browsers take none over 128 pixels
 */
const arrowPointer = (dot: number) => {
  const sharp = CSS.supports('cursor', 'image-set(url("data:,") 2x) 0 0, default') ? Math.min(2, window.devicePixelRatio || 1) : 1;
  const size = Math.max(1, Math.round(Math.min(dot, 120 / ARROW_SIZE.h) * sharp));
  const canvas = document.createElement('canvas');
  canvas.width = ARROW_SIZE.w * size;
  canvas.height = ARROW_SIZE.h * size;
  const c = canvas.getContext('2d')!;
  c.scale(size, size);
  drawArrow(createPen(c), 0, 0);
  const url = `url("${canvas.toDataURL()}")`;
  return `${sharp === 1 ? url : `image-set(${url} ${sharp}x)`} 0 0, default`;
};

/**
 * Draws into `canvas`, whose WebGL context the caller has already got (so a
 * browser without 3D never downloads this file), and listens on `stage`,
 * which it fills. On the stage, for the checks and the stylesheet:
 * `data-keys-down` names the keys held down, `data-showing` what is on the
 * screen, `data-seated` is there while it fills the window, and `data-over`
 * says what the mouse is over, and `data-arrow` where the small desktop's
 * arrow is, and `data-desk` how many pixels of the desk show under it. At
 * the piano `data-playing` is there, and `data-notes` has the notes that are down. `data-hour` is the time of day
 * outside (hours.ts), and `data-drawer` is there while the drawer is open.
 */
export const createScene = (stage: HTMLElement, canvas: HTMLCanvasElement, context: WebGL2RenderingContext, onChange: (now: Now) => void, onOpen: (app: AppId) => void): ComputerScene => {
  const renderer = new WebGLRenderer({ canvas, context, antialias: true, alpha: true });
  renderer.toneMapping = NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  // The lamp and the desk keep still (the view moves), so the shadows only change with a key
  renderer.shadowMap.autoUpdate = false;

  const scene = new Scene();
  const camera = new PerspectiveCamera(FIELD_OF_VIEW, 1, 1, 1500), deskCamera = new PerspectiveCamera(DESK.field, 1, 1, 300);
  const speaker = createSpeaker();
  const picture = createPicture(), desktop = createDesktop(disk, speaker.play, matchMedia('(pointer: coarse)').matches, speaker.play);
  const machine = buildMachine(picture.texture);
  machine.object.position.z = MACHINE_Z;
  scene.add(machine.object);
  /** The keyboard, and the mouse and cords that go with it */
  const setOut = (short: boolean) => {
    const keyboard = buildKeyboard(short ? SHORT : FULL);
    const desk = buildDesk(keyboard.socket(-1), keyboard.socket(1), machine.socket.clone().add(machine.object.position), short ? CLOSER : 0);
    scene.add(keyboard.object, desk.object);
    return { short, keyboard, desk, onDesk: [...keyboard.targets, ...desk.targets] };
  };
  const full = setOut(false);
  /** Built the first time a phone wants it. `here` is the one on the desk now */
  let short: typeof full | undefined, here = full;
  const both = () => (short ? [full, short] : [full]);

  const house = new Group();
  scene.add(house);
  const room = buildRoom(house, MIDDLE, machine.inlet.clone().add(machine.object.position), unpackWorn(readStored(WATCH_KEY), DIALS)), { piano } = room;
  scene.updateMatrixWorld(true);
  const lights = lightScene(scene, renderer, LAMP, new Vector3(0, PICTURE.y - 1, MACHINE_Z + 5), piano.home.localToWorld(new Vector3(-6, 60, 14)));

  const shadowMap = shadowPicture();
  const shadowFace = new MeshBasicMaterial({ map: shadowMap, color: SCENE_COLOURS.shadow, transparent: true, depthWrite: false });
  const faintFace = shadowFace.clone();
  faintFace.opacity = 0.35;
  const soft: Mesh[] = [];
  const shadowShape = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  // Under the keyboard, the computer, the mouse and the wound cord
  [[0, -0.6, 26, 11], [0, MACHINE_Z - 11, 26, 30], [MOUSE.x, MOUSE.z, 5.6, 5.6], [COIL.x, COIL.z, 8, 5.4]].forEach(([x, z, w, d], i) => {
    const mesh = new Mesh(shadowShape, i === 3 ? faintFace : shadowFace);
    mesh.scale.set(w, 1, d);
    mesh.position.set(x, 0.006 + i * 0.004, z);
    // Under everything see-through, whatever the angle
    mesh.renderOrder = -1;
    scene.add(mesh);
    soft[i] = mesh;
  });
  scene.updateMatrixWorld(true);

  // ---- What is moving
  const view = { ...HOME }, goal = { ...HOME };
  let rate = BRISK;
  /** When a hand last turned it */
  let turned = -Infinity;
  let calm = false, running = false, listening = false, gone = false;
  /** How it looks outside, on its way to what it should be, and how long that takes */
  let hour: Hour = 'day', sky = skyAt(hour), setting = SUNSET;
  /** How brightly the desk lamp is lit, on its way to what it should be */
  let lamp = 0;
  const lampOn = () => +((hour !== 'day') !== room.isFlipped());
  const moving = new Map<string, KeyMotion>();
  const showKeysDown = () => {
    stage.dataset.keysDown = [...moving].filter(([, k]) => k.held).map(([code]) => code).join(' ');
  };
  showKeysDown();

  // ---- The small desktop
  /** Its arrow, in dots, wherever it was last put: the mouse on the desk stands where that is, so the two always agree */
  const arrow = { x: SCREEN.w / 2, y: SCREEN.h / 2 };
  let button = false, mouseBehind = false;
  /** `drawn`: by the mouse on the desk, which needs an arrow drawn on the screen; over the screen itself there is a pointer already */
  const point = (kind: 'down' | 'move' | 'up', x: number, y: number, drawn: boolean, second = false) => {
    arrow.x = clamp(x, { min: 0, max: SCREEN.w - 1 });
    arrow.y = clamp(y, { min: 0, max: SCREEN.h - 1 });
    mouseBehind = true;
    // The mouse on the desk goes with it, where that shows
    if (!keysHidden()) fresh = true;
    showArrow();
    desktop.showArrow(drawn ? arrow : undefined);
    if (desktop.pointer(kind, x, y, second) || drawn) changed();
  };
  const showArrow = () => { stage.dataset.arrow = `${Math.round(arrow.x)} ${Math.round(arrow.y)}`; };
  showArrow();
  /** Puts the mouse on the desk where the arrow says: once a picture at most, and not while the screen hides it */
  const moveMouse = () => {
    const full = desktop.full(), half = { min: -0.5, max: 0.5 };
    const x = clamp((arrow.x / SCREEN.w - 0.5) * full, half) * MOUSE_ROOM.x, z = clamp((arrow.y / SCREEN.h - 0.5) * full, half) * MOUSE_ROOM.z;
    const across = here.short ? x * (1 - LESS_ROOM / MOUSE_ROOM.x) : x;
    here.desk.moveMouse(across, z, button);
    soft[2].position.setX(MOUSE.x - (here.short ? CLOSER : 0) + across).setZ(MOUSE.z + z);
    mouseBehind = false;
  };
  /** Its picture is out of date */
  let stale = true;
  const seated = () => goal.sit === 1, playing = () => goal.play === 1, looking = () => goal.drawer === 1;
  const { tube } = machine;
  let told: Now | undefined, saving = 0;
  /** Says what is showing, if that is new, and saves what there is to save in a moment */
  const tell = () => {
    if (stage.dataset.showing !== desktop.showing()) stage.dataset.showing = desktop.showing();
    const now: Now = { ...desktop.about(), seated: seated(), playing: playing(), drawer: looking(), pedal, grand, labels: letters.matches ? labels : undefined, upright: height > width * 1.1, nearer: canZoom(0.99), further: canZoom(1.01), sideways: turnedOver(), bare: seated() && !desktop.about().closer && split().screen < height ? bare : undefined };
    speaker.hush(now.muted);
    speaker.atPiano(now.playing);
    // Nobody is played to who isn't sitting at it
    const band = seated() ? desktop.music() : undefined;
    speaker.band(band);
    stage.toggleAttribute('data-music', !!band);
    if (!told || (Object.keys(now) as (keyof Now)[]).some(k => now[k] !== told![k])) onChange((told = now));
    saving ||= window.setTimeout(() => {
      saving = 0;
      save();
    }, SAVE_AFTER);
  };
  // ---- The piano
  /** The C the hand is at, and how far along the piano the view is, on its way to `along()` */
  const ear = createEar();
  let hand = HAND.start, at = 0, pedal = false, foot = false;
  /** Asked for sideways; how far round that is; and the sheet music's share of the height, and how much of it is there yet */
  let grand = readStored(PIANO_KEY) !== 'made', labels = readStored(LABELS_KEY) !== 'off';
  /** How many more of the keys show than would by themselves, and how much of that is there yet */
  let zoom = 1, zoomed = 1;
  let onSide = false, side = 0, music = 0, paper = 0;
  const listeners = new Set<(note: number) => void>();
  const turnedOver = () => onSide;
  /** Each note that is down: by how many fingers and keys, and what stops its string */
  const sounding = new Map<number, { by: number; stop: () => void }>();
  /** Let go of, but ringing on under the pedal */
  let ringing: (() => void)[] = [];
  const pianoKeys = new Map<number, KeyMotion>(), playedBy = new Map<string, number>();
  const damp = () => {
    ringing.forEach(stop => stop());
    ringing = [];
  };
  const showNotes = () => {
    if (playing()) stage.dataset.notes = [...sounding.keys()].sort((a, b) => a - b).join(' ');
    else delete stage.dataset.notes;
  };
  const strikeNote = (note: number) => {
    const down = sounding.get(note);
    if (down) {
      down.by++;
      return;
    }
    sounding.set(note, { by: 1, stop: speaker.strike(note, 0.62) });
    pianoKeys.set(note, { down: pianoKeys.get(note)?.down ?? 0, speed: 0, held: true, since: 0 });
    showNotes();
    listeners.forEach(heard => heard(note));
    const tune = ear(note);
    if (tune) {
      piano.celebrate(tune === 'twinkle');
      speaker.play('shimmer');
      room.send(tune === 'twinkle' ? 'star' : 'balloon', camera);
    }
    wake();
  };
  const liftNote = (note: number) => {
    const down = sounding.get(note);
    if (!down || --down.by) return;
    sounding.delete(note);
    if (pedal || foot) ringing.push(down.stop);
    else down.stop();
    const key = pianoKeys.get(note);
    if (key) key.held = false;
    showNotes();
    wake();
  };
  const liftAll = () => {
    playedBy.clear();
    foot = false;
    for (const [note, down] of sounding) {
      down.by = 1;
      liftNote(note);
    }
    if (!pedal) damp();
  };
  /** How much of the piano shows, in the world's units, and where the middle of that is for the hand */
  const reachOfKeys = (over = turnedOver(), by = zoomed) => {
    const [across, down] = over ? [height, width] : [width, height];
    // Never so close that a key is taller than what the music leaves
    const usual = clamp(across / KEYS.wide, { min: KEYS.least, max: KEYS.most }), tallest = (KEYS.tall * across) / Math.max(1, down * (1 - music)) / KEY;
    const base = Math.max(usual, tallest);
    return clamp(base * by, { min: Math.max(Math.min(usual, REACH.least), tallest), max: Math.max(base, Math.min(REACH.all, across / REACH.wide)) }) * KEY;
  };
  const canZoom = (by: number) => Math.abs(reachOfKeys(turnedOver(), zoom * by) - reachOfKeys(turnedOver(), zoom)) > 1e-6;
  /** More of the keys or fewer than the window's width gives by itself, which is often a bit too many or too few (Alex) */
  const zoomKeys = (by: number) => {
    if (!canZoom(by)) return;
    // As far as it could go, so there is never a press to take back first
    zoom = reachOfKeys(turnedOver(), zoom * by) / reachOfKeys(turnedOver(), 1);
    if (calm) zoomed = zoom;
    tell();
    wake();
  };
  const along = () => {
    // As many of the 11 white keys the letters play as fit, from the hand's C
    const wide = reachOfKeys(), middle = alongOf(hand) + ((Math.min(wide / KEY, 11) - 1) / 2) * KEY, end = Math.max(0, 32.8 - wide / 2);
    return clamp(middle, { min: -end, max: end });
  };
  const letters = window.matchMedia('(any-pointer: fine)');
  const layHand = () => piano.label(playing() && labels && letters.matches ? hand : undefined);
  const moveHand = (to: number) => {
    const was = hand;
    hand = clamp(to, HAND);
    if (hand === was) return;
    layHand();
    tuneAhead();
    if (calm) at = along();
    wake();
  };
  /** Works out the strings the hand is over one at a time between other things, so no press waits for one */
  let tuning = 0;
  /** What is under the hand, the likeliest first */
  const handNotes = () => [0, 4, 7, 2, 5, 9, 11, 12, 14, 16, 1, 3, 6, 8, 10, 13, 15, 17].map(n => hand + n).filter(n => n <= 108);
  const tuneAhead = () => {
    window.clearTimeout(tuning);
    const notes = handNotes();
    speaker.grand(grand, notes);
    const one = () => {
      const note = notes.shift();
      if (note === undefined || !playing()) return;
      speaker.tune([note]);
      tuning = window.setTimeout(one, 16);
    };
    tuning = window.setTimeout(one, 60);
  };

  let capsLight = false, colour = CASE_COLOURS[0] as (typeof CASE_COLOURS)[number];
  /** Puts the short keyboard on the desk, or the full one back */
  const layShort = (on: boolean) => {
    if (on === here.short) return;
    if (on && !short) {
      short = setOut(true);
      for (const part of [short.keyboard, short.desk]) part.setColour(colour);
      short.keyboard.setCapsLight(capsLight);
    }
    here = on ? short! : full;
    for (const one of both()) one.keyboard.object.visible = one.desk.object.visible = one === here;
    // The shadows under the keyboard and the wound cord go with them
    soft[0].position.x = on ? -2.3 : 0;
    soft[0].scale.x = on ? 20.5 : 26;
    soft[3].position.x = COIL.x - (on ? CLOSER : 0);
    for (const [code, key] of moving) here.keyboard.keys.get(code)?.position.setY(-TRAVEL * key.down);
    mouseBehind = renderer.shadowMap.needsUpdate = true;
  };
  let powered: boolean | undefined;
  /** After anything that may have changed what is on the screen */
  const changed = () => {
    stale = true;
    tell();
    if (powered !== desktop.isOn()) {
      powered = desktop.isOn();
      machine.setPower(powered);
      if (calm) tube.power.value = +powered;
      fresh = true;
    }
    next();
  };
  /** Sitting with no desk under the screen, the keyboard is out of sight, so its keys going up and down need no picture */
  const keysHidden = () => view.sit === 1 && goal.sit === 1 && (!split().desk || lean === 1);

  // ---- Drawing, only while something changes
  let frame = 0, last = 0;
  let width = 0, height = 0;
  /** Something other than the desktop has changed since the last picture */
  let fresh = true;

  const glass = { middle: new Vector3(), facing: new Vector3() };
  machine.screen.getWorldPosition(glass.middle);
  machine.screen.getWorldDirection(glass.facing);
  const from = new Vector3(), towards = new Vector3();
  const slopes = () => {
    const tall = Math.tan((FIELD_OF_VIEW * Math.PI) / 360);
    return { tall, wide: tall * (width / Math.max(1, height)) };
  };
  /** Sitting at it: how far away, for a little of the front round the picture, and how much of the window's height the picture takes */
  const near = () => {
    const { tall, wide } = slopes();
    const distance = Math.max((PICTURE.w / 2) * 1.03 / wide, (PICTURE.h / 2) * 1.04 / tall);
    return { distance, share: PICTURE.h / 2 / (distance * tall) };
  };
  /** How closely the desk is seen, sitting in a tall window: 0 is all of it, 1 just the letters */
  let reach = 0;
  const wantedReach = () => (desktop.about().typing ? 1 : 0);
  /** The keyboard and mouse are put away, for more room (Alex) */
  let bare = readStored(BARE_KEY) === 'away';
  /** How much of a tall window the screen needs, across the whole width at the top, and how much of the desk shows under it */
  const split = () => {
    const screen = Math.min(height, (width / 1.03) * (PICTURE.h / PICTURE.w) + DESK.edge * 2), left = height - screen;
    return { screen, desk: bare || left < DESK.min ? 0 : Math.round(Math.min(left, width * DESK.most)) };
  };
  /** The desk comes up from below in the last half of sitting down */
  const deskShowing = () => Math.round(split().desk * clamp(view.sit * 2 - 1, { min: 0, max: 1 }) * (1 - lean));
  /** How far in the view is on the front window, for a program typed in on the page's own letters (Front.closer), or a game that has the whole screen with the keyboard put away: past the black beside it */
  let lean = 0, leansOn = { x: 0, y: 0, w: SCREEN.w, h: SCREEN.h, full: 1 };
  const wantedLean = () => {
    // Not with the letters either side of the screen: there it fills the height already (Computer.css)
    const full = desktop.full(), wants = desktop.about().closer ? width < 600 || width < height * 2.5 : bare && full > 1 && split().screen < height;
    if (!wants || !seated()) return 0;
    leansOn = { ...(desktop.frontBox() ?? leansOn), full };
    return 1;
  };
  /** The part of the picture that shows then, in the window's own pixels: that window across it, and the whole height of the screen if it fits */
  const closeUp = () => {
    const { x, y, w, h, full } = leansOn, dot = (near().share * height * full) / SCREEN.h, times = Math.max(1, Math.min(width / ((w + LEAN) * dot), height / ((h + LEAN) * dot)));
    const tall = height / (times * dot), half = (h + LEAN) / 2, off = y + h / 2 - SCREEN.h / 2;
    // As near the middle of the screen as leaves all of the window showing
    const down = clamp(0, { min: off - Math.max(0, tall / 2 - half), max: off + Math.max(0, tall / 2 - half) });
    return { left: width / 2 + (x + w / 2 - SCREEN.w / 2) * dot - width / times / 2, top: height / 2 + down * dot - height / times / 2, w: width / times, h: height / times, dot: dot * times };
  };
  const placeDeskCamera = () => {
    const { desk: deep } = split(), part = (k: keyof typeof WHOLE) => WHOLE[k] + (LETTERS[k] - WHOLE[k]) * reach;
    const tall = Math.tan((DESK.field * Math.PI) / 360), wide = tall * (width / Math.max(1, deep));
    // The near edge is the widest, so it is what has to fit
    const distance = Math.max(part('wide') / wide, (part('deep') * Math.sin(DESK.over)) / tall) + part('deep') * Math.cos(DESK.over);
    deskCamera.aspect = width / Math.max(1, deep);
    deskCamera.position.set(part('x'), Math.sin(DESK.over) * distance, part('z') + Math.cos(DESK.over) * distance);
    deskCamera.lookAt(part('x'), 0, part('z'));
    deskCamera.updateProjectionMatrix();
    deskCamera.updateMatrixWorld();
  };
  const placeCamera = () => {
    const { tall, wide } = slopes();
    // Far enough for the whole width to show in a narrow window, or the whole height in a wide one
    const distance = (Math.max(ROOM.wide / wide, ROOM.tall / tall) + 6) * view.zoom;
    from.set(
      Math.sin(view.round) * Math.cos(view.over) * distance,
      Math.sin(view.over) * distance,
      Math.cos(view.round) * Math.cos(view.over) * distance
    ).add(MIDDLE);
    towards.copy(glass.middle).addScaledVector(glass.facing, near().distance);
    camera.position.lerpVectors(from, towards, view.sit);
    towards.lerpVectors(MIDDLE, glass.middle, view.sit);
    if (view.drawer) {
      const { middle, wide: half, deep } = room.drawer, back = Math.max((half + 1.6) / wide, (deep * Math.sin(INTO) + 2) / tall);
      camera.position.lerp(from.copy(middle).add(new Vector3(0, Math.sin(INTO) * back, Math.cos(INTO) * back)), view.drawer);
      towards.lerp(middle, view.drawer);
    }
    if (view.play) {
      // Over the keys, as whoever sits there sees them
      const back = between(reachOfKeys(false) / 2 / wide, reachOfKeys(true) / 2 / tall, side);
      camera.position.lerp(piano.home.localToWorld(from.set(at, 39 + Math.sin(KEYS.over) * back, 3 + Math.cos(KEYS.over) * back)), view.play);
      towards.lerp(piano.home.localToWorld(from.set(at, 39, 3)), view.play);
    }
    camera.lookAt(towards);
    // On its side, up is to the right
    if (view.play && side) camera.rotateZ((side * view.play * Math.PI) / 2);
    // With the desk under it, the screen goes to the top; with music over them, the keys go to the bottom
    const { screen, desk } = split(), lower = (paper * view.play) / 2;
    const left = lower * side * width, top = (desk ? ((height - screen) / 2) * view.sit : 0) - lower * (1 - side) * height, close = closeUp(), by = lean * view.sit;
    camera.setViewOffset(width, height, between(left, close.left, by), between(top, close.top, by), between(width, close.w, by), between(height, close.h, by));
    camera.updateMatrixWorld();
    // Sitting down, the computer fills all but a wide window, or a tall one with no desk under it
    const shape = width / screen;
    room.lookFrom(camera, view.sit === 1 && ((desk > 0 && !lean) || (shape > 1.3 && shape < 1.7)));
  };
  /** Keeps the button just above the middle of the sheet music, and away while that is out of the picture */
  let floating: HTMLElement | null = null;
  const placeFloat = () => {
    if (!floating) return;
    const [x, y, z] = OVER_MUSIC, spot = piano.home.localToWorld(from.set(x, y, z)).project(camera);
    const left = (spot.x / 2 + 0.5) * width, top = (0.5 - spot.y / 2) * height, half = floating.offsetWidth / 2 + 8;
    const shows = !view.sit && !view.play && !view.drawer && spot.z < 1 && left > half && left < width - half && top > floating.offsetHeight + 8 && top < height;
    if (shows && room.targets().some(t => t.name === 'piano')) {
      floating.style.translate = `calc(${left.toFixed(1)}px - 50%) calc(${top.toFixed(1)}px - 100%)`;
      floating.dataset.near = '';
    } else delete floating.dataset.near;
  };

  /** Moves everything on by dt; true while anything still has to move */
  const step = (dt: number) => {
    let more = false;
    for (const part of ['round', 'over', 'zoom', 'sit', 'play', 'drawer'] as const) {
      if (view[part] === goal[part]) continue;
      view[part] = ease(view[part], goal[part], rate, dt);
      more = fresh = true;
    }
    if (side !== +turnedOver() || paper !== music) {
      side = calm || !playing() ? +turnedOver() : ease(side, +turnedOver(), BRISK, dt);
      paper = calm || !playing() ? music : ease(paper, music, BRISK, dt);
      more = fresh = true;
    }
    if (zoomed !== zoom) {
      zoomed = calm || !playing() ? zoom : ease(zoomed, zoom, BRISK, dt);
      more = fresh = true;
    }
    if (playing() && at !== along()) {
      at = calm ? along() : ease(at, along(), BRISK, dt);
      more = fresh = true;
    }
    for (const [note, key] of pianoKeys) {
      const still = stepKey(key, dt, calm);
      piano.press(note, key.down);
      fresh = true;
      if (still) more = true;
      else if (!key.held) pianoKeys.delete(note);
    }
    if (reach !== wantedReach()) {
      reach = calm ? wantedReach() : ease(reach, wantedReach(), BRISK, dt);
      if (split().desk) more = fresh = true;
    }
    const leans = wantedLean();
    if (lean !== leans) {
      lean = calm ? leans : ease(lean, leans, BRISK, dt);
      more = fresh = true;
    }
    for (const [code, key] of moving) {
      const still = stepKey(key, dt, calm);
      for (const { keyboard } of both()) keyboard.keys.get(code)?.position.setY(-TRAVEL * key.down);
      if (!keysHidden()) renderer.shadowMap.needsUpdate = fresh = true;
      if (still) more = true;
      else if (!key.held) moving.delete(code);
    }
    const lit = desktop.isOn() ? 1 : 0;
    if (tube.power.value !== lit) {
      const by = lit ? dt / WARMING : -dt / FADING;
      tube.power.value = clamp(tube.power.value + by, { min: 0, max: 1 });
      more = fresh = true;
    }
    const there = isSkyAt(sky, hour);
    if (!there || lamp !== lampOn()) {
      const towardsIt = (now: number, to: number, long: number) => (calm ? to : clamp(now + (to > now ? dt : -dt) / long, { min: Math.min(now, to), max: Math.max(now, to) }));
      // A switch is quicker than the sun
      lamp = towardsIt(lamp, lampOn(), there ? 0.12 : setting);
      sky = skyTowards(sky, hour, calm ? 1 : dt / setting);
      room.setSky(sky, lamp);
      more = fresh = renderer.shadowMap.needsUpdate = true;
    }
    if (room.melt(dt, calm)) more = fresh = true;
    if (room.drawer.isMoving()) renderer.shadowMap.needsUpdate = true;
    // A game waits while you type somewhere else
    const did = listening || desktop.showing() === 'starting' ? desktop.step(dt) : 'rest';
    if (did === 'changed') {
      stale = true;
      tell();
    }
    return more || did !== 'rest' || performance.now() - turned < TURNING;
  };

  /** The window's own pixels to one of the page's: more than two can't be seen */
  const finest = () => Math.min(2, window.devicePixelRatio || 1);
  const sharpness = createSharpness();
  const pointerSize = () => stage.style.setProperty('--computer-arrow', arrowPointer((near().share * height * tube.full.value) / SCREEN.h));
  const drawDesktop = () => {
    // Its last picture is what collapses as it goes off
    if (stale && desktop.isOn()) {
      desktop.draw(picture.pen);
      picture.texture.needsUpdate = true;
      const full = desktop.full();
      if (tube.full.value !== full) {
        tube.full.value = full;
        // For the browser check
        if (full > 1) stage.dataset.full = full.toFixed(4);
        else delete stage.dataset.full;
        pointerSize();
      }
    }
    stale = false;
  };
  /** When the whole picture was last drawn, and whether only the glass has been since */
  let whole = 0, glassOnly = false;
  /**
   * The glass alone, over the last whole picture: a game changes nothing else, and the room is some 250 times the work.
   * What is in front of the glass still hides it, as the canvas keeps how far away everything in it is
   */
  const drawGlass = () => {
    drawDesktop();
    const desk = deskShowing();
    renderer.setViewport(0, 0, width, height);
    renderer.setScissorTest(desk > 0);
    if (desk) renderer.setScissor(0, desk, width, height - desk);
    renderer.autoClear = false;
    renderer.render(machine.screen, camera);
    renderer.autoClear = true;
    glassOnly = true;
  };
  const renderDesk = () => {
    // Its front is in the picture above already
    machine.object.visible = false;
    room.onlyDesk(true);
    renderer.render(scene, deskCamera);
    machine.object.visible = true;
    room.onlyDesk(false);
  };
  /** `moving`: another picture follows straight on, so this one may be less sharp. Never while sitting at the screen, which has to be read */
  const draw = (moving = false) => {
    if (!width || !height) return;
    const sharp = finest() * (moving && view.sit < 1 ? sharpness.share() : 1);
    if (renderer.getPixelRatio() !== sharp) renderer.setPixelRatio(sharp);
    drawDesktop();
    const desk = deskShowing();
    if (String(desk || '') !== (stage.dataset.desk ?? '')) {
      if (desk) stage.dataset.desk = `${desk}`;
      else delete stage.dataset.desk;
    }
    // For the browser check: where the screen's first dot is, and how big one is
    if (lean === 1) {
      const { left, top, w, dot } = closeUp(), one = near().share * height * leansOn.full / SCREEN.h, times = width / w;
      stage.dataset.closer = [(width / 2 - (SCREEN.w / 2) * one - left) * times, (height / 2 - (SCREEN.h / 2) * one - top) * times, dot].map(n => n.toFixed(2)).join(' ');
    } else delete stage.dataset.closer;
    layShort(desk > 0);
    if (mouseBehind && (view.sit < 1 || desk)) moveMouse();
    tube.seated.value = view.sit;
    tube.glare.value = (1 - view.sit * 0.8) * (1 - Math.max(sky.dusk, sky.gold * 0.5) * 0.6);
    lights.set(sky, tube.power.value, lamp, view.play);
    placeCamera();
    placeFloat();
    renderer.setViewport(0, 0, width, height);
    renderer.setScissorTest(desk > 0);
    if (desk) renderer.setScissor(0, desk, width, height - desk);
    renderer.render(scene, camera);
    if (desk) {
      const deep = split().desk;
      placeDeskCamera();
      renderer.setViewport(0, desk - deep, width, deep);
      renderer.setScissor(0, 0, width, desk);
      renderDesk();
    }
    fresh = glassOnly = false;
    whole = performance.now();
  };

  /** Whether the last picture left nothing moving but the weather */
  let idle = false;
  const tick = (now: number) => {
    frame = 0;
    if (idle && !stale && !fresh && now - last < 1000 / DRIFTING - 6) {
      next();
      return;
    }
    // The first picture after a rest has no picture before it to measure from
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
    let more = step(dt);
    if (last && !idle && view.sit < 1) sharpness.took((now - last) / 1000);
    const drifting = !calm && room.hasWeather();
    // The last of a move is drawn again if it wasn't sharp
    const due = now - whole >= 1000 / (drifting ? DRIFTING : GLOWING) - 6;
    if (fresh || ((stale || drifting || glassOnly) && due) || (!more && renderer.getPixelRatio() !== finest())) {
      draw(more);
      // From where that was drawn, something may have come into the way, or out of it
      if (room.melt(0, calm)) more = fresh = true;
    } else if (stale) drawGlass();
    // The front has yet to be lit by it
    if (glassOnly) more = true;
    idle = !more && drifting;
    last = more || idle ? now : 0;
    if (more || idle) next();
  };
  const next = () => {
    if (running && !frame) frame = requestAnimationFrame(tick);
  };
  const wake = () => {
    fresh = true;
    next();
  };
  const rest = () => {
    cancelAnimationFrame(frame);
    frame = last = 0;
    idle = false;
  };

  // The clock in the small desktop's menu bar: looked at as each second starts, so it changes
  // on the minute, even after the visitor's computer has been asleep
  let minute = new Date().getMinutes(), clock = 0;
  const lookAtClock = () => {
    clock = window.setTimeout(lookAtClock, 1010 - (Date.now() % 1000));
    // The one on the wall has a seconds hand
    if (running && room.clockShows()) wake();
    if (!running || minute === new Date().getMinutes()) return;
    minute = new Date().getMinutes();
    changed();
  };
  lookAtClock();

  /** For Computer.css, which turns the music round with it */
  const showSide = () => { stage.toggleAttribute('data-sideways', playing() && turnedOver()); };
  const resize = () => {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    width = w;
    height = h;
    // The phone itself was turned. Its toolbar is taller while the piano is sideways, so a view that is only a bit shorter
    // than when it was asked for stays as it is: going back would make it taller again, and so on, many times a second
    if (h < w * 0.8) onSide = false;
    renderer.setPixelRatio(finest());
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    pointerSize();
    showSide();
    tell();
    // A resized canvas is empty until drawn on, so draw now rather than flicker
    if (running) draw();
  };
  const watcher = new ResizeObserver(resize);
  watcher.observe(stage);
  resize();

  // ---- What the visitor does
  const moveTo = (to: Partial<typeof HOME>, how = BRISK) => {
    rate = how;
    const was = seated(), played = playing(), looked = looking();
    Object.assign(goal, to);
    if (calm) Object.assign(view, goal);
    if (looking() !== looked) {
      room.drawer.slide(looking());
      sound(looking() ? 'drawer' : 'shutDrawer');
      stage.toggleAttribute('data-drawer', looking());
      tell();
    }
    if (playing() !== played) {
      if (played) {
        liftAll();
        damp();
      } else {
        controls.releaseAll();
        at = along();
        tuneAhead();
      }
      if (playing()) stage.dataset.playing = '';
      else delete stage.dataset.playing;
      showNotes();
      showSide();
      layHand();
      tell();
    }
    if (seated() !== was) {
      // Keys may have moved while they were out of sight
      renderer.shadowMap.needsUpdate = true;
      if (seated()) stage.dataset.seated = '';
      else {
        delete stage.dataset.seated;
        desktop.showArrow();
        controls.releaseAll();
        stale = true;
      }
      tell();
    }
    wake();
  };
  /** The front, the short way round from wherever it is now */
  const facing = () => ({ ...HOME, round: nearestTurn(HOME.round, view.round) });
  const sit = (down: boolean) => moveTo(down ? { ...facing(), sit: 1 } : facing(), SITTING);
  const play = (on: boolean) => moveTo(on ? { ...facing(), play: 1 } : facing(), SITTING);
  const lookIn = (on: boolean) => moveTo(on ? { ...facing(), drawer: 1 } : facing(), SITTING);
  /** At the wall clock: level, and from far enough back for all of it to show */
  const lookUp = () => {
    const { tall, wide } = slopes(), near = Math.max(ROOM.wide / wide, ROOM.tall / tall) + 6, need = (room.clockAt.y + 9 - MIDDLE.y) / tall - (MIDDLE.z - room.clockAt.z);
    moveTo({ ...facing(), round: nearestTurn(-0.25, view.round), over: 0.02, zoom: clamp(need / near, { min: HOME.zoom, max: ZOOM.max }) }, SITTING);
  };

  const raycaster = new Raycaster(), pointer = new Vector2();
  /** Points the ray through a place on the page, as the screen's own picture has it */
  const aimAtScreen = (clientX: number, clientY: number) => {
    const box = canvas.getBoundingClientRect();
    placeCamera();
    raycaster.setFromCamera(pointer.set(((clientX - box.left) / box.width) * 2 - 1, 1 - ((clientY - box.top) / box.height) * 2), camera);
  };
  /** The same, whichever picture is there; true if that is in the picture of the desk under the screen */
  const aim = (clientX: number, clientY: number) => {
    const box = canvas.getBoundingClientRect(), desk = deskShowing(), up = box.bottom - clientY;
    if (desk && up < desk) {
      const deep = split().desk;
      placeDeskCamera();
      raycaster.setFromCamera(pointer.set(((clientX - box.left) / box.width) * 2 - 1, ((up - desk + deep) / deep) * 2 - 1), deskCamera);
      return true;
    }
    aimAtScreen(clientX, clientY);
    return false;
  };
  /**
   * Where the pointer is on the glass, which bulges: the flat plane first, then closer to the curve each time.
   * Off the glass while something is held it carries on in the same direction, so a stroke or a drag keeps going
   */
  const onGlass = () => {
    const eye = machine.screen.worldToLocal(from.copy(raycaster.ray.origin)), far = towards.copy(raycaster.ray.origin).add(raycaster.ray.direction);
    const way = machine.screen.worldToLocal(far).sub(eye), spot = new Vector3();
    let back = 0;
    for (let i = 0; i < 4; i++) {
      spot.copy(eye).addScaledVector(way, (-back - eye.z) / (way.z || -1e-6));
      back = sag(clamp(spot.x, { min: -8, max: 8 }), clamp(spot.y, { min: -6, max: 6 }));
    }
    return spot;
  };
  const setCapsLight = (on: boolean) => {
    if (on === capsLight) return;
    capsLight = on;
    for (const { keyboard } of both()) keyboard.setCapsLight(on);
    wake();
  };
  /** What each key that is down typed, to say when that comes up */
  const typed = new Map<string, string>();
  const type = (key: string, code?: string, repeat = false) => {
    if (code && !repeat) typed.set(code, key);
    desktop.key(key, repeat);
    // Nothing will say when this one comes up
    if (!code) desktop.keyUp(key);
    changed();
  };
  const letGo = (code: string) => {
    const key = typed.get(code);
    if (key !== undefined) desktop.keyUp(key);
    typed.delete(code);
  };
  // A browser allows sound only from a press (for a finger, as it lifts)
  const WAKING = ['pointerdown', 'pointerup', 'touchend', 'keydown'] as const;
  const wakeSpeaker = () => speaker.wake();

  /** One of the room's, which the small desktop's button turns off too */
  const sound = (name: SoundName) => { if (!desktop.about().muted) speaker.play(name); };

  /** When the view was last zoomed in or out, sitting down */
  let zoomedAt = -Infinity;
  /** After a watch is picked */
  let picked = 0;
  const controls: Controls = {
    spotAt: (clientX, clientY): Spot => {
      const below = aim(clientX, clientY);
      if (view.sit === 1 && !below) {
        // Nothing can be in front of the glass, so there is no need to ask everything else
        const { x, y } = onGlass();
        if (Math.abs(x) < PICTURE.w / 2 && Math.abs(y) < PICTURE.h / 2) return { kind: 'screen' };
      }
      // Over the drawer there are only the watches, and anywhere else shuts it
      if (looking()) return { kind: 'thing', name: raycaster.intersectObjects(room.drawer.targets(), false)[0]?.object.name ?? 'drawer' };
      const about = below || view.sit || view.play || view.drawer ? [] : room.targets();
      const hit = raycaster.intersectObjects(below ? here.onDesk : [...machine.targets, ...here.onDesk, ...about], false)[0];
      if (!hit) return undefined;
      const { object } = hit;
      if (about.includes(object)) return object.name === 'piano' ? { kind: 'piano' } : { kind: 'thing', name: object.name };
      if (object === machine.screen) return { kind: 'screen' };
      if (object.name === 'power') return { kind: 'power' };
      if (object.name === 'mouse') return { kind: 'mouse', button: here.desk.onButton(hit.point) };
      // Between two caps: whichever key's place it is
      const p = object === here.keyboard.board ? layoutPoint(here.keyboard.board.parent!.worldToLocal(hit.point)) : undefined;
      const code = p ? keyAt(p.x, p.y)?.code : object.name;
      return code ? { kind: 'key', code } : undefined;
    },
    press: (code, clicked) => {
      // A program that is typed in has a sound of its own for each
      if (clicked && !(seated() && desktop.about().typing)) sound('clack');
      const key = moving.get(code) ?? { down: 0, speed: 0, held: true, since: 0 };
      key.held = true;
      key.since = 0;
      moving.set(code, key);
      showKeysDown();
      if (!keysHidden()) fresh = true;
      next();
    },
    release: code => {
      letGo(code);
      const key = moving.get(code);
      if (!key?.held) return;
      key.held = false;
      showKeysDown();
      if (!keysHidden()) fresh = true;
      next();
    },
    releaseAll: () => {
      typed.clear();
      liftAll();
      desktop.keysUp();
      for (const key of moving.values()) key.held = false;
      showKeysDown();
      wake();
    },
    type,
    typeCode: (code, shift) => type(typedBy(code, shift, capsLight), code),
    isSeated: seated,
    isShared: () => seated() && desktop.about().shared,
    isFollowed: () => seated() && desktop.about().followed,
    isPlaying: playing,
    play: () => play(true),
    noteAt: (clientX, clientY) => {
      aim(clientX, clientY);
      const hit = raycaster.intersectObjects(piano.keys, false)[0];
      return hit && piano.noteAt(hit);
    },
    strike: strikeNote,
    lift: liftNote,
    pianoKey: (code, down) => {
      if (code === 'Space') {
        foot = down;
        if (!down && !pedal) damp();
      } else if (down && (code === 'KeyZ' || code === 'ArrowLeft')) moveHand(hand - 12);
      else if (down && (code === 'KeyX' || code === 'ArrowRight')) moveHand(hand + 12);
      else {
        const note = down ? noteFor(code, hand) : playedBy.get(code);
        if (note === undefined) return;
        if (down) {
          playedBy.set(code, note);
          strikeNote(note);
        } else {
          playedBy.delete(code);
          liftNote(note);
        }
      }
    },
    tap: name => {
      if (name === 'drawer') {
        lookIn(!looking());
        return;
      }
      if (name === 'clock') {
        hour = hourAfter(hour);
        setting = BY_CLOCK;
        room.unflip();
        if (!calm) room.whirl();
        stage.dataset.hour = hour;
        sound('wind');
        wake();
        return;
      }
      const watch = room.wear(name);
      if (watch) {
        writeStored(WATCH_KEY, packWorn(watch.worn));
        sound('clasp');
        wake();
        window.clearTimeout(picked);
        // Another dial for the one that is up is seen in the drawer, where there may be more to try
        if (!watch.same) picked = window.setTimeout(() => {
          if (!looking()) return;
          lookUp();
          if (!calm) room.whirl();
        }, PICKED);
        return;
      }
      const made = room.tap(name as Thing, camera, calm);
      if (made) sound(made);
      speaker.record(room.isSpinning());
      renderer.shadowMap.needsUpdate = true;
      wake();
      const app = room.opens(name);
      if (app) onOpen(app);
    },
    reachFor: name => { if (room.reachFor(name)) wake(); },
    sit: () => sit(true),
    togglePower: () => {
      desktop.setPower(!desktop.isOn());
      changed();
    },
    screen: (kind, clientX, clientY, second) => {
      if (kind === 'down' && !desktop.isOn()) {
        controls.togglePower();
        return;
      }
      // Even once a drag has run on to the desk under it, whose camera would send it somewhere else
      aimAtScreen(clientX, clientY);
      const spot = onGlass();
      const full = desktop.full();
      point(kind, (spot.x / PICTURE.w / full + 0.5) * SCREEN.w, (0.5 - spot.y / PICTURE.h / full) * SCREEN.h, false, second);
    },
    leaveScreen: cancel => {
      // A press given up counts for nothing: it is let go of far away
      if (cancel) desktop.pointer('up', GONE, GONE);
      desktop.showArrow();
      changed();
    },
    mouseButton: (down, cancel) => {
      button = down;
      if (down) sound('clack');
      // A press given up counts for nothing: it is let go of far away
      if (cancel) desktop.pointer('up', GONE, GONE);
      point(cancel ? 'move' : down ? 'down' : 'up', arrow.x, arrow.y, true);
    },
    slideMouse: (dx, dy) => {
      const full = desktop.full();
      // The arrow goes as far across the glass as the hand does across the page, and a little more
      const dots = (2 * slopes().tall * camera.position.distanceTo(glass.middle)) / Math.max(1, height) * (SCREEN.w / PICTURE.w) * 1.2 / full;
      // It stops at the edges of what shows
      const stop = (at: number, size: number) => clamp(at, { min: (size / 2) * (1 - 1 / full), max: (size / 2) * (1 + 1 / full) - 1 });
      point('move', stop(arrow.x + dx * dots, SCREEN.w), stop(arrow.y + dy * dots, SCREEN.h), true);
    },
    drag: (dx, dy) => {
      // On a phone a finger slips too easily for that to be standing up
      if (goal.play || goal.drawer || (goal.sit && split().screen < height)) return;
      if (goal.sit) moveTo({ sit: 0 }, SITTING);
      goal.round = view.round -= dx * TURN_PER_PIXEL;
      goal.over = view.over = clamp(view.over + dy * TURN_PER_PIXEL, OVER);
      turned = performance.now();
      wake();
    },
    fling: (vx, vy) => {
      if (calm || goal.sit || goal.play || goal.drawer) return;
      // Eased at GLIDE, this far ahead, it starts off exactly as fast as the hand was going
      const ahead = TURN_PER_PIXEL / GLIDE;
      const spin = clamp(vx * ahead, { min: -4, max: 4 });
      moveTo({ round: view.round - spin, over: clamp(view.over + vy * ahead, OVER) }, GLIDE);
    },
    scrollBy: pixels => {
      if (!seated() || !desktop.scroll((pixels * SCREEN.h) / (near().share * height))) return false;
      changed();
      return true;
    },
    zoomBy: factor => {
      if (seated()) {
        // A pinch or a turn of the wheel comes as many small ones: only the first of them counts
        const now = performance.now(), more = now - zoomedAt < 400, { larger, steady } = desktop.about();
        zoomedAt = now;
        if (more || steady) return;
        // In gives the game the whole screen, and out undoes that before it stands up
        if (larger !== undefined && larger === factor > 1) {
          desktop.larger();
          changed();
        } else if (factor > 1) sit(false);
        return;
      }
      if (playing()) {
        zoomKeys(factor);
        return;
      }
      if (looking()) {
        if (factor > 1) lookIn(false);
        return;
      }
      goal.zoom = clamp(goal.zoom * factor, ZOOM);
      if (calm) view.zoom = goal.zoom;
      wake();
    },
    touched: () => {
      // Catches a glide or an eased turn under the finger, but not on the way to or from the chair
      if (view.sit !== goal.sit || view.play !== goal.play || view.drawer !== goal.drawer) return;
      goal.round = view.round;
      goal.over = view.over;
    },
    setCapsLight,
    toggleCapsLight: () => setCapsLight(!capsLight),
    listen: on => {
      listening = on;
      if (!on && desktop.about().canPause) {
        desktop.pause(true);
        changed();
      }
      // A frame, so a game that was waiting goes on
      next();
    }
  };
  const stopListening = listen(stage, controls);
  /** An iPhone back from another app never says that the page has the focus again, but a press on it does */
  const heed = () => { if (!listening) controls.listen(true); };
  for (const kind of ['pointerdown', 'keydown']) stage.addEventListener(kind, heed);
  /** Nor need it wait for one: a game against the computer is never paused, so nothing showed that it had stopped */
  const back = () => { if (document.activeElement === stage) heed(); };
  window.addEventListener('focus', back);
  // After its own listeners, so a sound that press asked for is waiting
  for (const kind of WAKING) stage.addEventListener(kind, wakeSpeaker);
  window.addEventListener('pagehide', save);
  changed();

  return {
    setColour: id => {
      if (id !== colour.id) sound(id);
      colour = CASE_COLOURS.find(c => c.id === id)!;
      for (const part of [machine, ...both().flatMap(one => [one.keyboard, one.desk])]) part.setColour(colour);
      renderer.shadowMap.needsUpdate = true;
      wake();
    },
    zoom: factor => {
      if (seated() || playing() || looking()) controls.zoomBy(factor);
      else moveTo({ zoom: clamp(goal.zoom * factor, ZOOM) });
    },
    sit,
    play: on => {
      play(on);
      // Straight on to playing it, by keyboard too
      if (on) stage.focus({ preventScroll: true });
      speaker.wake();
    },
    octave: by => moveHand(hand + by * 12),
    pedal: () => {
      pedal = !pedal;
      if (!pedal && !foot) damp();
      tell();
    },
    sideways: on => {
      onSide = on;
      showSide();
      tell();
      wake();
    },
    bare: () => {
      bare = !bare;
      writeStored(BARE_KEY, bare ? 'away' : 'out');
      changed();
      tell();
      wake();
    },
    labels: () => {
      labels = !labels;
      writeStored(LABELS_KEY, labels ? 'on' : 'off');
      layHand();
      tell();
      wake();
    },
    grand: () => {
      grand = !grand;
      writeStored(PIANO_KEY, grand ? 'grand' : 'made');
      tuneAhead();
      tell();
    },
    setMusic: share => {
      music = share;
      tell();
      wake();
    },
    setPiece: piece => {
      piano.open(piece);
      wake();
    },
    onNote: heard => {
      listeners.add(heard);
      return () => { listeners.delete(heard); };
    },
    celebrate: () => {
      piano.celebrate(true);
      speaker.play('shimmer');
      wake();
    },
    float: button => {
      floating = button;
      placeFloat();
    },
    reset: () => moveTo(facing()),
    pause: () => {
      stage.focus({ preventScroll: true });
      heed();
      desktop.pause();
      changed();
    },
    levels: () => {
      desktop.levels();
      changed();
    },
    sound: () => speaker.report(),
    mute: () => {
      desktop.mute();
      changed();
    },
    hold: (key, down) => {
      stage.focus({ preventScroll: true });
      heed();
      const code = codeOf(key);
      if (down) {
        controls.press(code);
        type(key, code);
      } else controls.release(code);
      speaker.wake();
    },
    warm: async () => {
      lights.set(sky, tube.power.value, lamp, view.play);
      placeCamera();
      // The graphics card's programs, made beside the page where the browser can. Not for ever: the first picture makes any that are left
      await Promise.race([renderer.compileAsync(scene, camera), new Promise(done => { setTimeout(done, 4000); })]);
      if (gone) return;
      // Then one picture with everything in it, the piano and what is behind the visitor too, so that it is all on the card
      const unseen: Object3D[] = [];
      scene.traverse(one => {
        if (!one.frustumCulled) return;
        one.frustumCulled = false;
        unseen.push(one);
      });
      // A phone's short keyboard is built, and drawn, as somebody first sits down
      if (matchMedia('(pointer: coarse)').matches) {
        layShort(true);
        placeDeskCamera();
        renderDesk();
        layShort(false);
        await new Promise(done => { setTimeout(done, 0); });
      }
      if (!gone) draw();
      for (const one of unseen) one.frustumCulled = true;
    },
    setRunning: on => {
      if (on === running) return;
      running = on;
      speaker.rest(!on);
      if (on) {
        back();
        fresh = true;
        changed();
      }
      else {
        desktop.pause(true);
        tell();
        save();
        controls.releaseAll();
        rest();
      }
    },
    setCalm: on => {
      calm = on;
      wake();
    },
    setNight: on => {
      // The lamp goes on at dusk and off in the morning, whatever was done to it
      const now = on ? 'night' : 'day';
      if (hour !== now) room.unflip();
      hour = now;
      setting = SUNSET;
      stage.dataset.hour = hour;
      wake();
    },
    dispose: () => {
      gone = true;
      running = false;
      rest();
      window.clearTimeout(clock);
      window.clearTimeout(saving);
      window.clearTimeout(picked);
      window.clearTimeout(tuning);
      save();
      window.removeEventListener('pagehide', save);
      for (const kind of WAKING) stage.removeEventListener(kind, wakeSpeaker);
      for (const kind of ['pointerdown', 'keydown']) stage.removeEventListener(kind, heed);
      window.removeEventListener('focus', back);
      speaker.dispose();
      watcher.disconnect();
      stopListening();
      for (const name of ['keysDown', 'showing', 'seated', 'over', 'arrow', 'desk', 'full', 'playing', 'notes', 'sideways', 'drawer', 'hour']) delete stage.dataset[name];
      for (const part of [machine, ...both().flatMap(one => [one.keyboard, one.desk])]) part.dispose();
      picture.texture.dispose();
      shadowShape.dispose();
      shadowMap.dispose();
      shadowFace.dispose();
      faintFace.dispose();
      room.dispose();
      lights.dispose();
      renderer.dispose();
      // Hands the browser its 3D context back now, not whenever it tidies up: it allows only a few
      renderer.forceContextLoss();
    }
  };
};
