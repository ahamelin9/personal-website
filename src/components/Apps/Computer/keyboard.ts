// The keyboard, built from rounded boxes: the frosted case on its tinted
// underside, the ribbed strip along the back with the power button, the black
// keys with their print, and the feet. Its cord is desk.ts's. Only scene.ts
// and desk.ts import this (it touches three, which loads with the app).
import {
  BoxGeometry, BufferGeometry, CanvasTexture, CircleGeometry, CylinderGeometry, ExtrudeGeometry, Group, Material, Mesh, MeshPhysicalMaterial,
  MeshStandardMaterial, Path, PlaneGeometry, SRGBColorSpace, Shape, TorusGeometry, Vector3
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { KEYS_DEPTH, KEYS_WIDTH, isBlank, type Board, type Key } from './layout';
import { SCENE_COLOURS, type CaseColour } from './palette';
import { drawPowerSign, drawn, seeThrough } from './shapes';

/** How far a key goes down, and how tall its cap is */
export const TRAVEL = 0.2;
const CAP_HEIGHT = 0.44;
/** Half the crack between two caps */
const CRACK = 0.045;
/** How much narrower a cap is at the top, each side */
const TAPER = 0.11;
const taper = (key: Pick<Key, 'h'>) => (key.h < 1 ? 0.06 : TAPER);
/** Heights, from the underside of the case: the board the keys stand on, and the top of the case */
const BOARD_TOP = 0.42;
const CASE_TOP = 0.74;
/** It slopes up towards the back, on its feet */
const SLOPE = 0.075;
/** How high the middle of its underside is above the table */
const LIFT = 0.3;

export interface KeyboardModel {
  object: Group;
  /** The moving part of each key, by code; its y is 0 at rest and -TRAVEL when down */
  keys: Map<string, Group>;
  /** What a tap can land on: the caps (named by code), the board, the power button (named power) and the case */
  targets: Mesh[];
  board: Mesh;
  /** Where a cord plugs in at one end of the strip along the back: -1 for the left, 1 for the right */
  socket: (side: -1 | 1) => Vector3;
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
const capGeometry = (w: number, d: number, lean: number): BufferGeometry => {
  const geometry = new RoundedBoxGeometry(w, CAP_HEIGHT, d, 3, 0.07);
  const at = geometry.attributes.position, normal = geometry.attributes.normal;
  const n = new Vector3();
  for (let i = 0; i < at.count; i++) {
    const up = at.getY(i) / CAP_HEIGHT + 0.5;
    n.fromBufferAttribute(normal, i);
    // The sides now lean in, so they face a little upwards
    n.y += (Math.abs(n.x) + Math.abs(n.z)) * (lean / CAP_HEIGHT);
    // The top is a shallow dish for a finger, so the light runs across it
    if (n.y > 0.9) {
      n.x -= Math.sign(at.getX(i)) * 0.09;
      n.z -= Math.sign(at.getZ(i)) * 0.05;
    }
    n.normalize();
    normal.setXYZ(i, n.x, n.y, n.z);
    at.setXYZ(i, at.getX(i) * (1 - (up * lean * 2) / w), at.getY(i) + CAP_HEIGHT / 2, at.getZ(i) * (1 - (up * lean * 2) / d));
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
const printSize = (key: Key) => Math.min(key.h, 1) - taper(key) * 2 - CRACK * 2;

const drawLegend = (c: CanvasRenderingContext2D, key: Key) => {
  const quarter = ARROWS[key.code];
  if (quarter !== undefined) {
    c.translate(CELL / 2, CELL / 2);
    c.rotate((quarter * Math.PI) / 2);
    c.beginPath();
    // A line with a head, as they were: a plain triangle is lost at this size
    c.moveTo(0, -40);
    c.lineTo(26, -8);
    c.lineTo(7, -8);
    c.lineTo(7, 38);
    c.lineTo(-7, 38);
    c.lineTo(-7, -8);
    c.lineTo(-26, -8);
    c.fill();
    return;
  }
  const font = (size: number) => `italic 500 ${size}px "Lucida Grande", "Lucida Sans Unicode", Helvetica, Arial, sans-serif`;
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
    c.font = font(key.h < 1 ? 52 : 32);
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
    c.fillStyle = SCENE_COLOURS.ink;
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

// ---- Putting it together

export const buildKeyboard = ({ caps: allCaps, case: box, strip: back, wells, power: powerAt }: Board): KeyboardModel => {
  const object = new Group();
  // It slopes; the feet reach down from it to the table
  const deck = new Group();
  deck.rotation.x = SLOPE;
  deck.position.y = LIFT;
  object.add(deck);
  const geometries = new Set<BufferGeometry>();
  const material = (color: string, roughness: number, opacity = 1) =>
    new MeshStandardMaterial({ color, roughness, metalness: 0, transparent: opacity < 1, opacity });
  const frost = seeThrough(new MeshPhysicalMaterial({ color: SCENE_COLOURS.frost, roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.12 }), 0.5, 0.95);
  const tint = new MeshPhysicalMaterial({ color: SCENE_COLOURS.frost, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08 });
  const cap = material(SCENE_COLOURS.key, 0.46), boardFace = material(SCENE_COLOURS.board, 0.8);
  const white = material(SCENE_COLOURS.front, 0.4), rubber = material(SCENE_COLOURS.rubber, 0.9);
  const light = material(SCENE_COLOURS.lightOff, 0.3), groove = material(SCENE_COLOURS.groove, 0.6);

  const add = (geometry: BufferGeometry, surface: Material, parent: Group = deck, shadows = true) => {
    geometries.add(geometry);
    const mesh = new Mesh(geometry, surface);
    mesh.castShadow = shadows;
    mesh.receiveShadow = shadows;
    parent.add(mesh);
    return mesh;
  };

  // The case: a tinted tray, and a frosted lid with the two openings
  const BEVEL = 0.08, SEAM = 0.26;
  /** The case's outline, in from its edge, and a slab of it from one height to another */
  const outlineOf = (edge: { x: number; y: number; w: number; d: number }, inset: number, round: number) => {
    const shape = new Shape(), i = inset + BEVEL;
    roundedRect(shape, { x: edge.x + i, y: edge.y + i, w: edge.w - i * 2, d: edge.d - i * 2 }, round);
    return shape;
  };
  const slab = (shape: Shape, bottom: number, top: number, surface: Material) => {
    const mesh = add(new ExtrudeGeometry(shape, {
      depth: top - bottom - BEVEL * 2, bevelEnabled: true, bevelSize: BEVEL, bevelThickness: BEVEL, bevelSegments: 4, curveSegments: 10
    }).rotateX(-Math.PI / 2), surface);
    mesh.position.y = bottom + BEVEL;
    return mesh;
  };
  const tray = slab(outlineOf(box, 0.05, 0.4), 0, SEAM + 0.04, tint);
  const outline = outlineOf(box, 0, 0.45);
  for (const well of wells) {
    const hole = new Path();
    // The bevel eats into an opening, so it is cut that much wider
    roundedRect(hole, { x: well.x - BEVEL, y: well.y - BEVEL, w: well.w + BEVEL * 2, d: well.d + BEVEL * 2 }, 0.12);
    outline.holes.push(hole);
  }
  const lid = slab(outline, SEAM, CASE_TOP, frost);
  // Its light shows the tint under it, so it throws no shadow of its own on that
  lid.castShadow = false;

  // The board the keys stand on, just inside the case
  const caseMiddle = { x: modelX(box.x + box.w / 2), z: modelZ(box.y + box.d / 2) };
  const board = add(new BoxGeometry(box.w - 0.6, BOARD_TOP - 0.2, box.d - 0.6), boardFace);
  board.position.set(caseMiddle.x, 0.2 + (BOARD_TOP - 0.2) / 2, caseMiddle.z);
  board.castShadow = false;
  // Light under the frosted case where there are no keys: between the two sets, and along the front
  if (wells[1]) add(new BoxGeometry(0.46, 0.12, KEYS_DEPTH), white, deck, false).position.set(modelX((wells[0].x + wells[0].w + wells[1].x) / 2), BOARD_TOP + 0.05, modelZ(KEYS_DEPTH / 2));

  // The ribbed strip along the back, the bar behind it with a socket at each end, and the power button
  const strip = slab(outlineOf(back, 0, 0.15), 0.06, CASE_TOP - 0.06, frost);
  const stripUnder = slab(outlineOf(back, 0.12, 0.1), 0, 0.22, tint);
  const rib = new BoxGeometry(0.05, 0.03, 0.85);
  for (let x = back.x + 0.9; x < back.x + back.w - 0.8; x += 0.22) {
    if (Math.abs(x - powerAt.x) < 0.55) continue;
    add(rib, groove, deck, false).position.set(modelX(x), CASE_TOP - 0.055, modelZ(-0.98));
  }
  const barZ = modelZ(back.y) + 0.08, barY = CASE_TOP - 0.24;
  const bar = add(new CylinderGeometry(0.26, 0.26, back.w - 1.6, 20).rotateZ(Math.PI / 2), frost);
  bar.position.set(modelX(back.x + back.w / 2), barY, barZ);
  const barEnd = new CylinderGeometry(0.27, 0.27, 1.1, 20).rotateZ(Math.PI / 2);
  const endAt = (side: -1 | 1) => modelX(back.x + back.w / 2) + side * (back.w / 2 - 0.3);
  for (const side of [-1, 1] as const) add(barEnd, white).position.set(endAt(side), barY, barZ);
  const ring = add(new TorusGeometry(0.44, 0.07, 12, 40).rotateX(Math.PI / 2), groove);
  ring.position.set(modelX(powerAt.x), CASE_TOP, modelZ(powerAt.y));
  const power = add(new CylinderGeometry(0.38, 0.4, 0.16, 32), white);
  power.position.set(modelX(powerAt.x), CASE_TOP, modelZ(powerAt.y));
  power.name = ring.name = 'power';
  const sign = drawn(128, 128, drawPowerSign);
  const signFace = new MeshStandardMaterial({ map: sign, roughness: 0.35 });
  add(new CircleGeometry(0.35, 32).rotateX(-Math.PI / 2), signFace, deck, false).position.set(modelX(powerAt.x), CASE_TOP + 0.082, modelZ(powerAt.y));
  // A screw at each end of the strip, seen through it
  const screw = new CylinderGeometry(0.15, 0.15, 0.04, 20), slot = new BoxGeometry(0.2, 0.02, 0.04);
  for (const x of [back.x + 0.55, back.x + back.w - 0.55]) {
    add(screw, groove, deck, false).position.set(modelX(x), CASE_TOP - 0.05, modelZ(-0.98));
    add(slot, rubber, deck, false).position.set(modelX(x), CASE_TOP - 0.025, modelZ(-0.98));
  }

  // The keys. Caps of one size share their shape
  const keys = new Map<string, Group>();
  const caps: Mesh[] = [];
  const shapes = new Map<string, BufferGeometry>();
  const printed = allCaps.filter(k => k.legend.length > 0 || k.code in ARROWS);
  const sheet = legendSheet(printed);
  const print = new MeshStandardMaterial({ map: sheet.texture, transparent: true, depthWrite: false, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2 });
  for (const key of allCaps) {
    const w = key.w - CRACK * 2, d = key.h - CRACK * 2;
    const size = `${w.toFixed(3)}x${d.toFixed(3)}`;
    const shape = shapes.get(size) ?? capGeometry(w, d, taper(key));
    shapes.set(size, shape);
    const moving = new Group();
    const mesh = add(shape, cap, moving);
    if (!isBlank(key)) mesh.name = key.code;
    caps.push(mesh);
    const i = printed.indexOf(key);
    if (i >= 0) {
      const side = printSize(key);
      const legend = add(sheet.geometry(i, side), print, moving, false);
      // Against the left and the back of a big key, as they were printed; a square key's fills its top
      const left = key.code in ARROWS ? 0 : -w / 2 + taper(key) + side / 2;
      legend.position.set(left, CAP_HEIGHT + 0.004, -d / 2 + taper(key) + side / 2);
    }
    const place = new Group();
    place.position.set(modelX(key.x + key.w / 2), BOARD_TOP + TRAVEL + 0.03, modelZ(key.y + key.h / 2));
    place.add(moving);
    deck.add(place);
    if (!isBlank(key)) keys.set(key.code, moving);
  }
  // The little bars that fingers find F, J and 5 by
  const bump = new RoundedBoxGeometry(0.24, 0.05, 0.05, 2, 0.02);
  for (const code of ['KeyF', 'KeyJ', 'Numpad5']) if (keys.has(code)) add(bump, cap, keys.get(code), false).position.set(0, CAP_HEIGHT + 0.005, 0.26);

  // The caps lock light, in the corner of its key
  const lamp = add(new RoundedBoxGeometry(0.12, 0.05, 0.12, 2, 0.02), light, keys.get('CapsLock'), false);
  lamp.position.set(0.6, CAP_HEIGHT, -0.22);

  // Four rubber feet; the back two reach further down, which is the slope
  const foot = new CylinderGeometry(0.32, 0.32, 1, 20);
  for (const x of [1.2, box.x + box.w - 1.65]) for (const y of [0, KEYS_DEPTH - 0.2]) {
    const mesh = add(foot, rubber);
    const z = modelZ(y);
    mesh.scale.y = LIFT - z * SLOPE + 0.05;
    mesh.position.set(modelX(x), 0.05 - mesh.scale.y / 2, z);
  }

  const setCapsLight = (on: boolean) => {
    light.color.set(on ? SCENE_COLOURS.lightOn : SCENE_COLOURS.lightOff);
    light.emissive.set(on ? SCENE_COLOURS.lightOn : SCENE_COLOURS.shadow);
  };
  setCapsLight(false);
  object.updateMatrixWorld(true);

  return {
    object,
    keys,
    targets: [...caps, board, power, ring, lid, tray, strip, stripUnder, bar],
    board,
    socket: side => deck.localToWorld(new Vector3(endAt(side) + side * 0.5, barY, barZ)),
    setColour: colour => { tint.color.set(colour.tint); },
    setCapsLight,
    dispose: () => {
      geometries.forEach(g => g.dispose());
      sheet.texture.dispose();
      sign.dispose();
      for (const m of [frost, tint, cap, boardFace, white, rubber, light, groove, print, signFace]) m.dispose();
    }
  };
};
