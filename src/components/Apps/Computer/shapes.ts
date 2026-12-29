// What the computer, the keyboard and the mouse are made with: skins
// stretched over slices, small canvases used as textures, and see-through
// plastic. Imported only by the parts scene.ts imports (it touches three).
import {
  BufferGeometry, CanvasTexture, Euler, Float32BufferAttribute, Matrix4, Mesh, Quaternion, SRGBColorSpace, Shape, Vector3, type Material,
  type MeshPhysicalMaterial, type Object3D
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { SCENE_COLOURS } from './palette';

/** A slice of a body from front to back: half its width, its top and bottom, and how square its corners are */
export interface Slice { z: number; half: number; top: number; bottom: number; square: number }

/** The slice at any depth, `t` from 0 at the front to 1 at the back, curving smoothly between those given */
export const sliceAt = (slices: Slice[], t: number): Slice => {
  const at = Math.min(slices.length - 1.0001, t * (slices.length - 1)), i = Math.floor(at), f = at - i;
  const [a, b, c, d] = [-1, 0, 1, 2].map(n => slices[Math.min(slices.length - 1, Math.max(0, i + n))]);
  const curve = (part: keyof Slice) =>
    0.5 * (2 * b[part] + (c[part] - a[part]) * f + (2 * a[part] - 5 * b[part] + 4 * c[part] - d[part]) * f * f + (3 * b[part] - a[part] - 3 * c[part] + d[part]) * f ** 3);
  return { z: curve('z'), half: Math.max(0.01, curve('half')), top: curve('top'), bottom: curve('bottom'), square: Math.max(2, curve('square')) };
};

/** The point of a slice seen in a direction from its middle, anticlockwise from its right side: between an ellipse and a rectangle */
export const roundSlice = (s: Slice, angle: number): [number, number] => {
  const x = Math.cos(angle), y = Math.sin(angle), out = (Math.abs(x) ** s.square + Math.abs(y) ** s.square) ** (-1 / s.square);
  return [x * out * s.half, (s.top + s.bottom) / 2 + (y * out * (s.top - s.bottom)) / 2];
};

/**
 * A skin over slices. `span` gives the angles it covers at each one (all the way round without it), and
 * `push` may move a point. A picture on it is laid by depth and height, so stripes run level
 */
export const loft = (
  slices: Slice[], rings: number, round: number,
  span: (s: Slice, t: number) => [number, number] = () => [0, Math.PI * 2],
  push: (x: number, y: number, z: number) => [number, number, number] = (x, y, z) => [x, y, z]
) => {
  const points: number[] = [], places: number[] = [], faces: number[] = [];
  for (let ring = 0; ring <= rings; ring++) {
    const slice = sliceAt(slices, ring / rings), [from, to] = span(slice, ring / rings);
    for (let i = 0; i <= round; i++) {
      const [x, y] = roundSlice(slice, from + ((to - from) * i) / round);
      const point = push(x, y, slice.z);
      points.push(...point);
      places.push(point[2], point[1]);
      if (ring === rings || i === round) continue;
      const a = ring * (round + 1) + i, b = a + round + 1;
      faces.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(points, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(places, 2));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  return geometry;
};

/** A piece of a skin, `off` its surface, with a picture laid over the whole of it: a label. From one depth to another (0 to 1), and one direction to another */
export const patch = (slices: Slice[], [near, back]: [number, number], [right, left]: [number, number], off: number) => {
  const STEPS = 12, points: number[] = [], places: number[] = [], faces: number[] = [];
  for (let row = 0; row <= STEPS; row++) for (let i = 0; i <= STEPS; i++) {
    const s = sliceAt(slices, near + ((back - near) * row) / STEPS);
    const [x, y] = roundSlice({ ...s, half: s.half + off, top: s.top + off, bottom: s.bottom - off }, right + ((left - right) * i) / STEPS);
    points.push(x, y, s.z - off);
    places.push(i / STEPS, row / STEPS);
    if (row === STEPS || i === STEPS) continue;
    const a = row * (STEPS + 1) + i, b = a + STEPS + 1;
    faces.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(points, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(places, 2));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  return geometry;
};

export type Place = [x: number, y: number, z: number];
export type Turn = [x: number, y: number, z: number];

/** Gathers still parts and joins all those of one material into one mesh: hundreds of parts, a couple of dozen draws */
export const createBatch = () => {
  const parts = new Map<Material, BufferGeometry[]>();
  const one = new Vector3(1, 1, 1);
  return {
    /** The batch takes the geometry over */
    put: (geometry: BufferGeometry, material: Material, at: Place = [0, 0, 0], turn: Turn = [0, 0, 0]) => {
      // All of them must have an index to be joined. Kept, not undone, as it is what lets the card work out a corner that several faces share only once
      if (!geometry.index) geometry.setIndex(Array.from({ length: geometry.attributes.position.count }, (_, i) => i));
      geometry.applyMatrix4(new Matrix4().compose(new Vector3(...at), new Quaternion().setFromEuler(new Euler(...turn)), one));
      parts.set(material, [...(parts.get(material) ?? []), geometry]);
    },
    /** Hands back what frees the lot */
    build: (parent: Object3D) => {
      const joined = [...parts].map(([material, list]) => {
        const geometry = mergeGeometries(list);
        list.forEach(g => g.dispose());
        const mesh = new Mesh(geometry, material);
        mesh.castShadow = mesh.receiveShadow = true;
        parent.add(mesh);
        return geometry;
      });
      parts.clear();
      return () => joined.forEach(g => g.dispose());
    }
  };
};

/** A circuit board: tracks that run straight and turn by 45°, their holes, and white outlines. The same every time for a `seed` */
export const drawCircuit = (c: CanvasRenderingContext2D, w: number, h: number, face: string, track: string, seed: number) => {
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const STEP = 16, snap = (v: number) => Math.round(v / STEP) * STEP;
  c.fillStyle = face;
  c.fillRect(0, 0, w, h);
  c.strokeStyle = track;
  c.lineJoin = 'round';
  const holes: [number, number][] = [];
  for (let n = 0; n < (w * h) / 3600; n++) {
    let x = snap(random() * w), y = snap(random() * h), way = Math.floor(random() * 4) * 2;
    c.lineWidth = random() < 0.15 ? 9 : 4;
    c.beginPath();
    c.moveTo(x, y);
    holes.push([x, y]);
    for (let leg = 0; leg < 4; leg++) {
      const far = (1 + Math.floor(random() * 6)) * STEP, angle = (way * Math.PI) / 4;
      x += Math.round(Math.cos(angle)) * far;
      y += Math.round(Math.sin(angle)) * far;
      c.lineTo(x, y);
      way += random() < 0.5 ? 1 : -1;
    }
    c.stroke();
    holes.push([x, y]);
  }
  for (const [x, y] of holes) {
    c.fillStyle = SCENE_COLOURS.gold;
    c.beginPath();
    c.arc(x, y, 5, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = SCENE_COLOURS.chip;
    c.beginPath();
    c.arc(x, y, 2, 0, Math.PI * 2);
    c.fill();
  }
  c.strokeStyle = SCENE_COLOURS.front;
  c.lineWidth = 2;
  for (let n = 0; n < (w * h) / 26000; n++) c.strokeRect(snap(random() * w), snap(random() * h), (2 + Math.floor(random() * 4)) * STEP, (1 + Math.floor(random() * 3)) * STEP);
};

/** A picture drawn on a small canvas */
export const drawn = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) => {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext('2d');
  if (c) draw(c);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
};

/** The sign on a power button, filling a canvas 128 square */
export const drawPowerSign = (c: CanvasRenderingContext2D) => {
  c.fillStyle = SCENE_COLOURS.front;
  c.fillRect(0, 0, 128, 128);
  c.strokeStyle = SCENE_COLOURS.inside;
  c.lineWidth = 9;
  c.lineCap = 'round';
  c.beginPath();
  c.arc(64, 67, 28, -Math.PI / 2 + 0.62, Math.PI * 1.5 - 0.62);
  c.moveTo(64, 30);
  c.lineTo(64, 60);
  c.stroke();
};

/** Apple's logo, 1.8 high about its middle: the bitten apple, and its leaf */
export const appleShapes = () => {
  const at = (x: number, y: number) => [(x - 50) * 0.018, (50 - y) * 0.018] as const;
  const draw = (from: [number, number], curves: [number, number, number, number, number, number][]) => {
    const shape = new Shape();
    shape.moveTo(...at(...from));
    for (const [ax, ay, bx, by, x, y] of curves) shape.bezierCurveTo(...at(ax, ay), ...at(bx, by), ...at(x, y));
    return shape;
  };
  return [
    draw([50, 28], [[58, 28, 63, 22, 74, 22], [82, 22, 89, 26, 93, 32], [76, 42, 79, 66, 96, 73], [91, 87, 82, 100, 72, 100], [64, 100, 60, 95, 51, 95],
      [42, 95, 38, 100, 30, 100], [16, 100, 5, 76, 5, 56], [5, 35, 18, 23, 31, 23], [40, 23, 44, 28, 50, 28]]),
    draw([50, 22], [[50, 10, 60, 1, 70, 0], [71, 11, 61, 21, 50, 22]])
  ];
};

/** See-through plastic: clear looked straight through, deeper and shinier where it curves away */
export const seeThrough = (material: MeshPhysicalMaterial, clear: number, solid: number) => {
  material.transparent = true;
  material.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', /* glsl */ `
float away = 1.0 - abs(dot(normal, normalize(vViewPosition)));
vec3 shine = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
diffuseColor.a = clamp(mix(${clear.toFixed(3)}, ${solid.toFixed(3)}, smoothstep(0.1, 0.95, away)) + max(shine.r, max(shine.g, shine.b)) * 0.8, 0.0, 1.0);
outgoingLight *= mix(1.1, 0.85, away * away);
#include <opaque_fragment>`);
  };
  material.customProgramCacheKey = () => `see-through ${clear} ${solid}`;
  return material;
};
