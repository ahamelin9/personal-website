// The country outside the room's windows, in 3D: round hills, a tree with a
// house in it, woods, a pond, a mill, a little pink castle and mountains, in
// whichever season it is. Modelled in clay.ts's clay. Only room.ts imports
// this (it touches three).
import {
  BoxGeometry, BufferAttribute, BufferGeometry, CircleGeometry, Color, ConeGeometry, CylinderGeometry, ExtrudeGeometry, Frustum, Group, Matrix4, Mesh,
  OctahedronGeometry, Path, PlaneGeometry, Points, Quaternion,
  ShaderMaterial, Shape, ShapeGeometry, SphereGeometry, TorusGeometry, Vector2, Vector3, type Camera, type WebGLRenderer
} from 'three';
import { SUN, THROUGH, buildSky, clayMaterial, createClay, createWeather, lump, setSky, type Clay, type Opening } from './clay';
import type { Sky } from './hours';
import { OUTSIDE as O, SEASON_COLOURS } from './palette';
import { createPassers, type Passer } from './passers';
import { dice } from './plants';
import type { Season } from './season';
import type { Place, Turn } from './shapes';

/** The middle of the house, and how far down the grass is round it */
const HOUSE = new Vector2(0, 20), GRASS = -46;
/** Round hills: where each is, how high, and how broad */
const HILLS: [x: number, z: number, high: number, broad: number][] = [
  [238, -390, 40, 84], [122, -138, 36, 44], [38, -245, 26, 62], [190, -255, 10, 55], [-60, -235, 30, 70], [-190, -130, 26, 70], [-245, 4, 34, 62], [-185, 150, 24, 60],
  [420, -260, 30, 90], [90, -430, 24, 90], [-330, -60, 26, 90], [-120, -400, 30, 100], [-330, 160, 26, 80]
];
const POND = { x: 74, z: -172, r: 24, y: -29 };
/** The tree with the house in it, the castle and the mill */
const TREE = new Vector2(122, -138), CASTLE = new Vector2(236, -390), MILL = new Vector2(-245, 4);
const smooth = (from: number, to: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - from) / (to - from)));
  return t * t * (3 - 2 * t);
};
/** How high the ground is */
const ground = (x: number, z: number) => {
  const far = Math.hypot(x - HOUSE.x, z - HOUSE.y);
  let y = GRASS + 30 * smooth(110, 430, far) + Math.sin(x * 0.045 + 1) * Math.sin(z * 0.05) * 2.4 * smooth(60, 140, far);
  for (const [hx, hz, high, broad] of HILLS) {
    const off = ((x - hx) ** 2 + (z - hz) ** 2) / broad ** 2;
    if (off < 7) y += high * Math.exp(-off);
  }
  const wet = smooth(POND.r * 1.7, POND.r * 0.8, Math.hypot(x - POND.x, z - POND.z));
  return y + (POND.y - 3 - y) * wet;
};
/** From the tree's door down past the pond, and off to the castle */
const PATH: Vector2[] = [[116, -124], [98, -128], [102, -152], [112, -190], [140, -235], [176, -280], [190, -330], [222, -366]].map(([x, z]) => new Vector2(x, z));
const fromPath = (x: number, z: number) => {
  let near = Infinity;
  for (let i = 1; i < PATH.length; i++) {
    const a = PATH[i - 1], b = PATH[i], dx = b.x - a.x, dz = b.y - a.y;
    const t = Math.min(1, Math.max(0, ((x - a.x) * dx + (z - a.y) * dz) / (dx * dx + dz * dz)));
    near = Math.min(near, Math.hypot(x - a.x - dx * t, z - a.y - dz * t));
  }
  return near;
};

/** A stick from one point to another */
const stick = (clay: Clay, ink: string, a: Vector3, b: Vector3, thick: number, thin = thick, round = 7) => {
  const way = b.clone().sub(a), long = way.length(), g = new CylinderGeometry(thin, thick, long, round, 1, true).translate(0, long / 2, 0);
  g.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), way.divideScalar(long)));
  clay.put(g, ink, a.toArray());
};
/** Branches that fork, down to twigs; hands back where they end */
const branches = (clay: Clay, from: Vector3, way: Vector3, long: number, thick: number, forks: number, random: ReturnType<typeof dice>): Vector3[] => {
  const to = from.clone().addScaledVector(way, long);
  stick(clay, O.bark, from, to, thick, thick * 0.66, forks > 2 ? 9 : 5);
  if (!forks) return [to];
  const ends: Vector3[] = [], turn = random(0, Math.PI * 2);
  for (let i = 0; i < 3; i++) {
    const round = turn + (i * Math.PI * 2) / 3 + random(-0.5, 0.5), lean = random(0.45, 0.85);
    const next = way.clone().add(new Vector3(Math.cos(round) * lean, random(-0.05, 0.25), Math.sin(round) * lean)).normalize();
    ends.push(...branches(clay, to, next, long * random(0.62, 0.8), thick * 0.6, forks - 1, random));
  }
  return ends;
};

/** What throws a soft shadow on the grass: a ball in the air */
type Shade = [x: number, y: number, z: number, r: number];

/** Hands back the lot, and the mill's sails apart, about their own middle, as they turn */
const buildLand = (season: Season) => {
  const clay = createClay(), sails = createClay(), k = SEASON_COLOURS[season], random = dice(4021), shades: Shade[] = [];
  const cold = season === 'winter', leaves = [k.leafA, k.leafB, k.leafC];
  const on = (x: number, z: number, lift = 0): Place => [x, ground(x, z) + lift, z];

  // ---- Trees
  const roundTree = (x: number, z: number, tall: number, ink: string, detail: number) => {
    const [, y] = on(x, z), foot = new Vector3(x, y - 1, z), r = tall * 0.3;
    if (cold) {
      branches(clay, foot, new Vector3(random(-0.08, 0.08), 1, random(-0.08, 0.08)).normalize(), tall * 0.36, tall * 0.045, 3, random);
      shades.push([x, y + tall * 0.62, z, r * 0.6]);
      return;
    }
    stick(clay, O.bark, foot, new Vector3(x, y + tall * 0.6, z), tall * 0.05, tall * 0.03);
    clay.put(lump(r, detail, 0.14, x), ink, [x, y + tall * 0.68, z], { dark: 0.5, size: [1, 1.05, 1] });
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + x, up = i % 2 ? 0.52 : 0.72;
      clay.put(lump(r * random(0.5, 0.66), detail, 0.16, i + z), ink, [x + Math.cos(a) * r * 0.72, y + tall * up, z + Math.sin(a) * r * 0.72], { dark: 0.45 });
    }
    shades.push([x, y + tall * 0.64, z, r * 1.25]);
  };
  const pine = (x: number, z: number, tall: number) => {
    const [, y] = on(x, z), turn = random(0, 6);
    stick(clay, O.barkDark, new Vector3(x, y - 1, z), new Vector3(x, y + tall * 0.3, z), tall * 0.035);
    for (let i = 0; i < 4; i++) {
      // Skirts with a wavy hem, each smaller than the one below
      const r = tall * (0.27 - i * 0.052), high = tall * (0.42 - i * 0.045), g = new ConeGeometry(r, high, 18, 3), p = g.attributes.position;
      for (let n = 0; n < p.count; n++) {
        const a = Math.atan2(p.getZ(n), p.getX(n)), low = 0.5 - p.getY(n) / high, out = 1 + 0.12 * low * Math.sin(a * 6 + i * 2);
        p.setXYZ(n, p.getX(n) * out, p.getY(n) - low * low * high * 0.12 * (1 + Math.sin(a * 6 + i * 2)), p.getZ(n) * out);
      }
      g.computeVertexNormals();
      clay.put(g, k.pine, [x, y + tall * (0.32 + i * 0.185), z], { dark: 0.45, turn: [0, turn + i, 0] });
    }
    shades.push([x, y + tall * 0.4, z, tall * 0.26]);
  };

  // ---- The tree with a house in it
  const [tx, ty, tz] = on(TREE.x, TREE.y), at = (x: number, y: number, z: number) => new Vector3(tx + x, ty + y, tz + z);
  const trunk = new CylinderGeometry(4.6, 7.4, 34, 28, 10, true), bark = trunk.attributes.position;
  for (let i = 0; i < bark.count; i++) {
    const a = Math.atan2(bark.getZ(i), bark.getX(i)), low = 0.5 - bark.getY(i) / 34, out = 1 + 0.09 * Math.sin(a * 7 + bark.getY(i) * 0.12) + 0.75 * low ** 7 * (1 + 0.5 * Math.sin(a * 5));
    bark.setXYZ(i, bark.getX(i) * out + Math.sin(low * 3) * 1.4, bark.getY(i), bark.getZ(i) * out);
  }
  trunk.computeVertexNormals();
  clay.put(trunk, O.bark, [tx, ty + 15.5, tz], { dark: 0.25 });
  const crown: [number, number, number, number][] = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.5, way = new Vector3(Math.cos(a) * 0.8, 0.62, Math.sin(a) * 0.8).normalize();
    for (const end of branches(clay, at(Math.cos(a) * 2.4, 28 + (i % 2) * 3, Math.sin(a) * 2.4), way, 13, 2.3, cold ? 3 : 1, random)) crown.push([...end.toArray(), 0]);
  }
  if (!cold) {
    // Clumps of leaves all round, but not in front of the house
    const front = (x: number, y: number, z: number, r: number) => Math.abs(x - tx + 2) < 10 + r * 0.6 && z - tz > 0 && y - ty < 58 && y - ty > 28 - r;
    const put = (x: number, y: number, z: number, r: number, detail: number, i: number) => {
      if (!front(x, y, z, r)) clay.put(lump(r, detail, 0.1, i), leaves[i % 7 === 0 ? 2 : i % 3 ? 0 : 1], [x, y, z], { dark: 0.42 });
    };
    crown.forEach(([x, y, z], i) => put(x, y + 3, z, random(6, 8.5), 3, i));
    for (let i = 0; i < 190; i++) {
      const a = random(0, Math.PI * 2), up = random(-0.4, 1), flat = Math.sqrt(1 - up * up * 0.9), r = random(2.6, 4.8);
      put(tx + Math.cos(a) * flat * 22, ty + 50 + up * 20, tz + Math.sin(a) * flat * 21, r, 2, i);
    }
    clay.put(lump(17, 3, 0.1, 4), k.leafA, [tx, ty + 57, tz - 7], { dark: 0.4 });
  }
  shades.push([tx, ty + 50, tz, cold ? 12 : 25]);
  // The house: planks, a deck on struts, a crooked roof and round windows
  const [hx, hy, hz] = [tx - 2, ty + 31, tz + 7];
  clay.put(new CylinderGeometry(13, 13, 1.1, 8), O.plankDark, [hx, hy - 0.5, hz], { turn: [0, Math.PI / 8, 0] });
  for (const side of [-1, 1]) stick(clay, O.plankDark, new Vector3(hx + side * 9, hy - 0.8, hz + 5), at(side * 3.4 - 1, 17, 4), 0.7);
  for (let i = 0; i < 13; i++) {
    const x = -7.2 + i * 1.2;
    for (const z of [-6, 6]) clay.put(new BoxGeometry(1.1, 12, 0.7), i % 3 ? O.plank : O.plankDark, [hx + x, hy + 6, hz + z], { dark: 0.2 });
    for (const x2 of [-7.6, 7.6]) if (i < 10) clay.put(new BoxGeometry(0.7, 12, 1.15), i % 4 ? O.plank : O.plankDark, [hx + x2, hy + 6, hz - 5.4 + i * 1.2], { dark: 0.2 });
  }
  const roof = new ConeGeometry(13.4, 13, 28, 14), tiles = roof.attributes.position;
  for (let i = 0; i < tiles.count; i++) {
    const low = 0.5 - tiles.getY(i) / 13;
    // Bent at the tip, flared at the eaves, and stepped like tiles
    const out = 0.72 + 0.28 * low + 0.05 * Math.abs(Math.sin(low * 22));
    tiles.setXYZ(i, tiles.getX(i) * out + (1 - low) ** 3 * 3.4, tiles.getY(i), tiles.getZ(i) * out);
  }
  roof.computeVertexNormals();
  clay.put(roof, (_, y) => new Color(Math.sin((y - hy) * 3.4) > -0.2 ? O.roof : O.roofDark), [hx, hy + 17.4, hz], { dark: 0.2 });
  clay.put(new BoxGeometry(2, 6, 2), O.stone, [hx - 5.4, hy + 18.5, hz - 1]);
  const pane = (x: number, y: number, z: number, r: number, yaw = 0) => {
    clay.put(new CircleGeometry(r, 24), O.glass, [x + Math.sin(yaw) * 0.2, y, z + Math.cos(yaw) * 0.2], { glow: 1, bare: true, turn: [0, yaw, 0] });
    clay.put(new TorusGeometry(r, r * 0.17, 8, 28), O.horn, [x + Math.sin(yaw) * 0.25, y, z + Math.cos(yaw) * 0.25], { turn: [0, yaw, 0] });
    for (const turn of [0, Math.PI / 2]) clay.put(new BoxGeometry(r * 2, r * 0.13, 0.2).rotateZ(turn), O.horn, [x + Math.sin(yaw) * 0.35, y, z + Math.cos(yaw) * 0.35], { turn: [0, yaw, 0] });
  };
  pane(hx - 4, hy + 6.6, hz + 6.4, 2.2);
  pane(hx - 8, hy + 6.6, hz, 2.2, -Math.PI / 2);
  clay.put(new BoxGeometry(4.2, 7.4, 0.5), O.door, [hx + 3.4, hy + 3.7, hz + 6.5]);
  clay.put(new CircleGeometry(2.1, 20, 0, Math.PI), O.door, [hx + 3.4, hy + 7.4, hz + 6.74], { bare: true });
  clay.put(new SphereGeometry(0.35, 8, 6), O.yellow, [hx + 2.1, hy + 3.7, hz + 6.9]);
  for (let i = 0; i < 9; i++) stick(clay, O.plank, new Vector3(hx - 11 + i * 2.75, hy, hz + 10.6 - Math.abs(i - 4) * 0.55), new Vector3(hx - 11 + i * 2.75, hy + 3.6, hz + 10.6 - Math.abs(i - 4) * 0.55), 0.28);
  for (const y of [2.2, 3.6]) for (const side of [-1, 1]) stick(clay, O.plank, new Vector3(hx + side * 11, hy + y, hz + 8.4), new Vector3(hx, hy + y, hz + 10.6), 0.26);
  // A ladder, and a door in the trunk
  for (const x of [-1.5, 1.5]) stick(clay, O.plank, at(-11 + x, -1, 19), new Vector3(hx - 7 + x, hy + 1, hz + 9), 0.35);
  for (let i = 1; i < 12; i++) {
    const p = at(-11, -1, 19).lerp(new Vector3(hx - 7, hy + 1, hz + 9), i / 12);
    stick(clay, O.plank, p.clone().setX(p.x - 1.5), p.clone().setX(p.x + 1.5), 0.28);
  }
  // Bulbs on a string along the deck
  for (let i = 0; i < 15; i++) {
    const t = i / 14, x = hx - 12 + t * 24;
    clay.put(new SphereGeometry(0.5, 8, 6), cold ? [O.red, O.yellow, O.blue, O.green, O.orange][i % 5] : O.lit, [x, hy - 1.6 - Math.abs(Math.sin(t * Math.PI * 3)) * 1.5, hz + 10.9 - Math.abs(i - 7) * 0.32], { glow: 0.8, bare: true });
  }

  // ---- Coloured lights, which winter has a great many of
  const BULBS = [O.red, O.yellow, O.blue, O.green, O.orange];
  const bulb = (where: Place, n: number, r = 0.42, into = clay) => into.put(new SphereGeometry(r, 7, 5), BULBS[n % 5], where, { glow: 0.8, bare: true });
  /** All round something, hanging in loops */
  const ring = ([x, y, z]: Place, out: number, count: number, r: number, drop: number) => {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      bulb([x + Math.cos(a) * out, y - Math.abs(Math.sin(a * 4)) * drop, z + Math.sin(a) * out], i, r);
    }
  };
  if (cold) {
    // On the tree's house: along the eaves, down its trunk, and in the branches
    ring([hx, hy + 11.4, hz], 12.4, 34, 0.42, 1);
    for (let i = 0; i < 54; i++) {
      const up = i / 54, a = i * 0.42, y = 2 + up * 26, out = 5.6 + 2.2 * (1 - up) ** 2 + 1.1 * (1 - up) ** 6 * 4;
      bulb([tx + Math.cos(a) * out, ty + y, tz + Math.sin(a) * out], i, 0.4);
    }
    crown.forEach(([x, y, z], i) => { if (i % 2) bulb([x, y - 0.4, z], i, 0.55); });
  }

  /** An arched window or door set in stone: its frame stands out from the wall, with a sill, and the panes sit back in it */
  const arch = ([x, y, z]: Place, yaw: number, wide: number, high: number, door = false) => {
    const outline = (w: number, h: number) => {
      const shape = new Shape(), top = h - w / 2;
      shape.moveTo(-w / 2, 0).lineTo(w / 2, 0).lineTo(w / 2, top).absarc(0, top, w / 2, 0, Math.PI, false).lineTo(-w / 2, 0);
      return shape;
    };
    const rim = wide * 0.2, stone = outline(wide + rim * 2, high + rim);
    stone.holes.push(new Path(outline(wide, high).getPoints(14)));
    const turn: Turn = [0, yaw, 0], out = (off: number, up = 0): Place => [x + Math.sin(yaw) * off, y + up, z + Math.cos(yaw) * off];
    clay.put(new ExtrudeGeometry(stone, { depth: wide * 0.42, bevelEnabled: false, curveSegments: 14 }), O.castleTwo, out(-wide * 0.12), { turn });
    clay.put(new ShapeGeometry(outline(wide, high), 14), door ? O.plankDark : O.glass, out(wide * 0.06), { turn, glow: door ? 0 : 1, bare: true });
    if (door) {
      for (let i = -2; i <= 2; i++) clay.put(new BoxGeometry(wide * 0.035, high * 0.72, 0.3), O.barkDark, [x + Math.cos(yaw) * i * wide * 0.17, y + high * 0.38, z - Math.sin(yaw) * i * wide * 0.17 + 0.5], { turn, bare: true });
      return;
    }
    clay.put(new BoxGeometry(wide * 0.1, high, wide * 0.12), O.castleTwo, out(wide * 0.1, high / 2), { turn, bare: true });
    clay.put(new BoxGeometry(wide, wide * 0.1, wide * 0.12), O.castleTwo, out(wide * 0.1, high * 0.52), { turn, bare: true });
    clay.put(new BoxGeometry(wide * 1.7, wide * 0.24, wide * 0.6), O.castleTwo, out(wide * 0.12, -wide * 0.1), { turn });
  };

  // ---- The castle on its hill
  const [cx, cy, cz] = on(CASTLE.x, CASTLE.y);
  const tower = (x: number, z: number, r: number, tall: number, wall: string, top: string) => {
    clay.put(new CylinderGeometry(r * 0.94, r, tall + 14, 24, 1), wall, [cx + x, cy + tall / 2 - 7, cz + z], { dark: 0.3 });
    clay.put(new TorusGeometry(r * 1.02, r * 0.16, 8, 28).rotateX(Math.PI / 2), O.castleTwo, [cx + x, cy + tall, cz + z]);
    const cone = new ConeGeometry(r * 1.32, r * 3.1, 26, 8), p = cone.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const low = 0.5 - p.getY(i) / (r * 3.1), out = 0.55 + 0.45 * low * low + 0.1;
      p.setXYZ(i, p.getX(i) * out, p.getY(i), p.getZ(i) * out);
    }
    cone.computeVertexNormals();
    clay.put(cone, top, [cx + x, cy + tall + r * 1.5, cz + z], { dark: 0.15 });
    clay.put(new SphereGeometry(r * 0.17, 10, 8), O.yellow, [cx + x, cy + tall + r * 3.15, cz + z]);
    // Windows in stone, round the side that faces the house
    const wide = r * 0.36, high = wide * 1.9, first = Math.max(9, tall * 0.36);
    for (let y = first; y < tall - high * 0.75; y += high * 2.1) for (const yaw of [-1.35, -0.54, 0.27])
      arch([cx + x + Math.sin(yaw) * r * 0.955, cy + y, cz + z + Math.cos(yaw) * r * 0.955], yaw, wide, high);
    if (cold) {
      ring([cx + x, cy + tall - r * 0.35, cz + z], r * 1.16, Math.round(r * 3.4), 0.55, r * 0.16);
      // Round and round the roof, as wide as that is there
      for (let i = 0; i < r * 4.5; i++) {
        const up = i / (r * 4.5), low = 1 - up, a = i * 0.62;
        const out = r * 1.36 * low * (0.65 + 0.45 * low * low);
        bulb([cx + x + Math.cos(a) * out, cy + tall - r * 0.05 + up * r * 2.95, cz + z + Math.sin(a) * out], i, 0.6);
      }
    }
  };
  tower(0, -8, 11, 50, O.castle, O.spire);
  tower(-19, -2, 7.5, 33, O.castleTwo, O.spireTwo);
  tower(20, -3, 7.5, 36, O.castleTwo, O.spireTwo);
  tower(-31, 8, 5.5, 20, O.castle, O.spire);
  tower(32, 8, 5.5, 22, O.castle, O.spire);
  clay.put(new BoxGeometry(62, 26, 5), O.castle, [cx, cy + 1, cz + 9], { dark: 0.3 });
  for (let i = 0; i < 11; i++) clay.put(new BoxGeometry(3.4, 3.4, 5.6), O.castleTwo, [cx - 28 + i * 5.6, cy + 15, cz + 9]);
  arch([cx, cy - 8, cz + 11.5], 0, 10, 16, true);
  for (const x of [-20, -11, 11, 20]) arch([cx + x, cy + 3, cz + 11.5], 0, 2.4, 5.4);
  if (cold) for (let i = 0; i < 66; i++) bulb([cx - 31 + i * 0.95, cy + 12.6 - Math.abs(Math.sin(i * 0.4)) * 2.2, cz + 12], i, 0.5);
  // A flag at the top of it, in the wind
  stick(clay, O.stone, new Vector3(cx, cy + 82, cz - 8), new Vector3(cx, cy + 95, cz - 8), 0.35);
  const flag = new PlaneGeometry(10, 5, 14, 2), cloth = flag.attributes.position;
  for (let i = 0; i < cloth.count; i++) {
    const x = cloth.getX(i) + 5;
    cloth.setXYZ(i, x, cloth.getY(i) * (1 - x / 12), Math.sin(x * 1.1) * 0.12 * x);
  }
  flag.computeVertexNormals();
  clay.put(flag, O.red, [cx, cy + 92, cz - 8], { bare: true });

  // ---- The mill, which is outside the other window
  const [mx, my, mz] = on(MILL.x, MILL.y), hub = new Vector3(mx + 9.6, my + 35, mz), middle = new Vector3();
  clay.put(new CylinderGeometry(7, 10.5, 36, 24, 1), O.castleTwo, [mx, my + 16, mz], { dark: 0.3 });
  clay.put(new SphereGeometry(7.6, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), O.roof, [mx, my + 33.6, mz], { size: [1, 1.25, 1] });
  stick(clay, O.plankDark, new Vector3(mx, my + 35, mz), hub, 0.9);
  for (let i = 0; i < 4; i++) {
    const a = 0.5 + (i * Math.PI) / 2, out = (r: number, side: number) => new Vector3(0, Math.sin(a) * r + Math.cos(a) * side, Math.cos(a) * r - Math.sin(a) * side);
    stick(sails, O.plankDark, middle, out(23, 0), 0.5);
    for (let r = 6; r < 23; r += 2.8) stick(sails, O.plankDark, out(r, 0), out(r, 4.6), 0.24, 0.24, 4);
    for (const side of [2.3, 4.6]) stick(sails, O.horn, out(6, side), out(22.4, side), 0.5, 0.5, 4);
  }
  for (const y of [9, 20]) pane(mx + 10.5 - (y + 2) * 0.0972, my + y, mz + 1, 1.9, Math.PI / 2);
  if (cold) {
    ring([mx, my + 33, mz], 7.7, 30, 0.42, 1.2);
    for (let i = 0; i < 96; i++) {
      const up = i / 96, a = i * 0.27;
      bulb([mx + Math.cos(a) * (10.5 - 3.5 * up + 0.3), my + 1 + up * 31, mz + Math.sin(a) * (10.5 - 3.5 * up + 0.3)], i, 0.42);
    }
    // They go round with the sails
    for (let arm = 0; arm < 4; arm++) for (let i = 0; i < 9; i++) {
      const a = 0.5 + (arm * Math.PI) / 2, r = 3 + i * 2.5;
      bulb([0.7, Math.sin(a) * r, Math.cos(a) * r], i + arm, 0.45, sails);
    }
  }
  shades.push([mx, my + 14, mz, 9], [mx, my + 28, mz, 8]);

  // ---- The woods, clear of everything else and of the view of the castle
  const taken: [number, number, number][] = [[TREE.x, TREE.y, 34], [CASTLE.x, CASTLE.y, 58], [MILL.x, MILL.y, 34], [POND.x, POND.z, 34], [96, -116, 16], [92, -160, 16]];
  for (let tries = 0, stood = 0; tries < 900 && stood < 125; tries++) {
    const a = random(-0.28, 3.75), far = 118 + 400 * random() ** 0.85, x = HOUSE.x + Math.cos(a) * far, z = HOUSE.y - Math.sin(a) * far, room = 13 + far * 0.03;
    if (x > -100 && z > -72) continue;
    if (taken.some(([ox, oz, r]) => Math.hypot(x - ox, z - oz) < r + room * 0.5) || fromPath(x, z) < 11) continue;
    // Between the window and the castle or the mill only what is low, or nothing
    if (far > 150 && Math.abs((x - 28) * 0.834 + (z + 37) * 0.552) < 24 && x > 60) continue;
    if (x < -90 && x > MILL.x && Math.abs(z - 22 - ((x + 68) / 177) * 18) < 24) continue;
    const tall = random(24, 40) * (far < 170 ? 0.8 : 1);
    if (random() < (cold ? 0.62 : 0.42)) pine(x, z, tall * 1.15);
    else roundTree(x, z, tall, leaves[Math.floor(random(0, 2.99))], far < 260 ? 2 : 1);
    taken.push([x, z, room * 0.6]);
    stood++;
  }

  // ---- What the season leaves lying about
  const near = (dx: number, dz: number, lift = 0) => on(TREE.x + dx, TREE.y + dz, lift);
  if (cold) {
    // A tree with lights and a star on it, below the castle
    const [px, py, pz] = near(-30, -22), tall = 27;
    pine(px, pz, tall);
    for (let i = 0; i < 70; i++) {
      const up = i / 70, a = i * 0.5, out = tall * 0.285 * (1 - up) + 0.5;
      bulb([px + Math.cos(a) * out, py + tall * (0.16 + up * 0.88), pz + Math.sin(a) * out], i, 0.46);
    }
    for (const turn of [0, Math.PI / 4]) clay.put(new OctahedronGeometry(1.7).scale(1, 1, 0.45), O.yellow, [px, py + tall * 1.12, pz], { turn: [0, -0.5, turn], glow: 1, bare: true });
    const man = near(-17, 14), ball = (y: number, r: number) => clay.put(new SphereGeometry(r, 24, 18), O.snow, [man[0], man[1] + y, man[2]], { dark: 0.2 });
    ball(3.4, 4.4);
    ball(9, 3.2);
    ball(13.4, 2.4);
    for (const side of [-1, 1]) clay.put(new SphereGeometry(0.36, 8, 6), O.black, [man[0] - 0.7 + side * 0.85, man[1] + 14, man[2] + 2.15]);
    clay.put(new ConeGeometry(0.42, 2.6, 10).rotateX(Math.PI / 2), O.orange, [man[0] - 0.9, man[1] + 13.3, man[2] + 3.4], { bare: true });
    for (const y of [8, 9.8]) clay.put(new SphereGeometry(0.36, 8, 6), O.black, [man[0] - 0.8, man[1] + y, man[2] + 3.1]);
    clay.put(new TorusGeometry(2.1, 0.62, 10, 26).rotateX(Math.PI / 2), O.red, [man[0], man[1] + 11.6, man[2]], { bare: true });
    clay.put(new BoxGeometry(1.2, 4, 0.5), O.red, [man[0] + 1.3, man[1] + 9.8, man[2] + 3], { bare: true, turn: [0.1, 0.3, 0.15] });
    clay.put(new CylinderGeometry(2.9, 2.9, 0.35, 22), O.black, [man[0], man[1] + 15.3, man[2]]);
    clay.put(new CylinderGeometry(1.9, 1.8, 3, 22), O.black, [man[0], man[1] + 16.8, man[2]]);
    for (const side of [-1, 1]) stick(clay, O.barkDark, new Vector3(man[0] + side * 2.6, man[1] + 9.4, man[2]), new Vector3(man[0] + side * 8, man[1] + 12.6, man[2] + 1), 0.3, 0.16);
  }
  if (season === 'autumn') {
    for (const [dx, dz, r] of [[-14, 3, 3.4], [-20, 0, 2.6], [-17, -6, 2], [13, 4, 3], [18, 0, 2.2]]) {
      const p = near(dx, dz, r * 0.62), g = new SphereGeometry(r, 40, 16), q = g.attributes.position;
      for (let i = 0; i < q.count; i++) {
        const out = 1 - 0.13 * Math.abs(Math.sin(Math.atan2(q.getZ(i), q.getX(i)) * 5));
        q.setXYZ(i, q.getX(i) * out, q.getY(i) * 0.78, q.getZ(i) * out);
      }
      g.computeVertexNormals();
      clay.put(g, O.orange, p, { dark: 0.35 });
      stick(clay, O.barkDark, new Vector3(p[0], p[1] + r * 0.65, p[2]), new Vector3(p[0] + 0.4, p[1] + r * 1.15, p[2]), r * 0.13);
    }
  }
  if (season === 'summer') {
    const p = near(-18, 15);
    stick(clay, O.horn, new Vector3(...p), new Vector3(p[0], p[1] + 16, p[2]), 0.35);
    for (let i = 0; i < 12; i++) clay.put(new ConeGeometry(9, 4.6, 3, 1, true, (i * Math.PI) / 6, Math.PI / 6), i % 2 ? O.red : O.eye, [p[0], p[1] + 15.4, p[2]]);
    clay.put(new BoxGeometry(5, 0.4, 13), O.blue, [p[0] + 1, p[1] + 1, p[2] + 1], { turn: [0.1, 0.4, 0] });
    shades.push([p[0], p[1] + 14, p[2], 8]);
  }
  if (!cold) {
    // Flowers in the grass, or fallen leaves
    const inks = season === 'autumn' ? leaves : season === 'spring' ? [O.eye, O.blush, O.yellow, O.lilac] : [O.yellow, O.eye, O.red, O.orange];
    for (let i = 0; i < 520; i++) {
      const a = random(0.1, 3.4), far = 85 + 220 * random(), x = HOUSE.x + Math.cos(a) * far, z = HOUSE.y - Math.sin(a) * far;
      if ((x > -90 && z > -60) || fromPath(x, z) < 6 || Math.hypot(x - POND.x, z - POND.z) < 27) continue;
      const r = random(0.5, 0.95);
      clay.put(lump(r, 1, 0.2, i), inks[i % inks.length], on(x, z, season === 'autumn' ? 0.2 : 1.1), { size: [1, season === 'autumn' ? 0.35 : 0.75, 1] });
    }
  }
  for (let i = 0; i < 26; i++) {
    const a = random(0.2, 3.3), far = random(95, 300), x = HOUSE.x + Math.cos(a) * far, z = HOUSE.y - Math.sin(a) * far;
    if ((x > -90 && z > -60) || fromPath(x, z) < 8) continue;
    clay.put(lump(random(1.8, 4), 2, 0.2, i), O.stone, on(x, z), { dark: 0.4, size: [1.2, 0.8, 1] });
  }
  // The pond, frozen in winter
  clay.put(new CircleGeometry(POND.r * 1.5, 48).rotateX(-Math.PI / 2), cold ? O.ice : O.water, [POND.x, POND.y, POND.z], { bare: true });

  // ---- The grass, in rings that widen with distance, shaded by what stands on it
  const ROUND = 330, RINGS = 124, FROM = -0.55, TO = 4.1, points: number[] = [], faces: number[] = [];
  for (let ring = 0; ring <= RINGS; ring++) {
    const far = 42 + 680 * (ring / RINGS) ** 1.7;
    for (let i = 0; i <= ROUND; i++) {
      const a = FROM + ((TO - FROM) * i) / ROUND, x = HOUSE.x + Math.cos(a) * far, z = HOUSE.y - Math.sin(a) * far;
      points.push(x, ground(x, z), z);
      if (ring === RINGS || i === ROUND) continue;
      const p = ring * (ROUND + 1) + i, q = p + ROUND + 1;
      faces.push(p, q, p + 1, q, q + 1, p + 1);
    }
  }
  const grass = new BufferGeometry();
  grass.setAttribute('position', new BufferAttribute(new Float32Array(points), 3));
  grass.setIndex(faces);
  grass.computeVertexNormals();
  const mixed = new Color(), [one, two, path, mud] = [k.grass, k.grassTwo, cold ? k.grassTwo : O.path, O.bounce].map(c => new Color(c));
  clay.put(grass, (x, _, z) => {
    const patch = 0.5 + 0.5 * Math.sin(x * 0.06 + Math.sin(z * 0.045) * 2) * Math.cos(z * 0.055 + 1);
    const c = mixed.copy(one).lerp(two, patch), trodden = smooth(6.5, 2.4, fromPath(x, z));
    if (trodden) c.lerp(path, trodden);
    if (!cold) c.lerp(mud, 0.35 * smooth(33, 27, Math.hypot(x - POND.x, z - POND.z)));
    return c;
  }, [0, 0, 0], { bare: cold });
  const lit = grass.attributes.extra as BufferAttribute, spot = grass.attributes.position;
  for (let i = 0; i < spot.count; i++) {
    const x = spot.getX(i), y = spot.getY(i), z = spot.getZ(i);
    let light = 1;
    for (const [bx, by, bz, r] of shades) {
      const dx = bx - x, dz = bz - z;
      if (Math.abs(dx) > 90 || Math.abs(dz) > 90) continue;
      const dy = by - y, along = dx * SUN.x + dy * SUN.y + dz * SUN.z;
      if (along > 0) light = Math.min(light, 1 - 0.72 * smooth(r * 1.2, r * 0.55, Math.sqrt(Math.max(0, dx * dx + dy * dy + dz * dz - along * along))));
    }
    lit.setX(i, light);
  }

  // ---- Mountains and clouds
  const rock = new Color(O.rock), rockDark = new Color(O.rockDark), snow = new Color(O.snow);
  [[-0.32, 780, 150, 170], [0.1, 830, 190, 180], [0.42, 760, 140, 150], [0.72, 860, 205, 190], [1.05, 800, 170, 190], [1.4, 850, 215, 200], [1.75, 780, 160, 170], [2.1, 850, 200, 200],
    [2.5, 790, 165, 180], [2.9, 860, 215, 200], [3.25, 790, 150, 170], [3.6, 850, 200, 200], [4, 800, 170, 180]].forEach(([a, far, high, r], n) => {
    const g = new ConeGeometry(r, high, 72, 22), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const round = Math.atan2(p.getZ(i), p.getX(i)), low = 0.5 - p.getY(i) / high;
      const ridge = Math.sin(round * 5 + n * 2 + low * 2) * 0.17 + Math.sin(round * 11 + n + low * 7) * 0.07 + Math.sin(round * 23 + n * 3) * 0.03;
      p.setXYZ(i, p.getX(i) * (1 + ridge), p.getY(i) + Math.sin(round * 7 + n) * high * 0.035 * low, p.getZ(i) * (1 + ridge));
    }
    g.computeVertexNormals();
    const line = GRASS + high * (cold ? 0.3 : 0.62);
    clay.put(g, (x, y, z, up) => {
      const edge = line + Math.sin(x * 0.09 + z * 0.07) * 9 + (up - 0.5) * 26;
      return y > edge ? snow : mixed.copy(rock).lerp(rockDark, 0.5 + 0.5 * Math.sin(y * 0.11 + x * 0.03));
    }, [HOUSE.x + Math.cos(a) * far, GRASS + high / 2 - 12, HOUSE.y - Math.sin(a) * far], { bare: true });
  });
  for (let i = 0; i < 17; i++) {
    const a = -0.3 + (i / 16) * 4.2 + random(-0.08, 0.08), far = random(560, 700), y = random(105, 205), s = random(0.8, 1.35);
    const white = new Color(O.cloud).multiplyScalar(1.3);
    for (const [dx, dy, r] of [[-34, -3, 14], [-18, 4, 20], [4, 10, 26], [25, 3, 19], [41, -4, 12], [-4, -2, 20]])
      clay.put(lump(r * s, 3, 0.07, i + dx), () => white, [HOUSE.x + Math.cos(a) * far + Math.sin(a) * dx * s, y + dy * s, HOUSE.y - Math.sin(a) * far + Math.cos(a) * dx * s], { dark: 0.22, bare: true });
  }
  return { land: clay.fire(), sails: sails.fire(), hub };
};

/** What drifts about in the air: how many, how big, how fast it falls and what colour */
const AIR: Record<Season, { count: number; size: number; fall: number; inks: string[]; glow: number }> = {
  winter: { count: 950, size: 0.75, fall: 9, inks: [O.snow], glow: 0 },
  spring: { count: 220, size: 0.9, fall: 5, inks: [SEASON_COLOURS.spring.leafA, SEASON_COLOURS.spring.leafB], glow: 0 },
  // Thistledown by day, fireflies whenever it isn't
  summer: { count: 130, size: 0.7, fall: 0.6, inks: [O.yellow], glow: 1 },
  autumn: { count: 210, size: 1.25, fall: 7, inks: [SEASON_COLOURS.autumn.leafA, SEASON_COLOURS.autumn.leafB, SEASON_COLOURS.autumn.leafC], glow: 0 }
};

export interface Outside {
  /** Before each picture: nothing is drawn when no window is in it. `hidden` hides it whatever is */
  lookFrom: (camera: Camera, hidden: boolean) => void;
  setSky: (sky: Sky) => void;
  setSeason: (season: Season, calm: boolean) => void;
  /** Sends somebody or something past the window; false if it is out already */
  send: (who: Passer, camera: Camera) => boolean;
  /** Moves everything out there on by dt, or, `still`, only what goes by; true while a season is changing or something is going by */
  step: (dt: number, still?: boolean) => boolean;
  /** Whether any of it is in the picture */
  showing: () => boolean;
  dispose: () => void;
}

/** How long one season takes to melt into the next, in seconds */
const CHANGING = 1.1;

export const buildOutside = (parent: Group, openings: Opening[], first: Season): Outside => {
  const weather = createWeather(openings), frustum = new Frustum(), matrix = new Matrix4();
  const build = (season: Season) => {
    const group = new Group(), come = { value: 1 }, material = clayMaterial(weather, come), { land: geometry, sails, hub } = buildLand(season), { count, size, fall, inks, glow } = AIR[season], random = dice(907);
    material.uniforms.haze = { value: new Color(SEASON_COLOURS[season].haze) };
    material.uniforms.snow = { value: season === 'winter' ? 1 : 0 };
    const land = new Mesh(geometry, material), mill = new Mesh(sails, material);
    mill.position.copy(hub);
    const freeSky = buildSky(group, weather, SEASON_COLOURS[season], come);
    const spots = new Float32Array(count * 3), tints = new Float32Array(count * 3), palette = inks.map(ink => new Color(ink));
    for (let i = 0; i < count; i++) {
      const side = random() < 0.32, deep = random(6, 190), wide = 22 + deep * 0.75;
      // In front of one window or the other
      spots.set(side ? [-70 - deep, random(0, 120), 22 + random(-wide, wide)] : [42 + deep * 0.35 + random(-wide, wide), random(0, 120), -40 - deep], i * 3);
      palette[i % palette.length].toArray(tints, i * 3);
    }
    const air = new BufferGeometry();
    air.setAttribute('position', new BufferAttribute(spots, 3));
    air.setAttribute('ink', new BufferAttribute(tints, 3));
    const flakes = new ShaderMaterial({
      uniforms: { ...weather, come, size: { value: size }, fall: { value: fall }, glow: { value: glow }, nightInk: { value: new Color(O.moon) } },
      vertexShader: /* glsl */ `
attribute vec3 ink;
uniform float time, size, fall, lines;
varying vec3 vInk, vWorld;
varying float vTurn;
void main() {
  vInk = ink;
  float own = fract(position.x * 7.31 + position.z * 3.17);
  vTurn = own * 6.28 + time * (own - 0.5) * 3.0;
  vWorld = position;
  vWorld.y = mod(position.y - time * fall * (0.7 + own * 0.6), 120.0) - 40.0;
  vWorld.x += sin(time * 0.9 + own * 40.0) * 2.2;
  vWorld.z += cos(time * 0.7 + own * 30.0) * 1.6;
  gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
  gl_PointSize = max(1.5, size * (0.6 + own * 0.8) * lines * projectionMatrix[1][1] / gl_Position.w);
}`,
      fragmentShader: /* glsl */ `
uniform float dusk, gold, lamps, glow;
uniform vec3 nightInk, goldSun;
varying vec3 vInk, vWorld;
varying float vTurn;
${THROUGH}
void main() {
  onlyThroughWindows(vWorld);
  vec2 p = gl_PointCoord - 0.5;
  // Leaves and petals turn over as they come down; snow is round either way
  p = mat2(cos(vTurn), -sin(vTurn), sin(vTurn), cos(vTurn)) * p;
  if (length(p * vec2(1.0, fall_shape())) > 0.5) discard;
  vec3 falling = mix(mix(vInk, vInk * mix(nightInk, vec3(1.0), 0.45) * 0.7, dusk), vInk * goldSun, gold * 0.7);
  gl_FragColor = vec4(glow > 0.0 ? mix(vec3(0.95), vInk * 1.3, lamps) : falling, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`.replace('void main()', `float fall_shape() { return ${season === 'spring' || season === 'autumn' ? '1.7' : '1.0'}; }\nvoid main()`)
    });
    const drift = new Points(air, flakes), eyes = new Vector2();
    drift.onBeforeRender = renderer => { weather.lines.value = (renderer as WebGLRenderer).getDrawingBufferSize(eyes).y / 2; };
    for (const thing of [land, mill, drift]) {
      thing.frustumCulled = false;
      // After the room, so that what its walls hide costs nothing
      thing.renderOrder = 1;
      group.add(thing);
    }
    land.renderOrder = 0.9;
    parent.add(group);
    return {
      season, come, mill,
      free: () => {
        group.removeFromParent();
        freeSky();
        for (const thing of [geometry, sails, material, air, flakes]) thing.dispose();
      }
    };
  };
  let land = build(first), leaving: typeof land | undefined;
  const hazeOf = (season: Season) => weather.haze.value.set(SEASON_COLOURS[season].haze);
  hazeOf(first);
  const passers = createPassers(parent, weather, openings);
  const windows = openings.map(({ middle, half, yaw }) => {
    const wide = new Vector3(half[0], 0, 0).applyAxisAngle(new Vector3(0, 1, 0), yaw);
    return [-1, 1].flatMap(x => [-1, 1].map(y => middle.clone().addScaledVector(wide, x).setY(middle.y + half[1] * y)));
  });
  return {
    lookFrom: (camera, hidden) => {
      frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      // Out of the picture only if every corner is on the wrong side of the same edge of it
      parent.visible = !hidden && windows.some(corners => frustum.planes.every(plane => corners.some(corner => plane.distanceToPoint(corner) > 0)));
    },
    setSky: sky => setSky(weather, sky),
    setSeason: (season, calm) => {
      if (season === land.season) return;
      leaving?.free();
      leaving = land;
      land = build(season);
      hazeOf(season);
      if (calm) {
        leaving.free();
        leaving = undefined;
      } else {
        land.come.value = 0;
        leaving.come.value = -1e-6;
      }
    },
    step: (dt, still) => {
      if (!still) weather.time.value += dt;
      const passing = passers.step(dt);
      land.mill.rotation.x = -weather.time.value * 0.45;
      if (!leaving) return passing;
      land.come.value = Math.min(1, land.come.value + dt / CHANGING);
      leaving.come.value = -land.come.value;
      if (land.come.value === 1) {
        leaving.free();
        leaving = undefined;
      }
      return true;
    },
    send: (who, camera) => passers.send(who, camera),
    showing: () => parent.visible,
    dispose: () => {
      passers.dispose();
      land.free();
      leaving?.free();
    }
  };
};
