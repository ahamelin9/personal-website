// The room the computer is in: a bright, boho study, with a maple desk, a lot
// of plants, and a window on whatever time of day it is out there. The walls
// face inwards only, so from outside there is nothing there, and whatever
// stands between the visitor and the computer melts away. Only scene.ts
// imports this (it touches three).
import {
  BackSide, BoxGeometry, BufferGeometry, type Camera, CanvasTexture, CatmullRomCurve3, CircleGeometry, Color, CylinderGeometry, DoubleSide, Group, LatheGeometry, Material,
  Mesh, MeshBasicMaterial, MeshLambertMaterial, MeshStandardMaterial, type Object3D, Path, PlaneGeometry, Shape, ShapeGeometry, SphereGeometry, TorusGeometry,
  TubeGeometry, Vector2, Vector3
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { AppId } from '../apps';
import { createDrawer } from './drawer';
import { createFurniture, type Volume } from './furniture';
import { WHIRL, handsAt, lampsAt, whirlLeft, type Sky, type Worn } from './hours';
import { HOUSE, PANES } from './house';
import { OUTSIDE, ROOM_COLOURS as C, SCENE_COLOURS } from './palette';
import { buildOutside } from './outside';
import type { Passer } from './passers';
import { PIANO, addPiano, type Piano } from './piano';
import { createPlants, dice } from './plants';
import { compactDisc, floppy, flooring, macrame, print, record, rug, shadeInside } from './roomArt';
import { PAGE_SIZE, seasonPage } from './seasonArt';
import { seasonAfter, seasonOf } from './season';
import { createBatch, type Place, type Turn } from './shapes';
import { DIALS, watchOf } from './watches';
import { createWatchmaker, isLume, meshesOf, type BuiltWatch } from './watchmaker';
import type { SoundName } from './desktop/sounds';

/** The desk's top is just under 0, where everything on it stands, and the units are key widths (19 mm), as everywhere in the scene */
const DESK = { left: -34, right: 36, back: -35, front: 11, top: -0.02, thick: 1.9 };
/** The wall clock: its middle, and its dial's radius */
const CLOCK = new Vector3(6, 34.2, HOUSE.back + 1.7), CLOCK_SIZE = 4.9;
/** How long something takes to melt, in seconds */
const MELTING = 0.28;
/** The desk lamp's shade: where its bulb is, and what it lights */
export const LAMP = { at: new Vector3(18.5, 21.5, -10.5), onto: new Vector3(7, 0, 0) };

/** Dots that go one by one as `gone` runs from 0 to 1, so nothing has to be sorted as see-through things do */
const melting = (material: Material, gone: { value: number }) => {
  const copy = material.clone();
  copy.onBeforeCompile = shader => {
    shader.uniforms.gone = gone;
    shader.fragmentShader = `uniform float gone;\n${shader.fragmentShader}`.replace('#include <clipping_planes_fragment>', /* glsl */ `
if (gone > fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))))) discard;
#include <clipping_planes_fragment>`);
  };
  copy.customProgramCacheKey = () => 'melting';
  return copy;
};

/** What in the room does something when it is tapped */
export type Thing = 'mug' | 'door' | 'sofa' | 'plant' | 'lamp' | 'record' | 'cactus' | 'window' | 'calendar' | 'plane' | 'toucan' | 'rocket' | 'clock' | 'drawer' | `watch-${string}` | `book-${AppId}-${number}`;
/** Those that only make a sound */
const SOUNDS_LIKE: Partial<Record<Thing, SoundName>> = { mug: 'mug', door: 'knock', sofa: 'sofa', plant: 'leaves' };
/** Who goes past the window for each */
const SENDS: Partial<Record<Thing, Passer>> = { window: 'balloon', plane: 'plane', toucan: 'toucan', rocket: 'rocket' };
/** How long the cactus dances, in seconds */
const DANCE = 2.6;
/** How far a book slides out, how quickly, and how long it stays out once pressed, as a finger never points first */
const PULL = { far: 2.2, rate: 6, stays: 1.2 };

export interface Room {
  /** Unseen shapes a pointer can land on, named 'piano' or for the thing they are round; only those that show */
  targets: () => Object3D[];
  /** Taps one. What it sounds like, if anything; the record says for itself whether it is on */
  tap: (thing: Thing, camera: Camera, calm: boolean) => SoundName | undefined;
  /** The app a book opens, if it is one that does */
  opens: (name: string) => AppId | undefined;
  /** What the pointer is over, if anything: a book there slides out. True if that changes anything */
  reachFor: (name?: string) => boolean;
  /** Something goes past the window */
  send: (who: Passer, camera: Camera) => void;
  isSpinning: () => boolean;
  /** Whether the desk lamp has been switched from how it would be: on at night, off by day */
  isFlipped: () => boolean;
  unflip: () => void;
  piano: Piano;
  /** Whether there is a window in the picture, with weather in it */
  hasWeather: () => boolean;
  /** What is in the way of a view from here is to melt, and the rest to come back; `covered` if the computer fills it */
  lookFrom: (camera: Camera, covered: boolean) => void;
  /** Moves that and everything else on by dt, or all the way at once; true while anything has to go on moving */
  melt: (dt: number, calm: boolean) => boolean;
  /** How it looks outside, and how brightly the desk lamp is lit */
  setSky: (sky: Sky, lamp: number) => void;
  /** Sends the wall clock's hands round, to end where they should be */
  whirl: () => void;
  /** Where the wall clock is; and whether it is in the picture, so that its hands have to move */
  clockAt: Vector3;
  clockShows: () => boolean;
  /** The drawer the watches are in: the middle of what shows once it is out, and half of that, across and deep */
  drawer: { middle: Vector3; wide: number; deep: number; slide: (out: boolean) => void; isMoving: () => boolean; targets: () => Object3D[] };
  /** Puts the watch that was tapped on the wall, or, if it is there already, its next dial. Undefined if that is no watch; `same` if it was up already */
  wear: (name: string) => { worn: Worn; same: boolean } | undefined;
  /** Only the desk is wanted, for the picture of it on a phone */
  onlyDesk: (only: boolean) => void;
  dispose: () => void;
}

/** `middle`: of the computer, which must never be hidden; `inlet`: where its power lead goes in; `worn`: the watch on the wall */
export const buildRoom = (parent: Group, middle: Vector3, inlet: Vector3, worn: Worn): Room => {
  const plants = createPlants();
  const textures: CanvasTexture[] = [], materials: Material[] = [], frees: (() => void)[] = [];
  const keep = <T extends CanvasTexture>(texture: T) => (textures.push(texture), texture);
  const own = <T extends Material>(material: T) => (materials.push(material), material);
  const paint = (color: string, roughness = 0.7) => own(new MeshStandardMaterial({ color, roughness }));
  const printed = (map: CanvasTexture) => own(new MeshLambertMaterial({ map: keep(map) }));

  const boards = own(new MeshLambertMaterial({ map: keep(flooring(C.floorboard, C.floorDark, C.floorLight, 3)) }));
  const wall = own(new MeshLambertMaterial({ color: C.wallpaper, emissive: C.bulb })), white = paint(C.skirting, 0.5);
  const brass = own(new MeshStandardMaterial({ color: C.brass, roughness: 0.3, metalness: 0.55 }));
  const enamel = paint(C.cream, 0.35), enamelOut = paint(C.teal, 0.35), dark = paint(SCENE_COLOURS.chip, 0.6);
  const wood = createFurniture({ own, keep, brass, white, dark }), maker = createWatchmaker({ own, keep });
  const { deskWood, oak, linen, plank, boarded, shade, grounded, shelve, volumes, addDoor, addBookcase, addSofa } = wood;

  // ---- Parts that come and go together
  type Part = { group: Group; gone: { value: number }; hidden: boolean; hides: (eye: Vector3) => boolean };
  const parts: Part[] = [];
  const far: Group[] = [];
  const place = (batch: ReturnType<typeof createBatch>, shadows: boolean, hides?: Part['hides'], more: Object3D[] = []) => {
    const group = new Group(), gone = { value: 0 };
    frees.push(batch.build(group));
    if (more.length) group.add(...more);
    for (const mesh of meshesOf(group)) {
      mesh.castShadow = shadows;
      if (hides) mesh.material = own(melting(mesh.material as Material, gone));
    }
    parent.add(group);
    if (hides) parts.push({ group, gone, hidden: false, hides });
    return group;
  };
  const line = new Vector3(), off = new Vector3();
  /** For something `r` across standing at `at`: whether it is in the way */
  const between = (at: Vector3, r: number): Part['hides'] => eye => {
    line.copy(middle).sub(eye);
    const long = line.length(), along = off.copy(at).sub(eye).dot(line.divideScalar(long));
    if (along < -r || along > long) return false;
    // The computer fills a cone that comes to a point at the eye
    return off.addScaledVector(line, -along).length() < r + 11 * Math.max(0, along / long);
  };
  /** For what is on a wall that faces along `inward`: gone by the time that is seen from behind */
  const onWall = (at: Place, inward: Place): Part['hides'] => {
    const from = new Vector3(...at), way = new Vector3(...inward);
    return eye => off.copy(eye).sub(from).dot(way) < 16;
  };

  // ---- What can be tapped
  const targets: Mesh[] = [], unseen = own(new MeshBasicMaterial());
  /** A box round something, part of `group` so that it goes when that does */
  const tappable = (group: Group, name: Thing | 'piano', [w, h, d]: Place, at: Place) => {
    const box = new BoxGeometry(w, h, d), mesh = new Mesh(box, unseen);
    mesh.name = name;
    mesh.visible = false;
    mesh.position.set(...at);
    group.add(mesh);
    targets.push(mesh);
    frees.push(() => box.dispose());
  };
  const books: (Volume & { name: Thing; out: number; stays: number })[] = [];
  /** The books just put on a wall's shelves that open something: hands back what to do once the rest of that wall is up */
  const openable = () => {
    const mine = volumes.splice(0).map((v, i) => ({ ...v, name: `book-${v.app}-${books.length + i}` as const, out: 0, stays: 0 }));
    books.push(...mine);
    frees.push(...mine.map(v => v.free));
    return {
      meshes: mine.map(v => v.mesh),
      reach: (group: Group) => mine.forEach(({ name, size: [w, h, d], middle: [x, y, z], way }) => tappable(group, name, [w, h, d + PULL.far], [x, y, z + (way * PULL.far) / 2]))
    };
  };

  // ---- The desk, which is always there
  const desk = createBatch();
  const deskWide = DESK.right - DESK.left, deskDeep = DESK.front - DESK.back, deskX = (DESK.left + DESK.right) / 2, deskZ = (DESK.front + DESK.back) / 2;
  // Its top is boards glued edge to edge, with one across each end to keep them flat
  const CAP = 5, topY = DESK.top - DESK.thick / 2;
  boarded(desk, [deskWide - CAP * 2, DESK.thick, deskDeep], [deskX, topY, deskZ], deskWood, 0, 2, 5);
  for (const side of [-1, 1]) plank(desk, CAP, DESK.thick, deskDeep, [deskX + side * (deskWide - CAP) / 2, topY, deskZ], deskWood, 2, undefined, { axis: 0, low: side > 0, high: side < 0 });
  const under = DESK.top - DESK.thick, legHigh = under - HOUSE.floor;
  for (const x of [DESK.left + 2.5, DESK.right - 2.5]) for (const z of [DESK.back + 2.5, DESK.front - 2.5]) plank(desk, 2.6, legHigh, 2.6, [x, HOUSE.floor + legHigh / 2, z], deskWood, 1);
  const DRAWERS = DESK.right - 12.5, kneeRoom = DRAWERS - 9.5 - (DESK.left + 3);
  plank(desk, kneeRoom, 3.6, 1, [DESK.left + 3 + kneeRoom / 2, under - 1.8, DESK.front - 2], deskWood);
  // Three drawers on the right, and the top one opens
  boarded(desk, [19, legHigh - 6, deskDeep - 6], [DRAWERS, under - (legHigh - 6) / 2, deskZ], deskWood, 2, 1, 3);
  const high = (legHigh - 8) / 3, drawerY = (i: number) => under - 1 - high * (i + 0.5);
  // The dark it comes out of
  desk.put(new PlaneGeometry(16, high - 1.4), dark, [DRAWERS, drawerY(0), DESK.front - 2.97]);
  for (let i = 1; i < 3; i++) {
    const y = drawerY(i);
    plank(desk, 17, high - 0.8, 0.8, [DRAWERS, y, DESK.front - 2.8], deskWood);
    desk.put(new SphereGeometry(0.8, 14, 10), brass, [DRAWERS, y, DESK.front - 1.9]);
  }

  // Low things, which never hide anything
  const mug = [new Vector2(0, 0), new Vector2(1.9, 0), new Vector2(2, 0.15), new Vector2(2, 4.6), new Vector2(1.8, 4.6), new Vector2(1.75, 0.4)];
  const MUG: Place = [27, 0, -3.5];
  const mugFace = paint(C.cream, 0.3);
  mugFace.side = DoubleSide;
  desk.put(new LatheGeometry(mug, 32), mugFace, MUG);
  desk.put(new CircleGeometry(1.8, 24).rotateX(-Math.PI / 2), paint(C.soil, 0.15), [MUG[0], 3.7, MUG[2]]);
  desk.put(new TorusGeometry(1.15, 0.28, 8, 20, Math.PI * 1.2).rotateZ(-Math.PI * 0.6), mugFace, [MUG[0] + 1.9, 2.4, MUG[2]]);
  // CDs in their cases, and one left out
  const spines = [C.ink, C.rust, C.linen, C.teal, C.mustard, C.plum].map(ink => paint(ink, 0.35)), random = dice(61);
  for (let i = 0; i < 6; i++) desk.put(new BoxGeometry(7.4, 0.52, 6.6), spines[i], [-24.5 + random(-0.3, 0.3), 0.27 + i * 0.55, -6], [0, 0.25 + random(-0.12, 0.12), 0]);
  const discFace = own(new MeshStandardMaterial({ map: keep(compactDisc()), roughness: 0.18, metalness: 0.35 }));
  desk.put(new CylinderGeometry(3.15, 3.15, 0.08, 48), discFace, [-24.5, 3.42, -6]);
  ([[C.rust, -20.5, 3.6, 0.3], [C.teal, -23.2, 5.1, -0.45]] as const).forEach(([ink, x, z, turn], i) =>
    desk.put(new BoxGeometry(4.7, 0.18, 4.9), printed(floppy(ink)), [x, 0.1 + i * 0.19, z], [0, turn, 0]));
  // The computer's power lead and the lamp's, over the back of the desk to a socket in the wall
  const lead = paint(SCENE_COLOURS.cord, 0.5), plug = paint(SCENE_COLOURS.chip, 0.5), OUTLET = new Vector3(17, -9, HOUSE.back + 0.5), edge = DESK.back - 0.3;
  const wire = (thick: number, points: Place[]) => desk.put(new TubeGeometry(new CatmullRomCurve3(points.map(p => new Vector3(...p)), false, 'centripetal'), 90, thick, 8), lead);
  wire(0.2, [[inlet.x, inlet.y, inlet.z], [inlet.x + 1.6, inlet.y - 0.1, inlet.z - 0.2], [inlet.x + 2.7, 0.7, inlet.z - 1.4], [inlet.x + 2.4, 0.2, inlet.z - 3.2], [14.5, 0.2, -31], [15.4, 0.2, DESK.back + 0.8],
    [15.6, -0.5, edge], [15.7, -5, edge - 0.3], [OUTLET.x - 1, OUTLET.y, OUTLET.z + 0.6]]);
  wire(0.14, [[23.5, 0.35, -24.2], [22.6, 0.16, -27], [19.4, 0.16, -31], [18.6, 0.16, DESK.back + 0.8], [18.4, -0.5, edge], [18.3, -5, edge - 0.3], [OUTLET.x + 1, OUTLET.y, OUTLET.z + 0.6]]);
  desk.put(new CylinderGeometry(0.42, 0.5, 1.7, 14).rotateZ(Math.PI / 2), plug, [inlet.x + 0.7, inlet.y, inlet.z]);
  const deskGroup = place(desk, true);
  tappable(deskGroup, 'mug', [6, 5, 5], [MUG[0] + 0.7, 2.4, MUG[2]]);
  const DRAWER: Place = [DRAWERS, drawerY(0), DESK.front - 2.8], drawer = createDrawer(DRAWER, 17, high - 0.8, worn, { wood, own, brass, maker, tappable }), { inside } = drawer;
  parent.add(drawer.object);
  frees.push(drawer.free);
  far.push(drawer.object);
  tappable(drawer.object, 'drawer', [17, high - 0.8, 2.6], [0, 0, 0.5]);
  // The rest of the drawers open it too: on a phone, their side is all that shows
  tappable(deskGroup, 'drawer', [19.4, legHigh - 6, deskDeep - 4], [DRAWERS, under - (legHigh - 6) / 2, deskZ]);

  // ---- The floor
  const ground = createBatch();
  const floorShape = new PlaneGeometry(HOUSE.right - HOUSE.left, HOUSE.front - HOUSE.back).rotateX(-Math.PI / 2);
  const floorAt = floorShape.attributes.position;
  for (let i = 0; i < floorAt.count; i++) floorShape.attributes.uv.setXY(i, floorAt.getX(i) / 96, floorAt.getZ(i) / 48);
  ground.put(floorShape, boards, [0, HOUSE.floor, (HOUSE.front + HOUSE.back) / 2]);
  ground.put(new PlaneGeometry(84, 54).rotateX(-Math.PI / 2), printed(rug()), [8, HOUSE.floor + 0.15, 40]);
  grounded(ground, deskX, deskZ, deskWide + 18, deskDeep + 16);
  far.push(place(ground, false));

  // ---- The walls. Each has what hangs on it, which goes when it does
  /** A window `x` along a wall whose own middle is the origin and whose inside faces z; `sill` is what stands on it */
  const window = (batch: ReturnType<typeof createBatch>, put: (geometry: BufferGeometry, face: Material, at: Place, turn?: Turn) => void, x: number) => {
    const { wide, low, high } = PANES, tall = high - low, mid = (low + high) / 2;
    for (const side of [-1, 1]) {
      put(new BoxGeometry(0.4, tall, 5), white, [x + side * (wide / 2 + 0.1), mid, -2.4]);
      put(new BoxGeometry(2.6, tall + 5.2, 1), white, [x + side * (wide / 2 + 1.2), mid, 0.4]);
    }
    put(new BoxGeometry(wide, 0.4, 5), white, [x, high + 0.1, -2.4]);
    put(new BoxGeometry(wide + 5, 2.6, 1.2), white, [x, high + 1.3, 0.5]);
    put(new RoundedBoxGeometry(wide + 7, 1.1, 9.4, 2, 0.3), white, [x, low - 0.5, 0]);
    // The four panes that show in the computer's glass
    put(new BoxGeometry(1.3, tall, 0.9), white, [x, mid, -2.6]);
    put(new BoxGeometry(wide, 1.3, 0.9), white, [x, mid, -2.6]);
    for (const side of [-1, 1]) {
      put(new BoxGeometry(1, tall, 0.8), white, [x + side * (wide / 2 - 0.5), mid, -2.6]);
      put(new BoxGeometry(wide, 1, 0.8), white, [x, mid + side * (tall / 2 - 0.5), -2.6]);
    }
    return batch;
  };
  /** Wall-shaped, with a hole for a window */
  const pierced = (from: number, to: number, x: number) => {
    const shape = new Shape(), hole = new Path(), { wide, low, high } = PANES;
    shape.moveTo(from, HOUSE.floor).lineTo(to, HOUSE.floor).lineTo(to, HOUSE.top).lineTo(from, HOUSE.top);
    hole.moveTo(x - wide / 2, low).lineTo(x - wide / 2, high).lineTo(x + wide / 2, high).lineTo(x + wide / 2, low);
    shape.holes.push(hole);
    return new ShapeGeometry(shape);
  };
  const walls = createBatch();
  const LEFT: Turn = [0, Math.PI / 2, 0], RIGHT: Turn = [0, -Math.PI / 2, 0], TURNED: Turn = [0, Math.PI, 0];
  walls.put(pierced(HOUSE.left, HOUSE.right, PANES.x), wall, [0, 0, HOUSE.back]);
  // Along the left wall, x runs from the front (left) to the back
  walls.put(pierced(-HOUSE.front, -HOUSE.back, -PANES.side), wall, [HOUSE.left, 0, 0], LEFT);
  const plainWall = (long: number) => new PlaneGeometry(long, HOUSE.top - HOUSE.floor);
  const wallY = (HOUSE.top + HOUSE.floor) / 2, midZ = (HOUSE.front + HOUSE.back) / 2, deep = HOUSE.front - HOUSE.back, broad = HOUSE.right - HOUSE.left;
  walls.put(plainWall(deep), wall, [HOUSE.right, wallY, midZ], RIGHT);
  walls.put(plainWall(broad), wall, [0, wallY, HOUSE.front], TURNED);
  far.push(place(walls, false));
  let season = seasonOf(new Date());
  const view = new Group(), glassY = (PANES.low + PANES.high) / 2, half: [number, number] = [PANES.wide / 2, (PANES.high - PANES.low) / 2];
  parent.add(view);
  const outside = buildOutside(view, [
    { middle: new Vector3(PANES.x, glassY, HOUSE.back), half, yaw: 0 }, { middle: new Vector3(HOUSE.left, glassY, PANES.side), half, yaw: Math.PI / 2 }
  ], season);

  const { x: winX, low } = PANES, SILL = low + 0.05;
  const back = createBatch();
  window(back, (geometry, face, at, turn) => back.put(geometry, face, [at[0], at[1], at[2] + HOUSE.back], turn), winX);
  back.put(new BoxGeometry(broad, 5, 1), white, [0, HOUSE.floor + 2.5, HOUSE.back + 0.5]);
  plants.succulent(back, [winX - 11, SILL, HOUSE.back + 2.2], 5);
  plants.trailing(back, [winX + 9, SILL, HOUSE.back + 1.8], [4, 8, 5]);
  plants.hanging(back, [winX - 19.5, 74, HOUSE.back + 6], 30, plants);
  // A shelf over the computer, with a row of books and more leaves
  const SHELF = { x: -27, y: 34, wide: 44 };
  plank(back, SHELF.wide, 1.3, 9, [SHELF.x, SHELF.y - 0.65, HOUSE.back + 4.5], oak);
  for (const side of [-1, 1]) {
    back.put(new BoxGeometry(0.6, 0.5, 7.6), brass, [SHELF.x + side * 15, SHELF.y - 1.5, HOUSE.back + 3.9]);
    back.put(new BoxGeometry(0.6, 6, 0.5), brass, [SHELF.x + side * 15, SHELF.y - 4.4, HOUSE.back + 0.3]);
  }
  shelve(back, [SHELF.x - 9, SHELF.y, HOUSE.back + 7.6], 11, 1);
  shade(back, SHELF.wide + 8, 12, 6, 0.3, [SHELF.x, SHELF.y - 4, HOUSE.back + 0.1]);
  plants.trailing(back, [SHELF.x - 16, SHELF.y, HOUSE.back + 4.2], [16, 24, 13, 20], 'glaze');
  plants.spider(back, [SHELF.x + 16, SHELF.y, HOUSE.back + 4.4], 9, 'clay');
  /** A print in a thin oak frame, with a wide mount round it */
  const frame = (batch: ReturnType<typeof createBatch>, n: number, at: Place, turn: Turn, tall = 32) => {
    const wide = (tall * 384) / 540, out = (z: number): Place => new Vector3(0, 0, z).applyAxisAngle(new Vector3(0, 1, 0), turn[1]).add(new Vector3(...at)).toArray();
    // Four strips, each with its own grain
    for (const side of [-1, 1]) {
      const across = new Vector3(side * (wide / 2 + 3.7), 0, 0).applyAxisAngle(new Vector3(0, 1, 0), turn[1]), [x, y, z] = out(0.6);
      plank(batch, 0.7, tall + 8, 1.2, [x + across.x, y, z + across.z], oak, 1, turn);
      plank(batch, wide + 6.8, 0.7, 1.2, [x, y + side * (tall / 2 + 3.65), z], oak, 0, turn);
    }
    shade(batch, wide + 14, tall + 14, 4, 0.32, out(0.1).map((v, i) => (i === 1 ? v - 1 : v)) as Place, turn);
    batch.put(new PlaneGeometry(wide + 6.8, tall + 6.8), white, out(1.24), turn);
    batch.put(new PlaneGeometry(wide, tall), printed(print(n)), out(1.3), turn);
  };
  // Macramé, on a rod
  const HUNG: Place = [-53, 25, HOUSE.back + 1.4];
  back.put(new CylinderGeometry(0.5, 0.5, 26, 10).rotateZ(Math.PI / 2), oak, HUNG);
  const knots = printed(macrame());
  knots.alphaTest = 0.4;
  knots.side = DoubleSide;
  back.put(new PlaneGeometry(22, 38), knots, [HUNG[0], HUNG[1] - 19, HUNG[2]]);
  back.put(new RoundedBoxGeometry(5.4, 3.8, 0.5, 2, 0.2), white, [OUTLET.x, OUTLET.y, HOUSE.back + 0.25]);
  shade(back, CLOCK_SIZE * 2.9, CLOCK_SIZE * 2.9, CLOCK_SIZE * 1.1, 0.34, [CLOCK.x + 0.4, CLOCK.y - 1, HOUSE.back + 0.1]);
  // The page that says which season it is, on a board of its own
  const PAGE: Place = [-13, 17, HOUSE.back + 0.75];
  plank(back, 11, 14, 0.7, [PAGE[0], PAGE[1], HOUSE.back + 0.35], oak, 1);
  const page = new Mesh(new PlaneGeometry(...PAGE_SIZE), printed(seasonPage(season)));
  page.position.set(...PAGE);
  frees.push(() => page.geometry.dispose());
  back.put(new SphereGeometry(0.4, 12, 8), brass, [PAGE[0], PAGE[1] + 5.7, PAGE[2] + 0.2]);
  const onBack = onWall([0, 0, HOUSE.back], [0, 0, 1]), backBooks = openable(), backGroup = place(back, false, onBack, [page, ...backBooks.meshes]);
  backBooks.reach(backGroup);
  far.push(backGroup);
  tappable(backGroup, 'calendar', [10, 13, 1], PAGE);
  // The wall clock: whichever watch was picked, as big as a dinner plate, and as high as can be seen from level with the desk
  const backGone = parts.at(-1)!.gone, melted = new Map<Material, Material>();
  let clock: BuiltWatch | undefined, whirling = { from: 0, t: 1 }, shows = false;
  const hang = () => {
    clock?.object.removeFromParent();
    clock?.free();
    clock = maker.build(watchOf(worn.id), worn.dial, false);
    clock.object.position.copy(CLOCK);
    clock.object.scale.setScalar(CLOCK_SIZE);
    for (const mesh of meshesOf(clock.object)) {
      const plain = mesh.material as Material;
      if (!melted.has(plain)) melted.set(plain, own(melting(plain, backGone)));
      mesh.material = melted.get(plain)!;
    }
    backGroup.add(clock.object);
  };
  hang();
  tappable(backGroup, 'clock', [CLOCK_SIZE * 2.4, CLOCK_SIZE * 2.4, 1.5], CLOCK.toArray());
  tappable(backGroup, 'window', [PANES.wide, PANES.high - PANES.low, 0.5], [PANES.x, glassY, HOUSE.back - 1]);
  // The cactus on the sill, by itself, as it can dance
  const potted = createBatch(), POT: Place = [winX - 3.5, SILL, HOUSE.back + 1.8];
  plants.cactus(potted, [0, 0, 0], 9);
  const cactus = place(potted, false, onBack);
  cactus.position.set(...POT);
  far.push(cactus);
  tappable(cactus, 'cactus', [6, 11, 5], [0, 5.5, 0]);

  const right = createBatch();
  right.put(new BoxGeometry(1, 5, deep), white, [HOUSE.right - 0.5, HOUSE.floor + 2.5, midZ]);
  frame(right, 1, [HOUSE.right, 36, 7], RIGHT);
  frame(right, 2, [HOUSE.right, 36, 45], RIGHT);
  const PIANO_AT: Place = [HOUSE.right - PIANO.deep / 2 - 2, HOUSE.floor, 26], piano = addPiano(right, PIANO_AT, -Math.PI / 2);
  parent.add(piano.home);
  frees.push(piano.free);
  grounded(right, PIANO_AT[0] - 1, PIANO_AT[2], 32, PIANO.wide + 12);
  // A small brass lamp on its low end, to play by at night
  const PLAY_LAMP = new Vector3(HOUSE.right - 5.5, HOUSE.floor + PIANO.up + PIANO.high, 26 - 28);
  right.put(new CylinderGeometry(1.8, 2, 0.5, 28), brass, [PLAY_LAMP.x, PLAY_LAMP.y + 0.25, PLAY_LAMP.z]);
  right.put(new CylinderGeometry(0.22, 0.22, 7, 10), brass, [PLAY_LAMP.x, PLAY_LAMP.y + 3.6, PLAY_LAMP.z]);
  const small = [new Vector2(3, -1.6), new Vector2(2, 1.4), new Vector2(0, 1.5)], playGlow = own(new MeshBasicMaterial({ color: C.cream, side: BackSide }));
  playGlow.name = 'piano lamp';
  right.put(new LatheGeometry(small, 32), enamelOut, [PLAY_LAMP.x, PLAY_LAMP.y + 7.4, PLAY_LAMP.z]);
  right.put(new LatheGeometry(small.map(p => p.clone().multiplyScalar(0.96)), 32), playGlow, [PLAY_LAMP.x, PLAY_LAMP.y + 7.4, PLAY_LAMP.z]);
  const rightGroup = place(right, false, onWall([HOUSE.right, 0, 0], [-1, 0, 0]), piano.keys);
  far.push(rightGroup);
  tappable(rightGroup, 'piano', [PIANO.deep + 3, 54, PIANO.wide], [PIANO_AT[0], HOUSE.floor + 27, PIANO_AT[2]]);
  tappable(rightGroup, 'plane', [2, 38, 29], [HOUSE.right - 1, 36, 7]);
  tappable(rightGroup, 'toucan', [2, 38, 29], [HOUSE.right - 1, 36, 45]);

  const left = createBatch();
  window(left, (geometry, face, [x, y, z]) => left.put(geometry, face, [HOUSE.left + z, y, -x], LEFT), -PANES.side);
  left.put(new BoxGeometry(1, 5, deep), white, [HOUSE.left + 0.5, HOUSE.floor + 2.5, midZ]);
  plants.spider(left, [HOUSE.left + 2, SILL, PANES.side - 8], 9);
  plants.cactus(left, [HOUSE.left + 2, SILL, PANES.side + 7], 8);
  frame(left, 0, [HOUSE.left, 25, -14], LEFT);
  const leftGroup = place(left, false, onWall([HOUSE.left, 0, 0], [1, 0, 0]));
  far.push(leftGroup);
  tappable(leftGroup, 'rocket', [2, 38, 29], [HOUSE.left + 1, 25, -14]);
  tappable(leftGroup, 'window', [0.5, PANES.high - PANES.low, PANES.wide], [HOUSE.left - 1, glassY, PANES.side]);

  // The door
  const front = createBatch();
  front.put(new BoxGeometry(broad, 5, 1), white, [0, HOUSE.floor + 2.5, HOUSE.front - 0.5]);
  addDoor(front, 30);
  // A low bookcase, with a record player on it
  const CASE = { x: -19, long: 46, high: 36, deep: 17 }, TOP = addBookcase(front, CASE), caseZ = HOUSE.front - CASE.deep / 2 - 0.3, DECK = CASE.x - 1.5, PLINTH = 2.8;
  plants.trailing(front, [CASE.x + 18, TOP, caseZ + 1], [], 'glaze');
  plants.pampas(front, [CASE.x - 18, TOP, caseZ + 1], 28);
  boarded(front, [21, PLINTH, 15], [DECK, TOP + 0.5 + PLINTH / 2, caseZ], deskWood, 0, 2, 2);
  for (const x of [-8.6, 8.6]) for (const z of [-5.6, 5.6]) front.put(new CylinderGeometry(0.9, 0.7, 0.6, 14), dark, [DECK + x, TOP + 0.3, caseZ + z]);
  shade(front, 27, 20, 5, 0.5, [DECK, TOP + 0.08, caseZ], [-Math.PI / 2, 0, 0]);
  const LID = TOP + 0.5 + PLINTH, HUB = DECK + 2.6;
  front.put(new CylinderGeometry(6.7, 6.7, 0.5, 48), brass, [HUB, LID + 0.25, caseZ]);
  const discShape = new CylinderGeometry(6.4, 6.4, 0.24, 56), disc = new Mesh(discShape, printed(record()));
  disc.position.set(HUB, LID + 0.62, caseZ);
  frees.push(() => discShape.dispose());
  // Its arm, from a post in the corner with a weight behind, to the needle on the record
  const PIVOT = new Vector3(DECK - 7.8, LID + 1.6, caseZ + 4.6), NEEDLE = new Vector3(HUB - 4, LID + 1, caseZ - 3), away = PIVOT.clone().sub(NEEDLE).setY(0).normalize();
  front.put(new CylinderGeometry(1.2, 1.3, 0.5, 24), dark, [PIVOT.x, LID + 0.25, PIVOT.z]);
  front.put(new CylinderGeometry(0.5, 0.5, 1.6, 16), brass, [PIVOT.x, LID + 0.9, PIVOT.z]);
  front.put(new TubeGeometry(new CatmullRomCurve3([PIVOT.clone().addScaledVector(away, 1.6), PIVOT, NEEDLE]), 12, 0.16, 8), brass);
  front.put(new CylinderGeometry(0.55, 0.55, 1, 16).rotateX(Math.PI / 2), dark, PIVOT.clone().addScaledVector(away, 1.6).toArray(), [0, Math.atan2(away.x, away.z), 0]);
  front.put(new BoxGeometry(0.6, 0.4, 1.3), dark, NEEDLE.toArray(), [0, Math.atan2(away.x, away.z), 0]);
  front.put(new CylinderGeometry(0.6, 0.6, 0.4, 18), brass, [DECK - 8.4, LID + 0.2, caseZ - 5.4]);
  const frontBooks = openable(), frontGroup = place(front, false, onWall([0, 0, HOUSE.front], [0, 0, -1]), [disc, ...frontBooks.meshes]);
  frontBooks.reach(frontGroup);
  far.push(frontGroup);
  tappable(frontGroup, 'door', [40, 106, 2], [30, HOUSE.floor + 53, HOUSE.front - 1]);
  tappable(frontGroup, 'record', [21, 7, 15], [DECK, TOP + 3, caseZ]);
  // A linen sofa under the left window
  const sofa = createBatch(), SOFA = { x: HOUSE.left + 16, z: 24, long: 78, deep: 31 };
  addSofa(sofa, SOFA);
  const sofaGroup = place(sofa, false, between(new Vector3(SOFA.x, HOUSE.floor + 14, SOFA.z), 18));
  far.push(sofaGroup);
  tappable(sofaGroup, 'sofa', [SOFA.deep, 34, SOFA.long], [SOFA.x, HOUSE.floor + 17, SOFA.z]);

  // ---- What stands about
  const stand = (at: Vector3, r: number, shadows: boolean, fill: (batch: ReturnType<typeof createBatch>) => void) => {
    const batch = createBatch();
    fill(batch);
    const group = place(batch, shadows, between(at, r));
    far.push(group);
    return group;
  };
  const monstera = stand(new Vector3(52, 8, -22), 24, false, batch => {
    grounded(batch, 52, -22, 28, 28);
    plants.monstera(batch, [52, HOUSE.floor, -22], 56);
  });
  tappable(monstera, 'plant', [22, 52, 18], [52, HOUSE.floor + 28, -22]);
  stand(new Vector3(-24, 12, -23), 5, true, batch => plants.snake(batch, [-24, 0, -23]));
  stand(new Vector3(28.5, 5, -25), 5, true, batch => plants.spider(batch, [28.5, 0, -25], 8));
  stand(new Vector3(-52, -20, -24), 10, false, batch => {
    grounded(batch, -54, -24, 22, 22);
    plants.spider(batch, [-54, HOUSE.floor, -24], 20, 'clay');
  });

  // The piano's bench, half under it
  stand(new Vector3(47, -26, 26), 12, false, batch => {
    grounded(batch, 47, 26, 24, 40);
    batch.put(new RoundedBoxGeometry(15, 3.6, 30, 4, 1.4), linen, [47, HOUSE.floor + 24, 26]);
    plank(batch, 14, 1.4, 29, [47, HOUSE.floor + 21.6, 26], oak, 2);
    for (const x of [-5.5, 5.5]) for (const z of [-12.5, 12.5]) plank(batch, 1.6, 21, 1.6, [47 + x, HOUSE.floor + 10.5, 26 + z], oak, 1);
  });

  // The lamp: a heavy foot, two arms, and a shade over the desk
  const inShade = keep(shadeInside()), glow = own(new MeshBasicMaterial({ map: inShade, side: BackSide })), bulb = own(new MeshBasicMaterial());
  glow.name = 'desk lamp';
  bulb.name = 'desk bulb';
  const FOOT = new Vector3(23.5, 0, -21), ELBOW = new Vector3(27.5, 15, -23), NECK = LAMP.at.clone().add(new Vector3(1.4, 3.2, -1.2));
  const lampAt = LAMP.at.clone().lerp(FOOT, 0.3);
  const deskLamp = stand(lampAt, 6, true, batch => {
    batch.put(new LatheGeometry([new Vector2(0, 0), new Vector2(3.4, 0), new Vector2(3.4, 0.7), new Vector2(3, 1.1), new Vector2(0.7, 1.4), new Vector2(0, 2.4)], 36), brass, FOOT.toArray());
    for (const [a, b] of [[FOOT.clone().setY(1.6), ELBOW], [ELBOW, NECK]]) batch.put(new TubeGeometry(new CatmullRomCurve3([a, b]), 1, 0.34, 10), brass);
    for (const joint of [ELBOW, NECK]) batch.put(new SphereGeometry(0.75, 18, 12), dark, joint.toArray());
    const aimed = new Mesh();
    aimed.quaternion.setFromUnitVectors(new Vector3(0, -1, 0), LAMP.onto.clone().sub(LAMP.at).normalize());
    const turn: Turn = [aimed.rotation.x, aimed.rotation.y, aimed.rotation.z];
    const shade = [new Vector2(3.9, -1.6), new Vector2(3.5, 0.6), new Vector2(2.2, 2.6), new Vector2(1.1, 3.3), new Vector2(0, 3.5)];
    batch.put(new LatheGeometry(shade, 40), enamel, LAMP.at.toArray(), turn);
    batch.put(new LatheGeometry(shade.map(p => p.clone().multiplyScalar(0.97)), 40), glow, LAMP.at.toArray(), turn);
    batch.put(new SphereGeometry(1.2, 20, 14), bulb, LAMP.at.toArray());
  });
  tappable(deskLamp, 'lamp', [9, 9, 9], LAMP.at.toArray());
  tappable(deskLamp, 'lamp', [7, 14, 5], [FOOT.x + 1, 6.5, FOOT.z]);
  // The lamps and their bulbs are copies (melting): those are what light up
  const lit = (name: string) => materials.filter((m): m is MeshBasicMaterial => m instanceof MeshBasicMaterial && m.name === name);
  const deskShade = lit('desk lamp'), deskBulb = lit('desk bulb'), pianoBulbs = lit('piano lamp');

  const cool = new Color(C.cream).multiplyScalar(0.75), warm = new Color(C.bulb), unlit = new Color(), bright = new Color(C.shadeDeep);
  // Switched off in the dark, the inside of a shade is the darkest thing about it
  const DIM = new Color(OUTSIDE.nightSky).lerp(cool, 0.25).multiplyScalar(0.11);
  let flipped = false, spinning = false, dancing = 0, reached: string | undefined;
  const turnPage = () => {
    season = seasonAfter(season);
    const face = page.material as MeshLambertMaterial;
    face.map?.dispose();
    face.map = keep(seasonPage(season));
  };
  /** How brightly the watches' paint glows, on those there are */
  let glowing = 0, drawerMoved = false;
  const glowNow = () => { for (const m of materials.filter(isLume)) m.emissiveIntensity = glowing; };
  const inDrawer = (t: Object3D) => t.name.startsWith('watch-'), clockSpot = new Vector3();
  const room: Room = {
    targets: () => targets.filter(t => t.parent!.visible && !inDrawer(t)),
    tap: (thing, camera, calm) => {
      const who = SENDS[thing];
      if (who) return outside.send(who, camera) ? ({ balloon: 'burner', plane: 'whoosh', toucan: 'squawk', rocket: 'whoosh', star: 'shimmer' } as const)[who] : undefined;
      const pressed = books.find(b => b.name === thing);
      if (pressed) {
        pressed.stays = PULL.stays;
        return 'page';
      }
      if (SOUNDS_LIKE[thing]) return SOUNDS_LIKE[thing];
      if (thing === 'lamp') flipped = !flipped;
      if (thing === 'record') spinning = !spinning;
      if (thing === 'cactus') {
        if (dancing) return undefined;
        dancing = DANCE;
        return 'cha';
      }
      if (thing === 'calendar') {
        turnPage();
        outside.setSeason(season, calm);
        return 'shimmer';
      }
      return 'switch';
    },
    opens: name => books.find(b => b.name === name)?.app,
    reachFor: name => {
      const was = reached;
      reached = name;
      return was !== name && books.some(b => b.name === was || b.name === name);
    },
    send: (who, camera) => { outside.send(who, camera); },
    isSpinning: () => spinning,
    isFlipped: () => flipped,
    unflip: () => { flipped = false; },
    whirl: () => { whirling = { from: whirlLeft(whirling.from, whirling.t) + WHIRL.hours, t: 0 }; },
    clockAt: CLOCK,
    clockShows: () => shows,
    drawer: {
      middle: new Vector3(DRAWER[0], DRAWER[1] + inside.down, DRAWER[2] + inside.out / 2), wide: inside.wide / 2, deep: inside.out / 2,
      slide: on => {
        drawer.slide(on);
        glowNow();
      },
      isMoving: () => drawerMoved,
      targets: () => targets.filter(t => t.parent!.visible && inDrawer(t))
    },
    wear: name => {
      const id = name.replace('watch-', '');
      if (id === name) return undefined;
      const same = id === worn.id;
      worn = { id, dial: same ? (worn.dial + 1) % DIALS[id] : 0 };
      hang();
      drawer.pick(worn);
      glowNow();
      return { worn, same: same && DIALS[id] > 1 };
    },
    piano,
    hasWeather: outside.showing,
    lookFrom: (camera, covered) => {
      for (const part of parts) part.hidden = part.hides(camera.position);
      outside.lookFrom(camera, covered);
      clockSpot.copy(CLOCK).project(camera);
      shows = !covered && backGroup.visible && clockSpot.z < 1 && Math.abs(clockSpot.x) < 1.3 && Math.abs(clockSpot.y) < 1.3;
      if (shows) clock!.setHands(handsAt(new Date(), watchOf(worn.id).beats, whirlLeft(whirling.from, whirling.t)));
    },
    melt: (dt, calm) => {
      let more = outside.step(dt, calm);
      if (piano.step(dt)) more = true;
      drawerMoved = drawer.step(dt, calm);
      if (drawerMoved) more = true;
      if (whirling.t < 1) {
        whirling.t = calm ? 1 : Math.min(1, whirling.t + dt / WHIRL.long);
        more = true;
      }
      if (spinning && !calm) {
        disc.rotation.y -= dt * 3.5;
        more = true;
      }
      if (dancing) {
        dancing = Math.max(0, dancing - dt);
        const beat = (DANCE - dancing) * Math.PI * 3.1, size = Math.min(1, dancing * 3);
        cactus.rotation.set(0, Math.sin(beat / 2) * 0.5 * size, Math.sin(beat) * 0.2 * size);
        cactus.scale.setY(1 + Math.abs(Math.sin(beat)) * 0.09 * size);
        cactus.position.y = POT[1] + Math.abs(Math.sin(beat)) * 0.8 * size;
        more = true;
      }
      for (const b of books) {
        const goal = b.name === reached || b.stays > 0 ? 1 : 0;
        b.stays = Math.max(0, b.stays - dt);
        if (b.out === goal && !b.stays) continue;
        b.out = calm ? goal : Math.min(1, Math.max(0, b.out + (goal > b.out ? dt : -dt) * PULL.rate));
        b.mesh.position.z = b.way * PULL.far * (1 - (1 - b.out) ** 2);
        more = true;
      }
      for (const { group, gone, hidden } of parts) {
        if (gone.value === +hidden) continue;
        gone.value = calm ? +hidden : Math.min(1, Math.max(0, gone.value + (hidden ? dt : -dt) / MELTING));
        group.visible = gone.value < 1;
        // Even when that was the last of it: it has yet to be drawn. With calm, all of it is
        more = true;
      }
      return more;
    },
    setSky: (sky, lamp) => {
      const dusk = Math.max(sky.dusk, sky.gold * 0.5);
      // The sun on the walls opposite, sent back
      wall.emissiveIntensity = 0.06 * (1 - sky.dusk);
      glowing = Math.max(sky.dusk * 0.95, sky.gold * 0.35);
      glowNow();
      unlit.lerpColors(cool, DIM, dusk);
      for (const m of deskShade) m.color.lerpColors(unlit, warm, lamp);
      unlit.multiplyScalar(1 + dusk);
      for (const m of deskBulb) m.color.lerpColors(unlit, bright, lamp);
      for (const m of pianoBulbs) m.color.lerpColors(cool, warm, lampsAt(sky));
      outside.setSky(sky);
    },
    onlyDesk: only => {
      if (only) view.visible = false;
      for (const group of far) group.visible = !only && !parts.some(part => part.group === group && part.gone.value === 1);
    },
    dispose: () => {
      frees.forEach(free => free());
      for (const group of [deskGroup, ...far]) group.removeFromParent();
      textures.forEach(t => t.dispose());
      materials.forEach(m => m.dispose());
      outside.dispose();
      view.removeFromParent();
      plants.dispose();
    }
  };
  room.setSky({ dusk: 0, gold: 0, rise: 0 }, 0);
  return room;
};
