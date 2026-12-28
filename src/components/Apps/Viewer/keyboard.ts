// The keyboard itself, built from rounded boxes: the case, the keys with
// their print, the caps lock light, the cable and the feet. Only scene.ts
// imports this (it touches three, which loads with the app).
import {
  BoxGeometry, BufferGeometry, CanvasTexture, CatmullRomCurve3, Color, CylinderGeometry, ExtrudeGeometry, Group, Material,
  Mesh, MeshStandardMaterial, Path, PlaneGeometry, SRGBColorSpace, Shape, TubeGeometry, Vector3
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { CASE, KEYS, KEYS_DEPTH, KEYS_WIDTH, WELLS, type Key } from './layout';
import { SCENE_COLOURS, type CaseColour } from './palette';

/** How far a key goes down, and how tall its cap is */
export const TRAVEL = 0.24;
const CAP_HEIGHT = 0.52;
/** Half the crack between two caps */
const CRACK = 0.045;
/** How much narrower a cap is at the top, each side */
const TAPER = 0.12;
/** Heights, from the underside of the case: the board the keys stand on, and the top of the case */
const BOARD_TOP = 0.62;
const CASE_TOP = 0.98;
/** It slopes up towards the back, on its feet */
const SLOPE = 0.09;
/** The table it stands on, from the middle of its underside */
export const GROUND = -0.42;
/** The cord's thickness (its radius), and the bundle it is wound into: its middle and half its size */
const CORD = 0.12;
export const COIL = { x: 0.6, z: -6.95, wide: 4.3, deep: 1.5 };
const TURNS = 4;

export interface KeyboardModel {
  object: Group;
  /** The moving part of each key, by code; its y is 0 at rest and -TRAVEL when down */
  keys: Map<string, Group>;
  /** What a tap can land on: the caps (named by code), the board and the case */
  targets: Mesh[];
  board: Mesh;
  setColour: (colour: CaseColour) => void;
  setCapsLight: (on: boolean) => void;
  dispose: () => void;
}

/** From the layout's axes to the model's, whose middle is the middle of the keys */
const modelX = (x: number) => x - KEYS_WIDTH / 2;
const modelZ = (y: number) => y - KEYS_DEPTH / 2;
/** …and back, for a tap that landed on the board */
export const layoutPoint = (p: { x: number; z: number }) => ({ x: p.x + KEYS_WIDTH / 2, y: p.z + KEYS_DEPTH / 2 });

/** A cap standing on y = 0: a rounded box, narrower at the top */
const capGeometry = (w: number, d: number): BufferGeometry => {
  const geometry = new RoundedBoxGeometry(w, CAP_HEIGHT, d, 3, 0.09);
  const at = geometry.attributes.position, normal = geometry.attributes.normal;
  const n = new Vector3();
  for (let i = 0; i < at.count; i++) {
    const up = at.getY(i) / CAP_HEIGHT + 0.5;
    n.fromBufferAttribute(normal, i);
    // The sides now lean in, so they face a little upwards
    n.y += (Math.abs(n.x) + Math.abs(n.z)) * (TAPER / CAP_HEIGHT);
    n.normalize();
    normal.setXYZ(i, n.x, n.y, n.z);
    at.setXYZ(i, at.getX(i) * (1 - (up * TAPER * 2) / w), at.getY(i) + CAP_HEIGHT / 2, at.getZ(i) * (1 - (up * TAPER * 2) / d));
  }
  geometry.computeBoundingSphere();
  return geometry;
};

/** Traces a rounded rectangle, given on the layout's axes, onto a shape (whose y is the model's -z) */
const roundedRect = (path: Path, box: { x: number; y: number; w: number; d: number }, r: number) => {
  const left = modelX(box.x), right = left + box.w, top = -modelZ(box.y), bottom = top - box.d;
  path.moveTo(left + r, bottom);
  path.lineTo(right - r, bottom);
  path.quadraticCurveTo(right, bottom, right, bottom + r);
  path.lineTo(right, top - r);
  path.quadraticCurveTo(right, top, right - r, top);
  path.lineTo(left + r, top);
  path.quadraticCurveTo(left, top, left, top - r);
  path.lineTo(left, bottom + r);
  path.quadraticCurveTo(left, bottom, left + r, bottom);
};

// ---- The print on the keys: one picture holding every legend, white on
// clear, so the ink's colour comes from the material

const CELL = 128;
const SHEET_COLUMNS = 16;

const ARROWS: Record<string, number> = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3 };

/** The part of a cap its print covers, in key widths */
const printSize = (key: Key) => Math.min(key.h, 1) - TAPER * 2 - CRACK * 2;

const drawLegend = (c: CanvasRenderingContext2D, key: Key) => {
  const quarter = ARROWS[key.code];
  if (quarter !== undefined) {
    c.translate(CELL / 2, CELL / 2);
    c.rotate((quarter * Math.PI) / 2);
    c.beginPath();
    c.moveTo(0, -20);
    c.lineTo(18, 14);
    c.lineTo(-18, 14);
    c.fill();
    return;
  }
  const font = (size: number) => `500 ${size}px "Lucida Grande", "Lucida Sans Unicode", Helvetica, Arial, sans-serif`;
  c.textAlign = 'left';
  c.textBaseline = 'middle';
  if (key.legend.length === 2) {
    c.font = font(42);
    c.fillText(key.legend[0], 18, 44, CELL - 24);
    c.fillText(key.legend[1], 18, 96, CELL - 24);
  } else if (key.legend[0]?.length === 1) {
    c.font = font(66);
    c.fillText(key.legend[0], 20, 54);
  } else if (key.legend[0]) {
    // The function keys are shallow, so their print is a smaller square: bigger letters to match
    c.font = font(key.h < 1 ? 46 : 33);
    c.fillText(key.legend[0], 14, key.h < 1 ? CELL / 2 : CELL - 32, CELL - 16);
  }
};

const legendSheet = (keys: Key[]) => {
  const rows = Math.ceil(keys.length / SHEET_COLUMNS);
  const canvas = document.createElement('canvas');
  canvas.width = SHEET_COLUMNS * CELL;
  canvas.height = rows * CELL;
  const c = canvas.getContext('2d');
  if (c) {
    c.fillStyle = SCENE_COLOURS.lamp;
    keys.forEach((key, i) => {
      c.save();
      c.translate((i % SHEET_COLUMNS) * CELL, Math.floor(i / SHEET_COLUMNS) * CELL);
      drawLegend(c, key);
      c.restore();
    });
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  // Sharp when the keyboard is seen at a slant (three lowers it to what the card can do)
  texture.anisotropy = 8;
  /** A square of the sheet, lying flat */
  const geometry = (i: number, size: number) => {
    const plane = new PlaneGeometry(size, size);
    const uv = plane.attributes.uv;
    const column = i % SHEET_COLUMNS, row = Math.floor(i / SHEET_COLUMNS);
    for (let v = 0; v < uv.count; v++) uv.setXY(v, (column + uv.getX(v)) / SHEET_COLUMNS, 1 - (row + 1 - uv.getY(v)) / rows);
    return plane.rotateX(-Math.PI / 2);
  };
  return { texture, geometry };
};

// ---- The cord

/** Out of the back of the case, into the bundle from outside, round and in, then over the turns and away */
const coilPath = () => {
  const lying = GROUND + CORD;
  const points = [
    new Vector3(-5.2, 0.62, modelZ(CASE.y) + 0.25), new Vector3(-5.25, 0.5, modelZ(CASE.y) - 0.35), new Vector3(-5, lying + 0.1, modelZ(CASE.y) - 1.1)
  ];
  // Each turn lies just inside the one before. Squarer than an ellipse, as a wound cord is
  const steps = 28;
  const from = Math.PI;                      // the left end, where it comes in
  const flat = (v: number) => Math.sign(v) * Math.abs(v) ** 0.72;
  for (let i = 1; i <= TURNS * steps + steps / 4; i++) {
    const turn = i / steps, angle = from + turn * Math.PI * 2;
    const inset = turn * (CORD * 2 + 0.02);
    points.push(new Vector3(
      COIL.x + flat(Math.cos(angle)) * (COIL.wide - inset),
      lying,
      COIL.z - flat(Math.sin(angle)) * (COIL.deep - inset)
    ));
  }
  // Over the turns on the right, and down beyond them
  const right = COIL.x + COIL.wide;
  points.push(
    new Vector3(right - 1.9, lying + 0.14, COIL.z - 0.1), new Vector3(right - 0.9, lying + 0.32, COIL.z - 0.02),
    new Vector3(right + 0.3, lying + 0.2, COIL.z + 0.1), new Vector3(right + 1.2, lying + 0.04, COIL.z + 0.35)
  );
  return new CatmullRomCurve3(points, false, 'centripetal');
};

// ---- Putting it together

export const buildKeyboard = (): KeyboardModel => {
  const object = new Group();
  // The keyboard proper, which slopes; the cord lies flat beside it
  const deck = new Group();
  object.add(deck);
  const geometries = new Set<BufferGeometry>();
  const plastic = (roughness: number) => new MeshStandardMaterial({ roughness, metalness: 0 });
  const shell = plastic(0.42), keyCap = plastic(0.55), specialCap = plastic(0.55), boardFace = plastic(0.8);
  const light = plastic(0.3);
  // The case's colour, but never see-through: a see-through cord shows its own far side
  const cordFace = plastic(0.5);
  const metal = new MeshStandardMaterial({ color: SCENE_COLOURS.metal, roughness: 0.35, metalness: 0.4 });
  const rubber = new MeshStandardMaterial({ color: SCENE_COLOURS.rubber, roughness: 0.9 });

  const add = (geometry: BufferGeometry, material: Material, parent: Group = deck, shadows = true) => {
    geometries.add(geometry);
    const mesh = new Mesh(geometry, material);
    mesh.castShadow = shadows;
    mesh.receiveShadow = shadows;
    parent.add(mesh);
    return mesh;
  };

  // The case: a tray, and a lid with the two openings
  const caseMiddle = { x: modelX(CASE.x + CASE.w / 2), z: modelZ(CASE.y + CASE.d / 2) };
  const BEVEL = 0.1, SEAM = 0.36;
  /** The case's outline, in from its edge, and a slab of it from one height to another */
  const caseOutline = (inset: number) => {
    const shape = new Shape(), i = inset + BEVEL;
    roundedRect(shape, { x: CASE.x + i, y: CASE.y + i, w: CASE.w - i * 2, d: CASE.d - i * 2 }, 0.5);
    return shape;
  };
  const slab = (shape: Shape, bottom: number, top: number) => {
    const mesh = add(new ExtrudeGeometry(shape, {
      depth: top - bottom - BEVEL * 2, bevelEnabled: true, bevelSize: BEVEL, bevelThickness: BEVEL, bevelSegments: 4, curveSegments: 10
    }).rotateX(-Math.PI / 2), shell);
    mesh.position.y = bottom + BEVEL;
    return mesh;
  };
  const tray = slab(caseOutline(0.05), 0, SEAM + 0.1);
  const outline = caseOutline(0);
  for (const well of WELLS) {
    const hole = new Path();
    // The bevel eats into an opening, so it is cut that much wider
    roundedRect(hole, { x: well.x - BEVEL, y: well.y - BEVEL, w: well.w + BEVEL * 2, d: well.d + BEVEL * 2 }, 0.2);
    outline.holes.push(hole);
  }
  const lid = slab(outline, SEAM, CASE_TOP);

  // The board the keys stand on, just inside the case
  const board = add(new BoxGeometry(CASE.w - 0.5, BOARD_TOP - 0.2, CASE.d - 0.5), boardFace);
  board.position.set(caseMiddle.x, 0.2 + (BOARD_TOP - 0.2) / 2, caseMiddle.z);
  board.castShadow = false;

  // The keys. Caps of one size share their shape
  const keys = new Map<string, Group>();
  const caps: Mesh[] = [];
  const shapes = new Map<string, BufferGeometry>();
  const printed = KEYS.filter(k => k.legend.length > 0 || k.code in ARROWS);
  const sheet = legendSheet(printed);
  const print = new MeshStandardMaterial({ map: sheet.texture, transparent: true, depthWrite: false, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2 });
  for (const key of KEYS) {
    const w = key.w - CRACK * 2, d = key.h - CRACK * 2;
    const size = `${w.toFixed(3)}x${d.toFixed(3)}`;
    const shape = shapes.get(size) ?? capGeometry(w, d);
    shapes.set(size, shape);
    const moving = new Group();
    const cap = add(shape, key.special ? specialCap : keyCap, moving);
    cap.name = key.code;
    caps.push(cap);
    const i = printed.indexOf(key);
    if (i >= 0) {
      const side = printSize(key);
      const legend = add(sheet.geometry(i, side), print, moving, false);
      // Against the left of a wide key, as they were printed; an arrow or a square key fills its top
      legend.position.set(-w / 2 + TAPER + side / 2, CAP_HEIGHT + 0.004, 0);
    }
    const place = new Group();
    place.position.set(modelX(key.x + key.w / 2), BOARD_TOP + TRAVEL + 0.03, modelZ(key.y + key.h / 2));
    place.add(moving);
    deck.add(place);
    keys.set(key.code, moving);
  }

  // The caps lock light, at the back on the right
  const lamp = add(new RoundedBoxGeometry(0.42, 0.08, 0.14, 2, 0.04), light, deck, false);
  lamp.position.set(modelX(KEYS_WIDTH - 0.5), CASE_TOP, modelZ(-0.55));

  // Four rubber feet; the back two reach further down, which is the slope
  const foot = new CylinderGeometry(0.32, 0.32, 1, 20);
  for (const x of [1.2, KEYS_WIDTH - 1.2]) for (const y of [0, KEYS_DEPTH - 0.2]) {
    const mesh = add(foot, rubber);
    const z = modelZ(y);
    const length = -GROUND - z * SLOPE;
    mesh.scale.y = length + 0.05;
    mesh.position.set(modelX(x), 0.05 - mesh.scale.y / 2, z);
  }
  deck.rotation.x = SLOPE;

  // The cord: out of the back, round a neat bundle and off to one side, on
  // the table. It isn't on the deck, which slopes
  const cordPath = coilPath();
  const cord = add(new TubeGeometry(cordPath, 420, CORD, 10), cordFace, object);
  cord.receiveShadow = false;
  const tie = add(new RoundedBoxGeometry(0.3, 0.34, 1.12, 3, 0.1), rubber, object);
  tie.position.set(COIL.x, GROUND + 0.15, COIL.z - COIL.deep + 0.38);
  const plug = new Group();
  const body = add(new RoundedBoxGeometry(0.75, 0.3, 0.5, 3, 0.09), cordFace, plug);
  body.position.x = 0.3;
  const tip = add(new BoxGeometry(0.45, 0.16, 0.34), metal, plug);
  tip.position.x = 0.85;
  const end = cordPath.getPoint(1), heading = cordPath.getTangent(1);
  plug.position.copy(end);
  plug.rotation.y = Math.atan2(-heading.z, heading.x);
  object.add(plug);

  // Turned about its middle, not its underside
  object.position.y = -0.5;

  const setCapsLight = (on: boolean) => {
    light.color.set(on ? SCENE_COLOURS.lightOn : SCENE_COLOURS.lightOff);
    light.emissive.set(on ? SCENE_COLOURS.lightOn : SCENE_COLOURS.shadow);
  };
  setCapsLight(false);

  return {
    object,
    keys,
    targets: [...caps, board, lid, tray],
    board,
    setColour: (colour) => {
      shell.color.set(colour.shell);
      cordFace.color.set(colour.shell);
      shell.opacity = colour.opacity;
      const seeThrough = colour.opacity < 1;
      if (shell.transparent !== seeThrough) {
        shell.transparent = seeThrough;
        shell.needsUpdate = true;
      }
      // Light reaches the board through a see-through case
      for (const part of [tray, lid]) part.castShadow = !seeThrough;
      keyCap.color.set(colour.key);
      specialCap.color.set(colour.specialKey);
      print.color = new Color(colour.ink);
      boardFace.color.set(colour.board);
    },
    setCapsLight,
    dispose: () => {
      geometries.forEach(g => g.dispose());
      sheet.texture.dispose();
      for (const m of [shell, cordFace, keyCap, specialCap, boardFace, light, metal, rubber, print]) m.dispose();
    }
  };
};
