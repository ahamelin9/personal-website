// Puts a watch together from its parts (watches.ts, watchParts.ts): for its
// box, on its band, or for the wall, as the bare case. Only room.ts and
// drawer.ts import this (it touches three).
import {
  BufferGeometry, CanvasTexture, CircleGeometry, Color, CylinderGeometry, ExtrudeGeometry, Group, LatheGeometry, Material, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  PlaneGeometry, Shape, ShapeGeometry, Vector2, type Object3D
} from 'three';
import { morse } from './hours';
import { SCENE_COLOURS, WATCH_COLOURS as W } from './palette';
import { createBatch, drawn } from './shapes';
import type { Watch } from './watches';
import { LONG, R, slabOf, stick, type Finish, type Hand } from './watchParts';

export interface BuiltWatch {
  object: Group;
  /** Each in turns from 12 */
  setHands: (at: { hour: number; minute: number; second: number }) => void;
  free: () => void;
}
type Batch = ReturnType<typeof createBatch>;

/** The band is level as far as the lugs reach, goes down round a bend this tight, and starts this far under the dial */
const LEVEL = 0.42, BEND = 0.55, UNDER = -0.19;
/** What the band goes round, in the dial's own radius: its size and how far under the dial its middle is */
export const CUSHION = { size: [2.75, 3.5, 1.2], down: 0.87 } as const;
/** `along` the band from the edge of the dial, over the cushion's end and in under it: where that is, and how it leans */
const bent = (along: number) => {
  const t = Math.max(0, along - LEVEL) / BEND;
  return t ? { y: 1 + LEVEL + Math.sin(t) * BEND, z: UNDER - (1 - Math.cos(t)) * BEND, lean: t } : { y: 1 + along, z: UNDER, lean: 0 };
};
/** How much narrower it is by then */
const taper = (along: number) => 1 - (Math.max(0, along - LEVEL) / LONG) * 0.26;

/** `own` takes a material over, and `keep` a picture, to be freed with the room */
export const createWatchmaker = ({ own, keep }: { own: <T extends Material>(material: T) => T; keep: <T extends CanvasTexture>(texture: T) => T }) => {
  const steel = {
    // Polished, and dark for it to show what it reflects
    mirror: own(new MeshStandardMaterial({ color: W.mirror, roughness: 0.12, metalness: 0.88 })),
    polished: own(new MeshStandardMaterial({ color: W.polished, roughness: 0.16, metalness: 0.8 })),
    brushed: own(new MeshStandardMaterial({ color: W.brushed, roughness: 0.42, metalness: 0.72 })),
    groove: own(new MeshStandardMaterial({ color: W.groove, roughness: 0.5, metalness: 0.6 })),
    // Hands and markers are too thin for a reflection to say they are steel
    bright: own(new MeshStandardMaterial({ color: W.steel, roughness: 0.45, metalness: 0.25 }))
  };
  const dark = own(new MeshStandardMaterial({ color: W.ink, roughness: 0.6 })), shadow = own(new MeshBasicMaterial({ color: SCENE_COLOURS.shadow, transparent: true, opacity: 0.22, depthWrite: false }));
  /** Made the first time it is asked for, and shared after that */
  const made = new Map<string, Material>();
  const once = (key: string, make: () => Material) => {
    if (!made.has(key)) made.set(key, make());
    return made.get(key)!;
  };
  /** Paint that glows: `name` is how the room finds every copy of it (setGlow) */
  const glowing = (color: string, glow: string, more?: { map: CanvasTexture; emissiveMap: CanvasTexture }) => {
    const paint = own(new MeshStandardMaterial({ color, roughness: 0.65, emissive: new Color(glow), emissiveIntensity: 0, ...more }));
    paint.name = LUME;
    return paint;
  };
  const faceOf = ({ id, dial }: Watch, n: number) => once(`${id} ${n}`, () => {
    const picture = (lume: boolean) => keep(drawn(R * 2, R * 2, c => {
      c.fillStyle = SCENE_COLOURS.shadow;
      c.fillRect(0, 0, R * 2, R * 2);
      c.translate(R, R);
      dial.print(c, dial.colours[n], lume);
    }));
    return dial.markers ? own(new MeshStandardMaterial({ map: picture(false), roughness: 0.4 })) : glowing(W.white, dial.glow, { map: picture(false), emissiveMap: picture(true) });
  });
  const finished = ({ dial }: Watch, finish: Finish) => {
    if (finish === 'lume') return once(`${dial.paint} ${dial.glow}`, () => glowing(dial.paint, dial.glow));
    if (typeof finish === 'string') return steel[finish];
    return once(`${finish.colour} ${finish.rough}`, () => own(new MeshStandardMaterial({ color: finish.colour, roughness: finish.rough })));
  };

  const addBand = (batch: Batch, watch: Watch) => {
    for (const end of [1, -1]) watch.band(slab => {
      const g = slabOf(slab), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const along = p.getY(i), up = p.getZ(i), { y, z, lean } = bent(along);
        p.setXYZ(i, p.getX(i) * taper(along), y + Math.sin(lean) * up, z + Math.cos(lean) * up);
      }
      g.computeVertexNormals();
      // Made for the top end; the other is the same turned round
      if (end < 0) g.rotateZ(Math.PI);
      batch.put(g, finished(watch, slab.finish));
    }, watch.case.between);
  };
  /** The same lug at each corner, flat on top, leaning down a little from where it leaves the case */
  const addLugs = (batch: Batch, watch: Watch) => {
    const THICK = 0.26, SET = 0.014, LEAN = -0.1, FROM = watch.case.leaves;
    for (const x of [-1, 1]) for (const y of [-1, 1]) {
      const lug = new ExtrudeGeometry(watch.case.lug, { depth: THICK, bevelThickness: SET, bevelSize: SET, bevelOffset: -SET, bevelSegments: 2, curveSegments: 14 });
      lug.translate(0, -FROM, -THICK - SET - 0.004).rotateX(LEAN).translate(0, FROM, 0);
      const p = lug.attributes.position;
      for (let i = 0; i < p.count; i++) p.setXY(i, p.getX(i) * x, p.getY(i) * y);
      // One turned over is inside out: each face goes the other way round
      if (x * y < 0) for (let i = 0; i < p.count; i += 3) {
        const [ax, ay, az] = [p.getX(i), p.getY(i), p.getZ(i)];
        p.setXYZ(i, p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1));
        p.setXYZ(i + 1, ax, ay, az);
      }
      lug.computeVertexNormals();
      batch.put(lug, steel.brushed);
    }
  };
  const addCase = (batch: Batch, watch: Watch) => {
    const { rings, out, side, crown } = watch.case, lathe = (points: [number, number][]) => new LatheGeometry(points.map(([r, z]) => new Vector2(r, z)).reverse(), 96).rotateX(Math.PI / 2);
    for (const { points, finish } of rings) batch.put(lathe(points), finished(watch, finish));
    batch.put(lathe([[out, -0.008], [out, -0.26], [out - 0.1, -0.37], [0.1, -0.38]]), finished(watch, side));
    // The crown, to wind it: a neck, a ridged grip, and a rounded end
    const at = out + 0.03, z = -0.14, grip = new CylinderGeometry(crown.r, crown.r, crown.long, crown.ridges * 4), p = grip.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const far = Math.hypot(p.getX(i), p.getZ(i));
      if (far < 0.01) continue;
      const k = 1 - 0.09 * (0.5 + 0.5 * Math.cos(Math.atan2(p.getX(i), p.getZ(i)) * crown.ridges));
      p.setX(i, p.getX(i) * k);
      p.setZ(i, p.getZ(i) * k);
    }
    grip.computeVertexNormals();
    batch.put(new CylinderGeometry(crown.r * 0.7, crown.r * 0.7, 0.1, 16).rotateZ(Math.PI / 2), steel.groove, [out, 0, z]);
    batch.put(grip.rotateZ(Math.PI / 2), steel.polished, [at + crown.long / 2, 0, z]);
    batch.put(new CylinderGeometry(crown.r * 0.9, crown.r * 0.72, 0.03, 32).rotateZ(Math.PI / 2), steel.brushed, [at + crown.long + 0.015, 0, z]);
  };

  /** `strapped`: as it lies in its box; otherwise the bare case, as it hangs on the wall */
  const build = (watch: Watch, dial: number, strapped: boolean): BuiltWatch => {
    const object = new Group(), batch = createBatch(), frees: (() => void)[] = [], lume = finished(watch, 'lume');
    batch.put(new CircleGeometry(1.01, 96), faceOf(watch, dial));
    addCase(batch, watch);
    watch.dial.markers?.((geometry, finish) => batch.put(geometry, finished(watch, finish)));
    if (strapped) {
      addBand(batch, watch);
      addLugs(batch, watch);
    }
    frees.push(batch.build(object));

    /** A hand and its shadow, which stays to one side of it whichever way it points */
    const hand = (up: number, fill: (batch: Batch) => void, outline: BufferGeometry) => {
      const parts = createBatch(), turning = new Group(), below = new Mesh(outline, shadow);
      fill(parts);
      frees.push(parts.build(turning), () => outline.dispose());
      turning.position.z = up;
      below.position.set(0.018, -0.026, 0.008 + up * 0.05);
      object.add(below, turning);
      return (turn: number) => { turning.rotation.z = below.rotation.z = -turn * Math.PI * 2; };
    };
    const disc = (r: number) => new ShapeGeometry(new Shape().absarc(0, 0, r, 0, Math.PI * 2, false), 24);
    const plain = ({ steel: outline, lume: panes }: Hand, up: number, hub: number) => hand(up, parts => {
      parts.put(new ShapeGeometry(outline), steel.bright);
      for (const pane of panes) parts.put(new ShapeGeometry(pane), lume, [0, 0, 0.005]);
      parts.put(disc(hub), steel.groove, [0, 0, 0.007]);
    }, new ShapeGeometry(outline));
    const hour = plain(watch.hour, 0.055, 0.082), minute = plain(watch.minute, 0.075, 0.07);
    const { long, wide, tail, says } = watch.second, thin = stick(0, long, wide, wide * 0.6);
    const second = hand(0.095, parts => {
      parts.put(new ShapeGeometry(thin), steel.bright);
      parts.put(new ShapeGeometry(tail), steel.bright, [0, 0, 0.001]);
      if (says) for (const [from, to] of morse(says)) {
        const most = long * 0.92 - 0.12;
        parts.put(new PlaneGeometry(wide * 0.6, (to - from) * most), dark, [0, 0.12 + ((from + to) / 2) * most, 0.003]);
      }
      parts.put(disc(0.052), steel.bright, [0, 0, 0.004]);
      parts.put(disc(0.016), steel.groove, [0, 0, 0.006]);
    }, new ShapeGeometry(thin));
    const setHands: BuiltWatch['setHands'] = at => {
      hour(at.hour);
      minute(at.minute);
      second(at.second);
    };
    return { object, setHands, free: () => frees.forEach(free => free()) };
  };
  return { build };
};

/** What every glowing paint is called, copies included (room.ts lights them) */
const LUME = 'lume';
export const isLume = (material: Material): material is MeshStandardMaterial => material.name === LUME;
/** Every mesh in it */
export const meshesOf = (object: Object3D) => {
  const meshes: Mesh[] = [];
  object.traverse(o => { if (o instanceof Mesh) meshes.push(o); });
  return meshes;
};
