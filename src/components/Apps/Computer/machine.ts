// The computer: a late-90s all-in-one. A white pinstriped front with the
// screen in it, over a clear chin with the speakers, disc tray and power
// button; behind, a white cap over a see-through tinted shell with its vents
// and handle, and a frosted belly. Its shape was measured off photos of the
// real ones. crt.ts is its glass and insides.ts what shows through it. Only
// scene.ts imports this (it touches three).
import {
  BackSide, BoxGeometry, BufferGeometry, CatmullRomCurve3, CylinderGeometry, ExtrudeGeometry, Float32BufferAttribute, Group, InstancedMesh, Material,
  MathUtils, Matrix4, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, Path, PlaneGeometry, Quaternion, RepeatWrapping, Shape, ShapeGeometry,
  SphereGeometry, Texture, TorusGeometry, TubeGeometry, Vector3
} from 'three';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { PICTURE, SPILL, glassGeometry, glassMaterial, tubeUniforms, type TubeUniforms } from './crt';
import { buildInsides } from './insides';
import { SCENE_COLOURS, type CaseColour } from './palette';
import { appleShapes, drawn, drawPowerSign, loft, roundSlice, seeThrough, sliceAt, type Place, type Slice } from './shapes';

const OPENING = { w: 15.3, h: 11.6 };
/** How far the bottom of the front stands off the table, and leans back: 15°, measured off a photo of a real one */
const LIFT = 2.2, LEAN = 0.27;
/** The front face, the line between the front proper and the clear chin, and how fast that line climbs along the sides */
const FACE = 0.4, CHIN = 3.7, CLIMB = 0.3;

export interface MachineModel {
  object: Group;
  /** What a tap can land on; the glass is named screen, the buttons power */
  targets: Mesh[];
  /** The glass with the picture on it: its middle and which way it faces */
  screen: Mesh;
  /** What the glass shows: how far on it is, whether you sit at it, and the room in it */
  tube: TubeUniforms;
  /** Where the keyboard plugs in, on its right side */
  socket: Vector3;
  /** …and where its power lead does, at the back of the same side */
  inlet: Vector3;
  setColour: (colour: CaseColour) => void;
  /** The light in the power button */
  setPower: (on: boolean) => void;
  dispose: () => void;
}

/** The body, measured off a photo from the side: a flat top, a slope down to a broad round nose, and a belly that rises to it */
const SLICES: Slice[] = [
  { z: 0, half: 10, top: 20, bottom: 0, square: 8.5 },
  { z: -3.3, half: 10.15, top: 20.6, bottom: 0.2, square: 7 },
  { z: -6.6, half: 10, top: 21, bottom: 0.5, square: 5.4 },
  { z: -10.4, half: 9.5, top: 20.9, bottom: 1, square: 4.2 },
  { z: -14, half: 8.6, top: 19.9, bottom: 2.1, square: 3.4 },
  { z: -17.4, half: 7.4, top: 18, bottom: 4, square: 3 },
  { z: -20.6, half: 5.5, top: 15.6, bottom: 6.7, square: 2.6 },
  { z: -22.5, half: 3.3, top: 13.4, bottom: 8.8, square: 2.3 },
  { z: -23.3, half: 0.05, top: 11.2, bottom: 11, square: 2 }
];
const TALL = SLICES[0].top;
/** The real one is no rounded box: it narrows towards the top, which is gently arched */
const warp = (x: number, y: number): [number, number] => {
  const up = Math.max(0, y / TALL), across = Math.min(1, Math.abs(x) / 10);
  return [x * (1 - 0.075 * up), y + 0.65 * (1 - across ** 2) * up ** 4];
};
/** The slice at a depth behind the front */
const sliceAtDepth = (back: number) => {
  let low = 0, high = 1;
  for (let i = 0; i < 24; i++) {
    const t = (low + high) / 2;
    if (sliceAt(SLICES, t).z > -back) low = t;
    else high = t;
  }
  return sliceAt(SLICES, low);
};
const curve = (part: number, square: number) => (1 - Math.min(1, Math.abs(part)) ** square) ** (1 / square);
/** A point on the top, so far across and so far back, a little off the skin */
const onTop = (x: number, back: number, off = 0): Place => {
  const s = sliceAtDepth(back), half = (s.top - s.bottom) / 2;
  return [...warp(x, s.top - half + half * curve(x / s.half, s.square) + off), s.z];
};
/** A point on the right side (or, for -1, the left), so far back and so high */
const onSide = (side: -1 | 1, back: number, up: number, off = 0): Place => {
  const s = sliceAtDepth(back), half = (s.top - s.bottom) / 2;
  return [...warp(side * (s.half * curve((up - s.top + half) / half, s.square) + off), up), s.z];
};

/** The direction, from the middle of a slice, of the seam between the tinted shell and the frosted belly */
const seamAngle = (s: Slice) => {
  const half = (s.top - s.bottom) / 2;
  const up = MathUtils.clamp((CHIN - s.z * CLIMB - s.top + half) / half, -0.97, 0.6);
  return Math.atan2(up, curve(up, s.square));
};
const shellSpan = (s: Slice): [number, number] => [seamAngle(s), Math.PI - seamAngle(s)];
const bellySpan = (s: Slice): [number, number] => [Math.PI - seamAngle(s), Math.PI * 2 + seamAngle(s)];

/** The dip the white handle crosses, low on the slope at the back: how far back, half its size, and how deep */
const DIP = { back: 18, wide: 3.7, long: 1.75, deep: 1.7 };
/** How steeply the top falls there */
const FALL = Math.atan2(sliceAtDepth(DIP.back - 1).top - sliceAtDepth(DIP.back + 1).top, 2);
const dipAt = (x: number, z: number) =>
  DIP.deep * MathUtils.smoothstep(Math.max(0, 1 - (x / DIP.wide) ** 2 - ((z + DIP.back) / DIP.long) ** 2), 0, 0.6);

/** An extruded shape's edges come out in flat steps: this rounds them off */
const smooth = (geometry: BufferGeometry) => {
  const rounded = toCreasedNormals(geometry, 0.5);
  geometry.dispose();
  return rounded;
};

/** Lays a picture straight onto a round thing from the front */
const layFlat = (geometry: BufferGeometry, r: number) => {
  const at = geometry.attributes.position, uv = geometry.attributes.uv;
  for (let i = 0; i < at.count; i++) uv.setXY(i, at.getX(i) / (r * 2) + 0.5, at.getY(i) / (r * 2) + 0.5);
};

/** `picture` is what the small desktop is drawn on */
export const buildMachine = (picture: Texture): MachineModel => {
  const object = new Group();
  const body = new Group();
  body.position.y = LIFT;
  body.rotation.x = -LEAN;
  object.add(body);

  const geometries = new Set<BufferGeometry>(), materials: Material[] = [];
  const keep = <M extends Material>(material: M) => {
    materials.push(material);
    return material;
  };
  const surface = (color: string, roughness: number, metalness = 0) => keep(new MeshStandardMaterial({ color, roughness, metalness }));
  const add = (geometry: BufferGeometry, material: Material, at: [number, number, number] = [0, 0, 0], shadows = true, parent = body) => {
    geometries.add(geometry);
    const mesh = new Mesh(geometry, material);
    mesh.position.set(...at);
    mesh.castShadow = mesh.receiveShadow = shadows;
    parent.add(mesh);
    return mesh;
  };
  /** Many of one small thing */
  const scatter = (geometry: BufferGeometry, material: Material, places: Matrix4[]) => {
    geometries.add(geometry);
    const many = new InstancedMesh(geometry, material, places.length);
    places.forEach((place, i) => many.setMatrixAt(i, place));
    many.raycast = () => {};
    body.add(many);
    return many;
  };

  // ---- Pinstripes, moulded in from top to bottom: a colour and a bump. The chin under them is smooth
  const FACE_WIDE = 22, STRIPES = 92;
  const ribbed = (h: number, smoothUpTo: number) => {
    const texture = drawn(2048, h, c => {
      c.fillStyle = SCENE_COLOURS.front;
      c.fillRect(0, 0, 2048, h);
      c.fillStyle = SCENE_COLOURS.pinstripe;
      for (let i = 0; i < STRIPES; i++) c.fillRect((i / STRIPES) * 2048, 0, 9, h * (1 - smoothUpTo));
    });
    texture.wrapS = texture.wrapT = RepeatWrapping;
    texture.repeat.set(1 / FACE_WIDE, 1 / FACE_WIDE);
    texture.offset.x = 0.5;
    return texture;
  };
  const stripes = ribbed(512, CHIN / FACE_WIDE), capStripes = ribbed(4, 0);
  const tube = tubeUniforms(picture);
  const front = keep(new MeshPhysicalMaterial({ map: stripes, bumpMap: stripes, bumpScale: 1.2, roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.14 }));
  const capFace = keep(new MeshPhysicalMaterial({ map: capStripes, bumpMap: capStripes, bumpScale: 1.2, roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.14 }));
  // The picture's light falls on the plastic round it
  front.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, { picture: tube.picture, size: tube.size, power: tube.power, full: tube.full });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPlace;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPlace = position + vec3(0.0, 0.0, -0.6);');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${SPILL.head}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${SPILL.light}`);
  };
  const white = surface(SCENE_COLOURS.front, 0.28), groove = surface(SCENE_COLOURS.groove, 0.6), dark = surface(SCENE_COLOURS.rubber, 0.7);
  const steel = surface(SCENE_COLOURS.steel, 0.3, 0.7);
  const accent = keep(new MeshPhysicalMaterial({ color: SCENE_COLOURS.frost, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08 }));
  const shell = keep(seeThrough(new MeshPhysicalMaterial({ color: SCENE_COLOURS.frost, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.03 }), 0.3, 0.92));
  const lining = keep(new MeshStandardMaterial({ color: SCENE_COLOURS.frost, roughness: 0.5, side: BackSide, transparent: true, opacity: 0.55 }));
  const frost = keep(seeThrough(new MeshPhysicalMaterial({ color: SCENE_COLOURS.frost, roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.2 }), 0.58, 0.95));
  const button = surface(SCENE_COLOURS.powerOff, 0.3), black = surface(SCENE_COLOURS.chip, 0.25);
  const edging = keep(new MeshPhysicalMaterial({ color: SCENE_COLOURS.frost, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.06, transparent: true, opacity: 0.6 }));
  const doorFace = keep(new MeshPhysicalMaterial({ color: SCENE_COLOURS.frost, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.1, transparent: true, opacity: 0.6 }));

  // ---- The body. The light comes through it, so the shell itself throws no shadow on what is inside
  const stopInsides = buildInsides(body);
  const bend = (x: number, y: number, z: number): Place => [...warp(x, y), z];
  const dipped = (x: number, y: number, z: number): Place => {
    const dip = y > 12 ? dipAt(x, z) : 0, [wx, wy] = warp(x, y);
    // Pushed in square to the slope
    return [wx, wy - dip * Math.cos(FALL), z + dip * Math.sin(FALL)];
  };
  // The far side is seen through the near one, so it needs less detail
  const far = add(loft(SLICES, 60, 100, shellSpan, dipped), lining, undefined, false);
  far.renderOrder = 1;
  /** Never drawn: what the pointer is tested against instead of the skins above, whose thousands of faces take too long */
  const solid = add(loft(SLICES, 16, 32, undefined, bend), lining, undefined, false);
  solid.visible = false;
  const belly = add(loft(SLICES, 100, 90, bellySpan, bend), frost);
  belly.renderOrder = 2;
  const shellSkin = add(loft(SLICES, 130, 190, shellSpan, dipped), shell, undefined, false);
  shellSkin.renderOrder = 3;
  /** Everything laid on the outside is drawn after the shell it lies on */
  const laid = <T extends { renderOrder: number }>(mesh: T, order = 4) => {
    mesh.renderOrder = order;
    return mesh;
  };
  const line = (points: Place[], thick: number, material: Material, closed = false) =>
    laid(add(new TubeGeometry(new CatmullRomCurve3(points.map(p => new Vector3(...p)), closed, 'centripetal'), points.length * 4, thick, 8, closed), material, undefined, false));
  /** A sheet laid on the skin: rows and columns, each 0 to 1, and where each point goes */
  const sheet = (rows: number, columns: number, at: (row: number, column: number) => Place, material: Material, flip = false) => {
    const points: number[] = [], places: number[] = [], faces: number[] = [];
    for (let row = 0; row <= rows; row++) for (let i = 0; i <= columns; i++) {
      const point = at(row / rows, i / columns);
      points.push(...point);
      places.push(point[0], point[2]);
      if (row === rows || i === columns) continue;
      const a = row * (columns + 1) + i, b = a + columns + 1;
      faces.push(...(flip ? [a, b, a + 1, b, b + 1, a + 1] : [a, a + 1, b, b, a + 1, b + 1]));
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(points, 3));
    geometry.setAttribute('uv', new Float32BufferAttribute(places, 2));
    geometry.setIndex(faces);
    geometry.computeVertexNormals();
    return laid(add(geometry, material, undefined, false));
  };

  // The white cap: the front's own plastic, running back over the top to a rounded end
  const CAP = { from: 0.02, to: 10.6, wide: 9.15 };
  const capHalf = (along: number) => CAP.wide * (1 - along ** 2.6) ** 0.5;
  const capAt = (along: number, across: number): Place => onTop(capHalf(along) * across, CAP.from + (CAP.to - CAP.from) * along, 0.16);
  sheet(60, 60, (row, i) => capAt(Math.sin((row * Math.PI) / 2), i * 2 - 1), capFace);
  line(Array.from({ length: 61 }, (_, i) => {
    const turn = (i / 60) * Math.PI;
    return capAt(Math.sin(turn) * 0.9999, turn < Math.PI / 2 ? 1 : -1);
  }), 0.05, groove);

  // Three slots for the heat, each a strip of little holes with a rim
  const slots: Matrix4[] = [];
  for (const [back, half] of [[11.9, 4.6], [13.35, 4.1], [14.8, 3.5]]) {
    const WIDE = 0.42;
    const ring = Array.from({ length: 48 }, (_, i): Place => {
      const turn = (i / 48) * Math.PI * 2, end = Math.sign(Math.cos(turn)) * (half - WIDE);
      return onTop(end + Math.cos(turn) * WIDE, back + Math.sin(turn) * WIDE, 0.05);
    });
    sheet(2, 24, (row, i) => onTop((i * 2 - 1) * (half - 0.15), back + (row - 0.5) * WIDE * 1.7, 0.02), accent);
    line(ring, 0.07, accent, true);
    for (const row of [-0.2, 0, 0.2]) for (let x = -half + 0.35 + Math.abs(row); x < half - 0.3; x += 0.27) {
      slots.push(new Matrix4().makeRotationX(-0.3).setPosition(...onTop(x + (row ? 0 : 0.135), back + row, 0.035)));
    }
  }
  laid(scatter(new CylinderGeometry(0.075, 0.075, 0.04, 10), dark, slots), 5);

  // The handle: a white ring round the dip, and a ribbed bar across it
  const ringAt = (turn: number, grow: number): Place => onTop(Math.cos(turn) * (DIP.wide + grow), DIP.back + Math.sin(turn) * (DIP.long + grow), 0.04);
  sheet(4, 96, (row, i) => {
    const [x, y, z] = ringAt(i * Math.PI * 2, row * 0.62 - 0.12), lift = Math.sin(row * Math.PI) * 0.12;
    return [x, y + lift, z];
  }, white, true);
  line(Array.from({ length: 64 }, (_, i) => ringAt((i / 64) * Math.PI * 2, 0.52)), 0.05, groove, true);
  const middle = onTop(0, DIP.back);
  const handle = laid(add(new RoundedBoxGeometry(DIP.wide * 2 - 0.1, 0.5, 1.25, 5, 0.22), white, [0, middle[1] - 0.16, middle[2]], false));
  handle.rotation.x = -FALL;
  const ribs: Matrix4[] = [];
  for (let i = -9; i <= 9; i++) ribs.push(new Matrix4().makeRotationX(-FALL).setPosition(i * 0.3, middle[1] - 0.16 + 0.25 * Math.cos(FALL), middle[2] - 0.25 * Math.sin(FALL)));
  laid(scatter(new RoundedBoxGeometry(0.07, 0.05, 0.95, 2, 0.02), groove, ribs), 5);

  // The shell's thick front edge, the clips along the seam, and the line where it meets the front
  const collar = SLICES[0];
  laid(add(loft([{ ...collar, z: -0.8, half: 10.08, top: collar.top + 0.09 }, { ...sliceAtDepth(1.9), half: 10.14, top: sliceAtDepth(1.9).top + 0.03 }], 2, 200,
    s => [seamAngle(s), Math.PI - seamAngle(s)], bend), edging, undefined, false));
  add(loft([{ ...collar, z: -0.5, half: collar.half + 0.13, top: collar.top + 0.13, bottom: collar.bottom - 0.13 }, { ...collar, z: -0.72, half: collar.half + 0.13, top: collar.top + 0.14, bottom: collar.bottom - 0.13 }], 2, 400, undefined, bend), groove, undefined, false);
  for (const side of [-1, 1] as const) {
    const seam = (back: number, up: number) => onSide(side, back, CHIN + back * CLIMB + up, 0.02);
    line(Array.from({ length: 40 }, (_, i) => seam(0.8 + i * 0.5, 0)), 0.045, groove);
    line([seam(10.6, 0.25), seam(10.6, 1), seam(10.7, 1.1), seam(11.2, 1.1), seam(11.3, 1), seam(11.3, 0.7), seam(11.4, 0.6), seam(14.3, 0.6), seam(14.4, 0.7), seam(14.4, 1), seam(14.5, 1.1), seam(15, 1.1), seam(15.1, 1), seam(15.1, 0.25)], 0.05, accent);
  }

  // ---- The front: a slab in the body's own outline, with the opening for the screen
  const BEVEL = 0.4;
  const plate = new Shape(), edge = { ...SLICES[0], half: SLICES[0].half - BEVEL + 0.1, top: SLICES[0].top - BEVEL + 0.1, bottom: BEVEL - 0.1 };
  for (let i = 0; i < 320; i++) {
    const [x, y] = warp(...roundSlice(edge, (i / 320) * Math.PI * 2));
    if (i) plate.lineTo(x, y);
    else plate.moveTo(x, y);
  }
  const hole = new Path(), hw = OPENING.w / 2 + BEVEL, hh = OPENING.h / 2 + BEVEL, r = 0.8;
  hole.moveTo(-hw + r, PICTURE.y - hh);
  hole.lineTo(hw - r, PICTURE.y - hh);
  hole.quadraticCurveTo(hw, PICTURE.y - hh, hw, PICTURE.y - hh + r);
  hole.lineTo(hw, PICTURE.y + hh - r);
  hole.quadraticCurveTo(hw, PICTURE.y + hh, hw - r, PICTURE.y + hh);
  hole.lineTo(-hw + r, PICTURE.y + hh);
  hole.quadraticCurveTo(-hw, PICTURE.y + hh, -hw, PICTURE.y + hh - r);
  hole.lineTo(-hw, PICTURE.y - hh + r);
  hole.quadraticCurveTo(-hw, PICTURE.y - hh, -hw + r, PICTURE.y - hh);
  plate.holes.push(hole);
  const face = add(smooth(new ExtrudeGeometry(plate, { depth: 0.6, bevelEnabled: true, bevelSize: BEVEL, bevelThickness: BEVEL, bevelSegments: 8, curveSegments: 10 })), front, [0, 0, -0.6]);
  // Or everything behind it would stand in its shade, and look flat
  face.castShadow = false;
  const dot = new CylinderGeometry(0.09, 0.09, 0.05, 16).rotateX(Math.PI / 2);
  add(dot, dark, [0, 19.3, FACE], false);

  // ---- The chin: a line across, two speakers in the corners, the disc tray and the power button
  add(new BoxGeometry(19.3, 0.06, 0.05), groove, [0, CHIN, FACE], false);
  add(new BoxGeometry(19.3, 0.04, 0.06), white, [0, CHIN - 0.055, FACE], false);
  const SPEAKER = { x: 7.75, y: 1.9, half: 1.62, high: 0.98 };
  /** The speakers' outline: a pill, flatter on top than a circle */
  const pill = (grow: number) => {
    const shape = new Shape(), s: Slice = { z: 0, half: SPEAKER.half + grow, top: SPEAKER.high + grow, bottom: -SPEAKER.high - grow, square: 3 };
    for (let i = 0; i < 72; i++) {
      const [x, y] = roundSlice(s, (i / 72) * Math.PI * 2);
      if (i) shape.lineTo(x, y);
      else shape.moveTo(x, y);
    }
    return shape;
  };
  const rim = smooth(new ExtrudeGeometry(pill(0), { depth: 0.02, bevelEnabled: true, bevelSize: 0.1, bevelThickness: 0.1, bevelSegments: 4 }));
  const cone = new ShapeGeometry(pill(-0.1));
  const mesh: Matrix4[] = [];
  for (const side of [-1, 1]) {
    const x = side * SPEAKER.x;
    add(rim, accent, [x, SPEAKER.y, FACE - 0.03], false);
    add(cone, dark, [x, SPEAKER.y, FACE + 0.094], false);
    // A fine grid of coloured threads over the dark. On the inner side: headphones on the right, the infrared window on the left
    const from = side > 0 ? -0.55 : -1.5, to = side > 0 ? 1.5 : 0.55;
    for (let dx = from; dx <= to; dx += 0.115) for (let dy = -0.86; dy <= 0.87; dy += 0.115) {
      if ((Math.abs(dx) / 1.5) ** 3 + (Math.abs(dy) / 0.88) ** 3 < 1) mesh.push(new Matrix4().makeTranslation(x + dx, SPEAKER.y + dy, FACE + 0.1));
    }
  }
  scatter(new BoxGeometry(0.075, 0.075, 0.03), accent, mesh);
  const inner = new CylinderGeometry(0.5, 0.5, 0.04, 32).rotateX(Math.PI / 2);
  add(inner, black, [-SPEAKER.x + 1.02, SPEAKER.y, FACE + 0.1], false).scale.set(0.72, 1.3, 1);
  const jack = new CylinderGeometry(0.15, 0.15, 0.06, 20).rotateX(Math.PI / 2), jackRim = new TorusGeometry(0.21, 0.06, 10, 28);
  add(inner, accent, [SPEAKER.x - 1.02, SPEAKER.y, FACE + 0.09], false).scale.set(0.78, 1.5, 1);
  for (const y of [-0.38, 0.38]) {
    add(jack, black, [SPEAKER.x - 1.02, SPEAKER.y + y, FACE + 0.11], false);
    add(jackRim, steel, [SPEAKER.x - 1.02, SPEAKER.y + y, FACE + 0.12], false);
  }
  add(new RoundedBoxGeometry(7.82, 1.26, 0.2, 3, 0.09), groove, [-0.1, 2.3, FACE - 0.07], false);
  add(new RoundedBoxGeometry(7.68, 1.12, 0.3, 4, 0.12), surface(SCENE_COLOURS.front, 0.25), [-0.1, 2.3, FACE], false);
  add(new RoundedBoxGeometry(6.9, 0.05, 0.06, 2, 0.02), groove, [-0.1, 2.68, FACE + 0.13], false);
  const tab = new CylinderGeometry(0.2, 0.2, 0.1, 32).rotateX(Math.PI / 2);
  add(tab, accent, [-0.1, 2.24, FACE + 0.13], false).scale.set(2.9, 1, 1);
  add(tab, black, [-0.1, 2.24, FACE + 0.15], false).scale.set(2, 0.42, 1);
  add(new CylinderGeometry(0.05, 0.05, 0.05, 12).rotateX(Math.PI / 2), black, [1.35, 2.24, FACE + 0.14], false);

  // The power button: a lit ring round it, and the sign everyone knows on it
  const lampRing = add(new TorusGeometry(0.4, 0.045, 12, 48), button, [4.85, 1.75, FACE + 0.02], false);
  const sign = drawn(128, 128, drawPowerSign);
  const signFace = keep(new MeshStandardMaterial({ map: sign, roughness: 0.3 }));
  const power = add(new SphereGeometry(0.36, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2), signFace, [4.85, 1.75, FACE - 0.02], false);
  power.scale.z = 0.42;
  layFlat(power.geometry, 0.36);
  power.name = lampRing.name = 'power';

  // Its name under the screen
  const nameplate = drawn(512, 128, c => {
    c.fillStyle = SCENE_COLOURS.inside;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = '104px Garamond, "Hoefler Text", "Times New Roman", serif';
    // The real one's letters are narrow
    c.scale(0.84, 1);
    c.fillText('iMac', 256 / 0.84, 68);
  });
  const nameFace = keep(new MeshStandardMaterial({ map: nameplate, transparent: true, depthWrite: false, roughness: 0.4 }));
  laid(add(new PlaneGeometry(3.4, 0.85), nameFace, [0, 4.72, FACE + 0.015], false));

  // The apple on the cap, in the case's colour, the right way up from in front
  const badge = onTop(0, 5), logo = new ExtrudeGeometry(appleShapes(), { depth: 0.02, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.05, bevelSegments: 3, curveSegments: 24 });
  const apple = laid(add(logo.rotateX(-Math.PI / 2), accent, [0, badge[1] + 0.2, badge[2]], false), 5);
  apple.rotation.x = Math.atan2(onTop(0, 6)[1] - onTop(0, 4)[1], 2);

  // ---- The screen
  const GLASS = -0.3;
  const glass = glassMaterial(tube);
  materials.push(glass);
  const screen = add(glassGeometry(OPENING.w + 0.9, OPENING.h + 0.9), glass, [0, PICTURE.y, GLASS], false);
  screen.name = 'screen';

  // ---- The foot that folds down at the front, and four clear rubber knobs
  const stand = add(new RoundedBoxGeometry(14.4, 0.34, 3.6, 4, 0.16), accent, [0, 0.86, -2.5], true, object);
  stand.rotation.x = 0.4;
  add(new RoundedBoxGeometry(12.6, 0.1, 2, 3, 0.04), groove, [0, 0.99, -2.55], false, object).rotation.x = 0.4;
  for (const x of [-1, 1]) for (const [y, z] of [[1.75, -0.9], [0.3, -10.5]]) {
    add(new CylinderGeometry(0.42, 0.34, 0.6, 24), frost, [x * 7.2 * (z < -5 ? 0.8 : 1), y, z], false, object);
  }

  // ---- The door over the sockets on its right side: frosted, with a round coloured hole the cords go in by
  const DOOR = { back: 11.2, up: 4.6, long: 2.7, high: 1.95 };
  const doorAt = (u: number, v: number, off: number) => {
    // A square with its corners rounded off
    const out = Math.max(1, (Math.abs(u) ** 7 + Math.abs(v) ** 7) ** (1 / 7));
    return onSide(1, DOOR.back + (u / out) * DOOR.long, DOOR.up + (u / out) * DOOR.long * CLIMB * 0.8 + (v / out) * DOOR.high, off);
  };
  sheet(24, 24, (row, i) => doorAt(row * 2 - 1, i * 2 - 1, 0.1), doorFace, true);
  line(Array.from({ length: 64 }, (_, i) => {
    const turn = (i / 64) * Math.PI * 2, big = Math.max(Math.abs(Math.cos(turn)), Math.abs(Math.sin(turn)));
    return doorAt(Math.cos(turn) / big, Math.sin(turn) / big, 0.08);
  }), 0.06, groove, true);
  const cordHole = doorAt(-0.1, 0.05, 0.1), beside = doorAt(0.1, 0.05, 0.1), above = doorAt(-0.1, 0.3, 0.1);
  const facing = new Vector3(...above).sub(new Vector3(...cordHole)).cross(new Vector3(...beside).sub(new Vector3(...cordHole))).normalize();
  if (facing.x < 0) facing.negate();
  const outwards = new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), facing);
  for (const [geometry, material, off] of [
    [new TorusGeometry(0.72, 0.13, 14, 48), accent, 0.02], [new CylinderGeometry(0.68, 0.68, 0.03, 40).rotateX(Math.PI / 2), black, 0.03]
  ] as [BufferGeometry, Material, number][]) {
    const part = laid(add(geometry, material, [cordHole[0] + facing.x * off, cordHole[1] + facing.y * off, cordHole[2] + facing.z * off], false), 5);
    part.quaternion.copy(outwards);
  }
  // Further back, the hollow the power lead goes in by
  const inlet = onSide(1, 18.2, 7.6), lead = laid(add(new SphereGeometry(1, 32, 20), dark, inlet, false), 5);
  lead.scale.set(0.24, 0.62, 0.95);
  lead.rotation.y = 0.5;
  line(Array.from({ length: 40 }, (_, i) => onSide(1, 18.2 + Math.cos((i / 40) * Math.PI * 2) * 0.95, 7.6 + Math.sin((i / 40) * Math.PI * 2) * 0.66, 0.03)), 0.08, white, true);

  object.updateMatrixWorld(true);
  return {
    object,
    targets: [screen, power, lampRing, face, solid, handle, stand],
    screen,
    tube,
    socket: new Vector3(...cordHole).addScaledVector(facing, 0.05).applyMatrix4(body.matrix),
    inlet: new Vector3(...inlet).applyMatrix4(body.matrix),
    setColour: colour => {
      for (const tinted of [shell, lining, accent, edging]) tinted.color.set(colour.tint);
    },
    setPower: on => {
      button.color.set(on ? SCENE_COLOURS.powerOn : SCENE_COLOURS.groove);
      button.emissive.set(on ? SCENE_COLOURS.lightOn : SCENE_COLOURS.shadow);
      button.emissiveIntensity = 0.75;
    },
    dispose: () => {
      stopInsides();
      geometries.forEach(g => g.dispose());
      body.children.filter(c => c instanceof InstancedMesh).forEach(c => c.dispose());
      for (const t of [stripes, capStripes, sign, nameplate]) t.dispose();
      materials.forEach(m => m.dispose());
    }
  };
};
