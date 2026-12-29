// How the furniture in the room is made: wood cut and joined board by board,
// cushions with some give in them, books, soft shadows; and out of those the
// door, the bookcase and the sofa. Only room.ts imports this (it touches three).
import {
  BoxGeometry, BufferGeometry, CanvasTexture, CatmullRomCurve3, CylinderGeometry, DoubleSide, Float32BufferAttribute, Group, LatheGeometry, Material, type Mesh, MeshBasicMaterial,
  MeshLambertMaterial, MeshStandardMaterial, PlaneGeometry, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { AppId } from '../apps';
import { HOUSE } from './house';
import { ROOM_COLOURS as C, SCENE_COLOURS } from './palette';
import { dice } from './plants';
import { STRIPS, TITLES, basketwork, cloth, penumbra, spines, timber } from './roomArt';
import { createBatch, type Place, type Turn } from './shapes';

type Batch = ReturnType<typeof createBatch>;
type Axis = 0 | 1 | 2;

/** How wide a board one strip of the wood's picture covers, and how long: wider than any one board here */
const STRIP = { wide: 11.5, long: 46 };

/** The way each corner of a shape mostly faces */
const facing = (geometry: BufferGeometry, i: number): Axis => {
  const n = geometry.attributes.normal, way = [n.getX(i), n.getY(i), n.getZ(i)].map(Math.abs);
  return way.indexOf(Math.max(...way)) as Axis;
};

/** Lays a picture flat on every side of a shape, `size` across, whatever the shape's own size */
const wrapped = (geometry: BufferGeometry, size: number) => {
  const p = geometry.attributes.position, uv = geometry.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const at = [p.getX(i), p.getY(i), p.getZ(i)], [u, v] = [[2, 1], [0, 2], [0, 1]][facing(geometry, i)];
    uv.setXY(i, at[u] / size, at[v] / size);
  }
  return geometry;
};

/** A box with round edges that swells in the middle of its sides, as stuffing does; `swell` is how much along each axis */
const stuffed = ([w, h, d]: Place, round: number, swell: Place) => {
  const CORNER = 3, half = [w / 2, h / 2, d / 2], r = Math.min(round, ...half.map(v => v * 0.96));
  // Close together round the corners, and further apart between them
  const stops = half.map(v => {
    const flat = v - r, between = Math.max(1, Math.min(6, Math.round(flat / 2.4)));
    const corner = Array.from({ length: CORNER }, (_, i) => flat + r * Math.tan(((i + 1) / CORNER) * (Math.PI / 4)));
    return [...corner.map(c => -c).reverse(), ...Array.from({ length: between + 1 }, (_, i) => -flat + (2 * flat * i) / between), ...corner];
  });
  const [x, y, z] = stops.map(s => s.length - 1), g = new BoxGeometry(1, 1, 1, x, y, z), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const at = [p.getX(i), p.getY(i), p.getZ(i)].map((v, axis) => stops[axis][Math.round((v + 0.5) * (stops[axis].length - 1))]);
    const inner = at.map((v, axis) => Math.max(r - half[axis], Math.min(half[axis] - r, v))), out = at.map((v, axis) => v - inner[axis]), long = Math.hypot(...out);
    const on = inner.map((v, axis) => v + (out[axis] / long) * r), part = on.map((v, axis) => v / half[axis]);
    const [a, b, c] = on.map((v, axis) => v + swell[axis] * part[axis] * (1 - part[(axis + 1) % 3] ** 2) * (1 - part[(axis + 2) % 3] ** 2));
    p.setXYZ(i, a, b, c);
  }
  // A box's sides don't share corners, so on its own each would be shaded apart from the next
  const bare = new BufferGeometry().setAttribute('position', p.clone()).setIndex(g.index!.clone()), whole = mergeVertices(bare);
  whole.computeVertexNormals();
  const smooth = whole.attributes.normal, n = g.attributes.normal;
  for (let i = 0; i < g.index!.count; i++) {
    const from = whole.index!.getX(i);
    n.setXYZ(g.index!.getX(i), smooth.getX(from), smooth.getY(from), smooth.getZ(from));
  }
  bare.dispose();
  whole.dispose();
  return wrapped(g, 9);
};

/** The edge of a square cushion lying in x and y: its sides pull in between its corners */
const edgeOf = (size: number, u: number, v: number): [number, number] =>
  [u * (size / 2) * (1 - 0.08 * (1 - v * v) * u * u), v * (size / 2) * (1 - 0.08 * (1 - u * u) * v * v)];
/** A square cushion: two sheets sewn together at the edge */
const cushion = (size: number, thick: number) => {
  const N = 12, points: number[] = [], places: number[] = [], faces: number[] = [];
  for (const side of [1, -1]) {
    const first = points.length / 3;
    for (let row = 0; row <= N; row++) for (let col = 0; col <= N; col++) {
      const [u, v] = [col, row].map(i => Math.sin((i / N - 0.5) * Math.PI));
      points.push(...edgeOf(size, u, v), side * (thick / 2) * ((1 - u * u) * (1 - v * v)) ** 0.36);
      places.push((u + 1) / 2, (v + 1) / 2);
      if (row === N || col === N) continue;
      const a = first + row * (N + 1) + col, b = a + N + 1;
      faces.push(...(side > 0 ? [a, a + 1, b, b, a + 1, b + 1] : [a, b, a + 1, b, b + 1, a + 1]));
    }
  }
  const g = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(points, 3)).setAttribute('uv', new Float32BufferAttribute(places, 2)).setIndex(faces);
  g.computeVertexNormals();
  return g;
};
/** A cord sewn along a closed line */
const cord = (points: Vector3[], thick: number) => new TubeGeometry(new CatmullRomCurve3(points, true, 'centripetal'), points.length * 2, thick, 5, true);
/** Round the edge of a cushion, and round a rectangle with round corners, both lying in x and y */
const cushionCord = (size: number) => cord(Array.from({ length: 28 }, (_, i) => {
  const t = (i / 28) * 4, along = (t % 1) * 2 - 1, [u, v] = [[along, -1], [1, along], [-along, 1], [-1, -along]][Math.floor(t)];
  return new Vector3(...edgeOf(size, u, v), 0);
}), 0.24);
const cornered = (w: number, h: number, r: number, thick = 0.2) => cord([[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([x, y], corner) =>
  [0, 0.5, 1].map(t => {
    const a = (corner + t) * (Math.PI / 2);
    return new Vector3(x * (w / 2 - r) + Math.cos(a) * r, y * (h / 2 - r) + Math.sin(a) * r, 0);
  })), thick);

/** Books that open one of the site's apps, by their titles */
const OPENS: Partial<Record<string, AppId>> = { 'Field Notes': 'fieldguide', 'The Night Sky': 'nasa', Flight: 'planes', Jazz: 'music' };
export interface Volume { app: AppId; way: 1 | -1; mesh: Mesh; free: () => void; size: Place; middle: Place }

interface Paints {
  own: <T extends Material>(material: T) => T;
  keep: <T extends CanvasTexture>(texture: T) => T;
  brass: Material;
  white: Material;
  dark: Material;
}

export const createFurniture = ({ own, keep, brass, white, dark }: Paints) => {
  const cut = dice(907), sizes = dice(83);
  const deskWood = own(new MeshStandardMaterial({ map: keep(timber(C.maple, C.mapleDark, C.mapleLight, 11, 0.6)), roughness: 0.5 }));
  const oak = own(new MeshStandardMaterial({ map: keep(timber(C.rattan, C.rattanDark, C.maple, 17, 0.7)), roughness: 0.6 }));
  const woven = (ink: string, stripes?: string[]) => own(new MeshLambertMaterial({ map: keep(cloth(ink, stripes)) }));
  const linen = woven(C.linen), plain = (color: string) => own(new MeshLambertMaterial({ color }));
  const dimness = own(new MeshBasicMaterial({ map: keep(penumbra()), color: SCENE_COLOURS.shadow, transparent: true, depthWrite: false }));

  /** Cuts a piece out of the wood's picture: every one from a board of its own, and never across the edge of one */
  const grain = (geometry: BufferGeometry, along: Axis) => {
    const p = geometry.attributes.position, uv = geometry.attributes.uv, start = cut(), spare = cut(), board = Math.floor(cut(0, STRIPS - 0.01));
    const at = (i: number, axis: Axis) => p.getComponent(i, axis);
    const sides = Array.from({ length: p.count }, (_, i) => {
      const flat = facing(geometry, i), [u, v] = ([0, 1, 2] as Axis[]).filter(axis => axis !== flat);
      return flat === along ? [flat, u, v] : [flat, along, u === along ? v : u];
    });
    for (const side of [0, 1, 2]) {
      const mine = sides.flatMap(([flat], i) => (flat === side ? [i] : []));
      if (!mine.length) continue;
      const across = mine.map(i => at(i, sides[i][2] as Axis)), low = Math.min(...across), wide = (Math.max(...across) - low) / STRIP.wide;
      mine.forEach((i, n) => uv.setXY(i, start + at(i, sides[i][1] as Axis) / STRIP.long, (board + Math.max(0, 1 - wide) * spare + (across[n] - low) / STRIP.wide) / STRIPS));
    }
    return geometry;
  };
  /** One board, its grain running `along`. A side that is `joined` to the next board is cut square, not rounded off */
  const plank = (batch: Batch, w: number, h: number, d: number, at: Place, face: Material, along: Axis = 0, turn?: Turn, joined?: { axis: Axis; low: boolean; high: boolean }) => {
    const size: Place = [w, h, d], round = Math.min(0.3, h / 3, w / 3, d / 3);
    if (!joined) return batch.put(grain(new RoundedBoxGeometry(w, h, d, 2, round), along), face, at, turn);
    const { axis } = joined, half = size[axis] / 2, by = (+joined.high - +joined.low) * (round / 2);
    size[axis] += (+joined.low + +joined.high) * round;
    const g = new RoundedBoxGeometry(...size, 2, round), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setComponent(i, axis, Math.max(-half, Math.min(half, p.getComponent(i, axis) + by)));
    batch.put(grain(g, along), face, at, turn);
  };
  /** A wide piece: `count` boards glued edge to edge, side by side along `across` */
  const boarded = (batch: Batch, size: Place, at: Place, face: Material, along: Axis, across: Axis, count: number) => {
    const [w, h, d] = size.map((v, axis) => (axis === across ? v / count : v));
    for (let i = 0; i < count; i++) {
      const where: Place = [...at];
      where[across] += (size[across] / count) * (i - (count - 1) / 2);
      plank(batch, w, h, d, where, face, along, undefined, { axis: across, low: i > 0, high: i < count - 1 });
    }
  };

  /** Soft dark laid just off a surface: `w` by `h` with its blur, which is `soft` wide, and `deep` (0 to 1) in the middle */
  const shade = (batch: Batch, w: number, h: number, soft: number, deep: number, at: Place, turn?: Turn) => {
    const g = new PlaneGeometry(1, 1, 3, 3), p = g.attributes.position, uv = g.attributes.uv, blur = Math.min(soft, w / 2, h / 2);
    // Where in the picture's edge it is as dark as that, which the whole of the middle is
    const level = (0.5 - Math.sin(Math.asin(1 - 2 * Math.sqrt(deep)) / 3)) / 2;
    const place = (size: number, i: number) => [[-size / 2, 0], [blur - size / 2, level], [size / 2 - blur, level], [size / 2, 0]][i];
    for (let i = 0; i < p.count; i++) {
      const [x, u] = place(w, i % 4), [y, v] = place(h, 3 - Math.floor(i / 4));
      p.setXY(i, x, y);
      uv.setXY(i, u, v);
    }
    batch.put(g, dimness, at, turn);
  };
  let laid = 0;
  /** What stands on the floor darkens it */
  const grounded = (batch: Batch, x: number, z: number, w: number, d: number, deep = 0.5, soft = 13) =>
    shade(batch, w, d, soft, deep, [x, HOUSE.floor + 0.2 + laid++ * 0.01, z], [-Math.PI / 2, 0, 0]);

  // ---- Books. Each is all one material, its cover and paper from flat parts of the picture its back is on
  const INKS = [C.rust, C.teal, C.mustard, C.linen, C.plum, C.olive], covers = INKS.map(plain), backs = own(new MeshLambertMaterial({ map: keep(spines(INKS)) }));
  const COLUMNS = TITLES.length + 1, tinted = (g: BufferGeometry, column: number) => {
    for (let i = 0, uv = g.attributes.uv; i < uv.count; i++) uv.setXY(i, (column + 0.5) / COLUMNS, 0.785);
    return g;
  };
  /** In the order they are put on the shelves, so that all of those that open something are on both */
  const ORDER = ['Field Notes', 'Trees', 'The Night Sky', 'Maps', 'The Sea', 'Tea', 'Flight', 'Color', 'Hills', 'Jazz', 'Rivers',
    'Birds', 'Field Notes', 'Clay', 'The Night Sky', 'Weaving', 'Flight', 'Bread', 'Jazz', 'Trees', 'Light', 'Gardens', 'The Sea', 'Tea', 'Piano', 'Color', 'Birds'];
  let book = 0;
  /** Those that open something, apart from the rest so that they can slide out. Whoever builds the shelf takes them from here */
  const volumes: Volume[] = [];
  /** One book, standing on its foot at a point, its spine to the room; `way` is 1 if that is towards z, and `lean` tips it over */
  const putBook = (shelf: Batch, at: Place, thick: number, high: number, deep: number, way: 1 | -1, lean = 0) => {
    const title = ORDER[book++ % ORDER.length], n = TITLES.indexOf(title), turn: Turn = [0, way > 0 ? 0 : Math.PI, lean], app = OPENS[title], batch = app ? createBatch() : shelf;
    const spine = new PlaneGeometry(thick, high, 4, 1), p = spine.attributes.position, uv = spine.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      p.setZ(i, 0.2 * (1 - ((2 * p.getX(i)) / thick) ** 2));
      uv.setX(i, (n + 0.04 + uv.getX(i) * 0.92) / COLUMNS);
    }
    spine.computeVertexNormals();
    batch.put(spine.translate(thick / 2, high / 2, 0), backs, at, turn);
    for (const x of [0.07, thick - 0.07]) batch.put(tinted(new BoxGeometry(0.14, high, deep).translate(x, high / 2, -deep / 2), n), backs, at, turn);
    batch.put(tinted(new BoxGeometry(thick - 0.2, high - 0.45, deep - 0.3).translate(thick / 2, high / 2, -deep / 2 + 0.1), TITLES.length), backs, at, turn);
    if (!app) return;
    const alone = new Group(), free = batch.build(alone);
    volumes.push({ app, way, mesh: alone.children[0] as Mesh, free, size: [thick, high, deep], middle: [at[0] + (way * thick) / 2, at[1] + high / 2, at[2] - (way * deep) / 2] });
  };
  /** A row of them, from a point along x, the last one leaning on the rest. `front` is where their spines are */
  const shelve = (batch: Batch, [x, y, front]: Place, count: number, way: 1 | -1, tallest = 11.5) => {
    let along = 0;
    for (let i = 0; i < count; i++) {
      const thick = sizes(1.1, 2.3), high = sizes(tallest * 0.72, tallest), deep = sizes(6, 7), last = i === count - 1;
      if (last) putBook(batch, [x + way * (along + high * Math.sin(0.2) + 0.1), y + 0.02, front], thick, high, deep, way, 0.2);
      else putBook(batch, [x + way * along, y, front - way * sizes(0, 0.5)], thick, high, deep, way);
      along += thick + 0.05;
    }
  };

  /** A panelled oak door, `x` the middle of it, on the wall behind the visitor */
  const addDoor = (batch: Batch, x: number) => {
    const { floor, front } = HOUSE, W = 40, H = 106, STILE = 6, mid = (low: number, high: number) => floor + (low + high) / 2;
    // What it hangs in, which stands out further than it does
    for (const side of [-1, 1]) {
      batch.put(new RoundedBoxGeometry(4, H + 1, 2.4, 2, 0.4), white, [x + side * (W / 2 + 2.05), mid(0, H + 1), front - 1.2]);
      batch.put(new BoxGeometry(4.6, 7, 3), white, [x + side * (W / 2 + 2.35), floor + 3.5, front - 1.5]);
    }
    batch.put(new RoundedBoxGeometry(W + 9, 4.4, 2.8, 2, 0.4), white, [x, floor + H + 2.6, front - 1.4]);
    batch.put(new BoxGeometry(W + 1, H + 1, 0.2), dark, [x, mid(0, H + 1), front - 0.1]);
    // Two uprights the whole height, rails between them, a short upright between those, and a panel in every gap
    const rail = (low: number, high: number) => plank(batch, W - STILE * 2, high - low, 1.5, [x, mid(low, high), front - 1.15], oak, 0);
    for (const side of [-1, 1]) plank(batch, STILE, H - 0.6, 1.6, [x + side * (W / 2 - STILE / 2 - 0.2), mid(0.3, H - 0.3), front - 1.15], oak, 1);
    rail(0.3, 11);
    rail(41, 49);
    rail(H - 7, H - 0.3);
    for (const [low, high] of [[11, 41], [49, H - 7]]) {
      plank(batch, 5, high - low, 1.5, [x, mid(low, high), front - 1.15], oak, 1);
      for (const side of [-1, 1]) {
        const at = x + side * 8.25, wide = 11.5, tall = high - low;
        plank(batch, wide, tall, 0.5, [at, mid(low, high), front - 0.6], oak, 1);
        // The panel's middle stands proud, with a dark line round it where it sits in the frame
        shade(batch, wide, tall, 1.3, 0.34, [at, mid(low, high), front - 0.9], [0, Math.PI, 0]);
        batch.put(grain(new RoundedBoxGeometry(wide - 2.6, tall - 2.6, 0.9, 2, 0.4), 1), oak, [at, mid(low, high), front - 1.05]);
      }
    }
    const hand = x - W / 2 + 3.2, face = front - 1.95;
    batch.put(new RoundedBoxGeometry(2.6, 9.5, 0.3, 2, 0.14), brass, [hand, floor + 47, face - 0.1]);
    batch.put(new CylinderGeometry(0.5, 0.7, 2, 14).rotateX(Math.PI / 2), brass, [hand, floor + 48.6, face - 1.2]);
    batch.put(new SphereGeometry(1.45, 20, 14).scale(1, 1, 0.78), brass, [hand, floor + 48.6, face - 2.7]);
    batch.put(new CylinderGeometry(0.3, 0.3, 0.1, 12).rotateX(Math.PI / 2), dark, [hand, floor + 44.8, face - 0.28]);
    batch.put(new BoxGeometry(0.26, 0.9, 0.1), dark, [hand, floor + 44.3, face - 0.28]);
    for (const y of [12, 53, 94]) batch.put(new CylinderGeometry(0.45, 0.45, 6, 12), brass, [x + W / 2 + 0.1, floor + y, front - 2.1]);
  };

  /** A low bookcase on legs against the wall behind the visitor: records, a basket and books. Hands back its top */
  const addBookcase = (batch: Batch, { x, long, high, deep }: { x: number; long: number; high: number; deep: number }) => {
    const { floor, front } = HOUSE, z = front - deep / 2 - 0.3, FOOT = 4.4, SIDE = 1.4, SHELF = floor + FOOT + 18.2, base = floor + FOOT + SIDE, top = floor + high;
    boarded(batch, [long + 1.4, SIDE, deep + 0.7], [x, top - SIDE / 2, z - 0.3], oak, 0, 2, 2);
    for (const side of [-1, 1]) boarded(batch, [SIDE, high - FOOT - SIDE, deep], [x + side * (long / 2 - SIDE / 2), (top - SIDE + floor + FOOT) / 2, z], oak, 1, 2, 2);
    const inside = long - SIDE * 2;
    for (const y of [base - SIDE / 2, SHELF - 0.6]) boarded(batch, [inside, y < SHELF - 1 ? SIDE : 1.2, deep - 0.4], [x, y, z + 0.2], oak, 0, 2, 2);
    plank(batch, 1.2, SHELF - 1.2 - base, deep - 0.5, [x, (SHELF - 1.2 + base) / 2, z + 0.2], oak, 1);
    plank(batch, 1.2, top - SIDE - SHELF, deep - 0.5, [x, (top - SIDE + SHELF) / 2, z + 0.2], oak, 1);
    boarded(batch, [inside, high - FOOT - SIDE, 0.4], [x, (top - SIDE + floor + FOOT) / 2, front - 0.6], oak, 1, 0, 5);
    // Legs that splay and taper, and a rail between them
    for (const side of [-1, 1]) for (const back of [-1, 1])
      batch.put(new CylinderGeometry(0.95, 0.6, FOOT + 0.3, 14), oak, [x + side * (long / 2 - 3.2), floor + FOOT / 2, z + back * (deep / 2 - 2.6)], [back * -0.1, 0, side * 0.12]);
    // Each of the four spaces is dark at the back, and under the board above it
    const half = (inside - 1.2) / 2, TURNED: Turn = [0, Math.PI, 0];
    for (const side of [-1, 1]) for (const [low, up] of [[base, SHELF - 1.2], [SHELF, top - SIDE]]) {
      const middle = x + side * (half / 2 + 0.6);
      shade(batch, half, up - low, 0.01, 0.42, [middle, (low + up) / 2, front - 0.95], TURNED);
      shade(batch, half + 6, 11, 5, 0.4, [middle, up - 1.5, front - 1.05], TURNED);
      shade(batch, half, deep, 9, 0.42, [middle, low + 0.06, z + 5], [-Math.PI / 2, 0, 0]);
    }
    grounded(batch, x, z - 1, long + 9, deep + 11, 0.62, 9);
    shade(batch, long + 11, high + 8, 7, 0.36, [x, floor + high / 2 - 1, front - 0.12], TURNED);

    // Records, one basket, books standing and books lying down. The left of the case is on the right of the picture
    const left = x + long / 2 - SIDE - 0.4, right = x - 0.6 - 0.4;
    for (let i = 0, at = left; i < 30; i++) {
      const thick = sizes(0.34, 0.56), tall = 14.6 + sizes(0, 0.25);
      batch.put(new BoxGeometry(thick, tall, 14.4), sizes() < 0.3 ? linen : covers[Math.floor(sizes(0, 5.99))], [at - thick / 2 - 0.3, base + tall / 2, front - 8.4 - sizes(0, 0.4)], [0, 0, -0.02]);
      at -= thick + 0.05;
    }
    const wicker = own(new MeshStandardMaterial({ map: keep(basketwork()), roughness: 0.85 })), inBasket: Place = [right - half / 2, base + 5.6, front - 8.6];
    const basket = stuffed([18, 11, 13.6], 2.2, [0.8, 0, 0.8]), p = basket.attributes.position;
    for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * (0.95 + p.getY(i) * 0.009), p.getY(i), p.getZ(i) * (0.95 + p.getY(i) * 0.009));
    batch.put(basket, wicker, inBasket);
    batch.put(cornered(18.4, 14, 2.6, 0.5).rotateX(Math.PI / 2), wicker, [inBasket[0], inBasket[1] + 4.7, inBasket[2]]);
    batch.put(stuffed([15.6, 3, 11.4], 1.4, [0, 0.7, 0]), linen, [inBasket[0], inBasket[1] + 5.2, inBasket[2]]);
    batch.put(new TorusGeometry(1.7, 0.3, 8, 18, Math.PI), brass, [inBasket[0], inBasket[1] + 1, inBasket[2] - 7.5], [0, 0, Math.PI]);
    const UP = top - SIDE - SHELF - 0.6;
    shelve(batch, [left, SHELF, front - 11], 9, -1, UP);
    let y = SHELF;
    for (const [thick, tall, off] of [[1.9, 10.4, 0], [1.5, 9.6, 0.5], [2, 9, -0.2], [1.2, 8.2, 0.4]]) {
      // On its side, so what was up is along the shelf
      putBook(batch, [right - 1 - off - tall, y, front - 10.6 + off], thick, tall, 7, -1, Math.PI / 2);
      y += thick + 0.02;
    }
    batch.put(new LatheGeometry([[0, 0], [1.1, 0], [1.75, 0.8], [1.5, 1.9], [0.8, 2.5], [0.95, 2.9]].map(([a, b]) => new Vector2(a, b)), 24), own(new MeshStandardMaterial({ color: C.terracotta, roughness: 0.7, side: DoubleSide })), [right - 6, y, front - 7.4]);
    shelve(batch, [right - 12.6, SHELF, front - 11], 3, -1, UP);
    return top;
  };

  /** A linen sofa against the left wall, `z` the middle of it, facing along x */
  const addSofa = (batch: Batch, { x, z, long, deep }: { x: number; z: number; long: number; deep: number }) => {
    const { floor } = HOUSE, back = x - deep / 2, fore = x + deep / 2, ARM = 6, FOOT = 5.4, SEAT = floor + 18, between = long - ARM * 2, each = between / 2;
    const soft = (size: Place, at: Place, round: number, swell: Place, turn?: Turn, face: Material = linen) => batch.put(stuffed(size, round, swell), face, at, turn);
    // An oak frame on turned legs, and the body on it
    for (const side of [-1, 1]) {
      plank(batch, deep - 3, 1.5, 1.6, [x, floor + FOOT + 0.5, z + side * (long / 2 - 2.4)], oak, 0);
      plank(batch, 1.6, 1.5, long - 3.2, [x + side * (deep / 2 - 2.4), floor + FOOT + 0.5, z], oak, 2);
      for (const end of [-1, 1]) {
        const at: Place = [x + side * (deep / 2 - 3.4), floor + FOOT / 2, z + end * (long / 2 - 4)], turn: Turn = [end * -0.13, 0, side * 0.13];
        batch.put(new CylinderGeometry(1.15, 0.65, FOOT + 0.4, 16), oak, at, turn);
        batch.put(new CylinderGeometry(0.74, 0.68, 1.1, 16).translate(0, -FOOT / 2 + 0.36, 0), brass, at, turn);
      }
    }
    soft([deep - 1, 6, long - 1], [x, floor + FOOT + 4, z], 1, [0, 0, 0]);
    soft([6, 24, long - 2], [back + 3.2, floor + FOOT + 13.4, z], 2, [0.2, 0.4, 0]);
    for (const side of [-1, 1]) {
      const at: Place = [x, floor + FOOT + 10.2, z + side * (long / 2 - ARM / 2)];
      soft([deep, 18.4, ARM], at, 2.1, [0.2, 0.35, 0.3]);
    }
    // Two cushions to sit on and two to lean on. It is dark where they meet. No cord round their edges: Alex likes it plain
    const sits = { from: back + 5.6, to: fore + 0.5, thick: 6.4 }, wide = sits.to - sits.from, seatAt = (side: number): Place => [(sits.from + sits.to) / 2, SEAT - sits.thick / 2, z + side * (each / 2)];
    const SWELL = 1.1, LEANT = { x: back + 9.4, y: SEAT + 7.6, thick: 6.6, high: 16.4, swell: 1.3, lean: 0.2 };
    for (const side of [-1, 1]) {
      const at = seatAt(side);
      soft([wide, sits.thick, each - 0.25], at, 1.5, [0.3, SWELL, 0.1]);
      soft([LEANT.thick, LEANT.high, each - 0.5], [LEANT.x, LEANT.y, at[2]], 2.4, [LEANT.swell, 0.5, 0.1], [0, 0, LEANT.lean]);
      shade(batch, 9, each + 1, 4, 0.42, [back + 13.6, SEAT + 0.95, at[2]], [-Math.PI / 2, 0, 0]);
    }
    // Cushions of every sort. Each is moved until it only presses on what is behind, under and beside it, and is never inside it
    const CUSHION = 13.6, PRESS = 0.35;
    /** How far a point is from clear of the back, the seat and the arm */
    const inside = ([a, b, c]: Place): Place => {
      const lz = Math.abs(c - z) - each / 2, dome = 1 - Math.min(1, (lz / (each / 2)) ** 2), [dx, dy, cos, sin] = [a - LEANT.x, b - LEANT.y, Math.cos(LEANT.lean), Math.sin(LEANT.lean)];
      const up = (dy * cos - dx * sin) / (LEANT.high / 2), front = LEANT.thick / 2 + LEANT.swell * dome * Math.max(0, 1 - up * up);
      const seat = SEAT + SWELL * dome * Math.max(0, 1 - ((a - (sits.from + sits.to) / 2) / (wide / 2)) ** 2);
      return [up > 1 ? -9 : (front - dx * cos - dy * sin) / cos, seat - b, Math.abs(c - z) - between / 2 + 0.3];
    };
    for (const [face, edge, side, turn, size] of [
      [woven(C.rust), C.linen, 26.5, [0.07, 0.24], 1], [woven(C.mustard, [C.linen, C.rust]), C.rust, 11.6, [-0.05, 0.05], 0.88], [woven(C.teal, [C.mustard]), C.linen, -26.5, [0.05, -0.24], 1]
    ] as [Material, string, number, [number, number], number][]) {
      const r = CUSHION * size, at: Place = [back + 13, SEAT + r / 2, z + side];
      const [body, rim] = [cushion(r, 5.4), cushionCord(r)].map(g => g.rotateZ(turn[0]).rotateX(-0.3).rotateY(Math.PI / 2 + turn[1])), p = body.attributes.position;
      // Out from the arm, up off the seat, then forward off the back, as each changes the next
      for (const axis of [2, 1, 0]) {
        const deepest = Math.max(...Array.from({ length: p.count }, (_, i) => inside([at[0] + p.getX(i), at[1] + p.getY(i), at[2] + p.getZ(i)])[axis])) - PRESS;
        at[axis] += axis === 2 ? -Math.sign(side) * Math.max(0, deepest) : deepest;
      }
      batch.put(body, face, at);
      batch.put(rim, plain(edge), at);
      shade(batch, 9, r + 4, 4, 0.4, [at[0] + 1.2, SEAT + 1.15, at[2]], [-Math.PI / 2, 0, 0]);
    }

    // A throw over the edge of the seat, in folds that open as it hangs
    const WIDE = 14, ROWS = 30, COLS = 28, middle = z - 11, r = 1.9, seat = seatAt(-1), points: number[] = [], places: number[] = [], faces: number[] = [];
    const flat = 15, bend = (Math.PI / 2) * r, hang = 10.5, whole = flat + bend + hang;
    const lies = (s: number, t: number): Place => {
      const across = (t - 0.5) * WIDE, corner = sits.to - r + 0.5;
      const fold = Math.sin(t * 17 + 0.6) * 0.5 + Math.sin(t * 31) * 0.22, down = Math.max(0, Math.min(1, (s - flat) / (bend + hang)));
      const at = Math.min(s, flat) + corner - flat, up = SEAT + 0.42 + SWELL * Math.max(0, 1 - ((at - seat[0]) / (wide / 2)) ** 2) * Math.max(0, 1 - ((middle + across - seat[2]) / (each / 2)) ** 2);
      const zed = middle + across * (1 + 0.1 * down) + Math.sin(s * 0.5) * 0.18;
      if (s <= flat) return [at, up + Math.max(0, fold) * 0.35, zed];
      const turn = Math.min(1, (s - flat) / bend) * (Math.PI / 2), out = r + down * (0.5 + fold * 0.9);
      return [corner + Math.sin(turn) * out, up - r + Math.cos(turn) * r - Math.max(0, s - flat - bend), zed];
    };
    for (let row = 0; row <= ROWS; row++) for (let col = 0; col <= COLS; col++) {
      points.push(...lies((row / ROWS) * whole, col / COLS));
      places.push(row / ROWS, col / COLS);
      if (row === ROWS || col === COLS) continue;
      const a = row * (COLS + 1) + col, b = a + COLS + 1;
      faces.push(a, a + 1, b, b, a + 1, b + 1);
    }
    const throwOver = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(points, 3)).setAttribute('uv', new Float32BufferAttribute(places, 2)).setIndex(faces);
    throwOver.computeVertexNormals();
    const wool = woven(C.mustard, [C.linen, C.rust, C.linen]);
    wool.side = DoubleSide;
    batch.put(throwOver, wool);
    const fringe = plain(C.linen);
    for (let i = 0; i < 27; i++) {
      const [a, b, c] = lies(whole, (i + 0.5) / 27);
      batch.put(new CylinderGeometry(0.1, 0.16, 1.7, 5), fringe, [a, b - 0.8, c], [Math.sin(i * 2.1) * 0.08, 0, 0]);
    }

    // On the floor under it, and up the wall behind
    grounded(batch, x + 1, z, deep + 13, long + 13, 0.66, 11);
    shade(batch, long + 16, 42, 10, 0.4, [HOUSE.left + 0.12, floor + 15, z], [0, Math.PI / 2, 0]);
  };

  return { deskWood, oak, linen, plank, boarded, shade, grounded, shelve, volumes, addDoor, addBookcase, addSofa };
};
