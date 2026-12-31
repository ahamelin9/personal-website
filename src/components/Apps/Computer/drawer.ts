// The desk's top drawer, which slides out, and the watches in it, each in a
// box of its own (watches.ts). Only room.ts imports this (it touches three).
import { BoxGeometry, Group, Material, MeshStandardMaterial, PlaneGeometry, SphereGeometry, type Object3D } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { SHOWN, boxesIn, type Worn } from './hours';
import type { createFurniture } from './furniture';
import { ROOM_COLOURS as C, WATCH_COLOURS as W } from './palette';
import { createBatch, type Place } from './shapes';
import { WATCHES, watchOf } from './watches';
import { CUSHION, meshesOf, type BuiltWatch, type createWatchmaker } from './watchmaker';

/** How quickly it slides, for the whole way, in seconds; and how long a watch that is picked is up out of its box */
const SLIDE = 0.55, LIFT = 0.7;
/** A watch's radius, of its box's size, and how far it leans back */
const SIZE = 0.24, TILT = -1.12;

interface Parts {
  wood: ReturnType<typeof createFurniture>;
  own: <T extends Material>(material: T) => T;
  brass: Material;
  maker: ReturnType<typeof createWatchmaker>;
  /** The room's: an unseen box that can be tapped */
  tappable: (group: Group, name: `watch-${string}`, size: Place, at: Place) => void;
}
export interface Drawer {
  /** All of it. Its own middle is its front's */
  object: Group;
  /** How wide it is inside, how far it comes out, and how deep what is in it lies under that middle */
  inside: { wide: number; out: number; down: number };
  /** Out, or back in; what is in it is there only while it isn't shut */
  slide: (out: boolean) => void;
  isOut: () => boolean;
  /** Lifts the watch that was picked, with the dial it now has */
  pick: (worn: Worn) => void;
  /** Moves it on by dt; true while there is more to come */
  step: (dt: number, calm: boolean) => boolean;
  free: () => void;
}

/** `wide` by `high`: its front, whose middle is `stands` while it is shut */
export const createDrawer = (stands: Place, wide: number, high: number, worn: Worn, { wood, own, brass, maker, tappable }: Parts): Drawer => {
  const object = new Group(), contents = new Group(), frees: (() => void)[] = [];
  const INNER = wide - 2.2, FLOOR = -high / 2 + 2.3, { size, out, at } = boxesIn(WATCHES.length, INNER), DEEP = out + 1.5;
  const front = createBatch();
  wood.plank(front, wide, high, 0.8, [0, 0, 0], wood.deskWood);
  front.put(new SphereGeometry(0.8, 14, 10), brass, [0, 0, 0.9]);
  frees.push(front.build(object));
  object.position.set(...stands);
  object.add(contents);

  const felt = own(new MeshStandardMaterial({ color: W.felt, roughness: 1 })), cushion = own(new MeshStandardMaterial({ color: C.pampas, roughness: 0.95 }));
  const lined = own(new MeshStandardMaterial({ color: C.cream, roughness: 0.9 }));
  const watches = new Map<string, { built?: BuiltWatch; holder: Group; dial: number }>();
  let filled = false;
  const fit = (id: string, dial: number) => {
    const one = watches.get(id)!;
    if (one.built && one.dial === dial) return;
    one.built?.object.removeFromParent();
    one.built?.free();
    one.built = maker.build(watchOf(id), dial, true);
    one.dial = dial;
    one.built.setHands(SHOWN);
    for (const mesh of meshesOf(one.built.object)) mesh.castShadow = mesh.receiveShadow = !(mesh.material as Material).transparent;
    one.holder.add(one.built.object);
  };
  /** Its sides and all that is in it: made the first time it opens */
  const fill = () => {
    filled = true;
    const tray = createBatch(), side = high - 2.6;
    tray.put(new PlaneGeometry(INNER, DEEP).rotateX(-Math.PI / 2), felt, [0, FLOOR, -DEEP / 2]);
    for (const x of [-1, 1]) wood.plank(tray, 0.8, side, DEEP, [x * (INNER / 2 + 0.4), FLOOR + side / 2 - 0.5, -DEEP / 2], wood.deskWood, 2);
    WATCHES.forEach((watch, i) => {
      const [x, back] = at[i], z = -0.4 - back, cloth = own(new MeshStandardMaterial({ color: watch.box, roughness: 0.55 })), base = size * 0.3, thin = size * 0.035;
      const put = (w: number, h: number, d: number, face: Material, px: number, py: number, pz: number, turn = 0) => tray.put(new RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d) * 0.3), face, [x + px, FLOOR + py, z + pz], [turn, 0, 0]);
      // Four walls and a floor, lined, and a lid that leans back
      for (const s of [-1, 1]) {
        put(thin * 2, base, size, cloth, s * (size / 2 - thin), base / 2, 0);
        put(size, base, thin * 2, cloth, 0, base / 2, s * (size / 2 - thin));
      }
      tray.put(new BoxGeometry(size * 0.9, 0.1, size * 0.9), lined, [x, FLOOR + base * 0.3, z]);
      const lean = -0.6, tall = size * 0.86;
      put(size, tall, thin * 2, cloth, 0, base + Math.cos(lean) * tall / 2, -size / 2 + Math.sin(lean) * tall / 2, lean);
      tray.put(new PlaneGeometry(size * 0.86, tall * 0.86), lined, [x, FLOOR + base + Math.cos(lean) * tall / 2 - Math.sin(lean) * thin * 1.1, z - size / 2 + Math.sin(lean) * tall / 2 + Math.cos(lean) * thin * 1.1], [lean, 0, 0]);
      // The watch, strapped round its cushion
      const holder = new Group(), one = size * SIZE, [pw, ph, pd] = CUSHION.size, under = CUSHION.down * one;
      holder.position.set(x, FLOOR + size * 0.43, z + size * 0.03);
      holder.rotation.x = TILT;
      holder.scale.setScalar(one);
      tray.put(new RoundedBoxGeometry(pw * one, ph * one, pd * one, 5, pd * one * 0.46), cushion, [x, holder.position.y - Math.sin(-TILT) * under, holder.position.z - Math.cos(TILT) * under], [TILT, 0, 0]);
      contents.add(holder);
      watches.set(watch.id, { holder, dial: -1 });
      fit(watch.id, watch.id === worn.id ? worn.dial : 0);
      tappable(contents, `watch-${watch.id}`, [size, size * 0.75, size], [x, FLOOR + size * 0.37, z]);
    });
    frees.push(tray.build(contents));
  };
  contents.visible = false;

  let open = false, far = 0, lifted: { holder: Group; from: number; left: number } | undefined;
  const lay = (object: Object3D, up: number) => object.position.setY(up);
  return {
    object, inside: { wide: INNER, out, down: FLOOR + size * 0.4 },
    slide: on => {
      if (on && !filled) fill();
      open = on;
      if (on) contents.visible = true;
    },
    isOut: () => open,
    pick: ({ id, dial }) => {
      fit(id, dial);
      const { holder } = watches.get(id)!;
      if (lifted) lay(lifted.holder, lifted.from);
      lifted = { holder, from: lifted?.holder === holder ? lifted.from : holder.position.y, left: LIFT };
    },
    step: (dt, calm) => {
      let more = false;
      if (lifted) {
        lifted.left = calm ? 0 : Math.max(0, lifted.left - dt);
        const t = 1 - lifted.left / LIFT;
        lay(lifted.holder, lifted.from + Math.sin(t * Math.PI) * size * 0.16);
        if (!lifted.left) lifted = undefined;
        more = true;
      }
      if (far !== +open) {
        far = calm ? +open : Math.min(1, Math.max(0, far + (open ? dt : -dt) / SLIDE));
        // Off quickly, and to a stop
        object.position.z = stands[2] + out * far * (2 - far);
        if (!far) contents.visible = false;
        more = true;
      }
      return more;
    },
    free: () => {
      frees.forEach(free => free());
      for (const { built } of watches.values()) built?.free();
    }
  };
};
