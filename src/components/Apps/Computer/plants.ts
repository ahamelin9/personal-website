// The plants in the room: every leaf is a small bent sheet, and its veins,
// stripes and splits are painted on. Each function puts one plant in a batch,
// standing at a point. Only room.ts imports this (it touches three).
import {
  BufferGeometry, CatmullRomCurve3, CylinderGeometry, DoubleSide, Float32BufferAttribute, LatheGeometry, MeshStandardMaterial, SphereGeometry,
  TubeGeometry, Vector2, Vector3
} from 'three';
import { ROOM_COLOURS as C } from './palette';
import { drawn, type Place, type createBatch } from './shapes';

type Batch = ReturnType<typeof createBatch>;

/** The same plant every time */
export const dice = (seed: number) => (from = 0, to = 1) => {
  seed = (seed * 16807) % 2147483647;
  return from + (seed / 2147483647) * (to - from);
};

interface Leaf {
  long: number;
  wide: number;
  /** Which way it sets off, in radians: 0 is level, a quarter turn is straight up; and how far it has bent down by its tip */
  up: number;
  droop: number;
  /** How far its two halves are folded up */
  fold?: number;
  /** Where it is widest: 1 is the middle, less is nearer the stalk. 0 is a plain strip, for a leaf cut out by its picture */
  belly?: number;
}
/** A leaf from the origin out along z */
const leaf = ({ long, wide, up, droop, fold = 0.2, belly = 1 }: Leaf) => {
  const ROWS = 9, COLS = 4, points: number[] = [], places: number[] = [], faces: number[] = [];
  let y = 0, z = 0;
  for (let row = 0; row <= ROWS; row++) {
    const t = row / ROWS, angle = up - droop * t;
    const half = (wide / 2) * (belly ? Math.max(0.04, Math.sin(Math.PI * t ** belly)) : 1);
    for (let col = 0; col <= COLS; col++) {
      const s = (col / COLS) * 2 - 1, lift = Math.abs(s) * half * fold;
      points.push(s * half, y + Math.cos(angle) * lift, z - Math.sin(angle) * lift);
      places.push((s + 1) / 2, t);
      if (row === ROWS || col === COLS) continue;
      const a = row * (COLS + 1) + col, b = a + COLS + 1;
      faces.push(a, a + 1, b, b, a + 1, b + 1);
    }
    y += (Math.sin(angle) * long) / ROWS;
    z += (Math.cos(angle) * long) / ROWS;
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(points, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(places, 2));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  return geometry;
};

const tube = (points: Vector3[], thick: number, steps = 14) => new TubeGeometry(new CatmullRomCurve3(points), steps, thick, 5);

/** The leaves' pictures and the pots, shared by every plant */
export const createPlants = () => {
  const veined = (split: boolean) => drawn(256, 256, c => {
    if (split) {
      // A heart, with a slit between each pair of veins
      c.beginPath();
      c.moveTo(128, 250);
      c.bezierCurveTo(70, 262, 2, 215, 6, 140);
      c.bezierCurveTo(10, 70, 80, 40, 128, 2);
      c.bezierCurveTo(176, 40, 246, 70, 250, 140);
      c.bezierCurveTo(254, 215, 186, 262, 128, 250);
      c.clip();
    }
    c.fillStyle = C.leaf;
    c.fillRect(0, 0, 256, 256);
    const shade = c.createLinearGradient(0, 0, 256, 0);
    shade.addColorStop(0, C.leafDark);
    shade.addColorStop(0.5, C.leaf);
    shade.addColorStop(1, C.leafDark);
    c.globalAlpha = 0.45;
    c.fillStyle = shade;
    c.fillRect(0, 0, 256, 256);
    c.globalAlpha = 1;
    c.strokeStyle = C.leafLight;
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(128, 256);
    c.lineTo(128, 0);
    c.stroke();
    c.lineWidth = 2.5;
    c.globalAlpha = 0.7;
    for (let y = 40; y < 250; y += 36) for (const side of [-1, 1]) {
      c.beginPath();
      c.moveTo(128, y);
      c.quadraticCurveTo(128 + side * 60, y - 8, 128 + side * 125, y - 46);
      c.stroke();
    }
    if (!split) return;
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'destination-out';
    for (let y = 62; y < 235; y += 36) for (const side of [-1, 1]) {
      c.beginPath();
      c.moveTo(128 + side * 44, y - 6);
      c.quadraticCurveTo(128 + side * 90, y - 24, 128 + side * 136, y - 54);
      c.lineTo(128 + side * 136, y - 34);
      c.quadraticCurveTo(128 + side * 88, y - 8, 128 + side * 44, y - 6);
      c.fill();
    }
  });
  const banded = drawn(128, 512, c => {
    c.fillStyle = C.leafDark;
    c.fillRect(0, 0, 128, 512);
    const random = dice(41);
    c.fillStyle = C.leafLight;
    for (let y = 0; y < 512; y += random(9, 20)) {
      c.globalAlpha = random(0.2, 0.5);
      c.beginPath();
      c.moveTo(10, y);
      c.bezierCurveTo(45, y + random(-14, 14), 85, y + random(-14, 14), 118, y);
      c.lineTo(118, y + 5);
      c.bezierCurveTo(85, y + random(-4, 18), 45, y + random(-4, 18), 10, y + 4);
      c.fill();
    }
    c.globalAlpha = 1;
    c.fillStyle = C.leafPale;
    c.fillRect(0, 0, 13, 512);
    c.fillRect(115, 0, 13, 512);
  });
  const striped = drawn(64, 64, c => {
    c.fillStyle = C.leaf;
    c.fillRect(0, 0, 64, 64);
    c.fillStyle = C.leafPale;
    c.fillRect(22, 0, 20, 64);
  });
  const woven = drawn(256, 128, c => {
    c.fillStyle = C.rattanDark;
    c.fillRect(0, 0, 256, 128);
    c.fillStyle = C.rattan;
    for (let y = 0; y < 8; y++) for (let x = 0; x < 9; x++) c.fillRect(x * 32 + (y % 2 ? -16 : 0) + 2, y * 16 + 2, 28, 12);
  });
  const green = (map: ReturnType<typeof drawn>, rest = {}) => new MeshStandardMaterial({ map, side: DoubleSide, roughness: 0.75, ...rest });
  const plain = (color: string, roughness = 0.7) => new MeshStandardMaterial({ color, roughness });
  // One plume: a soft stalk of seeds, thinning out to its edges
  const feather = drawn(128, 256, c => {
    const random = dice(67);
    c.strokeStyle = C.pampas;
    for (let i = 0; i < 900; i++) {
      const y = random(4, 250), side = random() < 0.5 ? -1 : 1, long = random(12, 60) * Math.sin(Math.PI * Math.min(1, (y + 14) / 262)) ** 0.7;
      c.globalAlpha = random(0.5, 1);
      c.lineWidth = random(1, 2.4);
      c.beginPath();
      c.moveTo(64, y);
      c.quadraticCurveTo(64 + side * long * 0.6, y - 16, 64 + side * long, y - 8 + random(-6, 10));
      c.stroke();
    }
  });
  const pictures = [veined(false), veined(true), banded, striped, woven, feather];
  const faces = {
    heart: green(pictures[0]), split: green(pictures[1], { alphaTest: 0.5 }), blade: green(banded), strap: green(striped),
    plume: green(feather, { alphaTest: 0.3, roughness: 1 }), stalk: plain(C.pampas, 1), stem: plain(C.stem), soil: plain(C.soil, 1), clay: plain(C.terracotta, 0.85), glaze: plain(C.glaze, 0.25), cream: plain(C.cream, 0.35),
    basket: new MeshStandardMaterial({ map: woven, roughness: 0.9 }), cactus: plain(C.cactus), flower: plain(C.flower), cord: plain(C.cream, 1)
  };

  /** A pot standing at a point, and the soil in it. Hands back where that is */
  const pot = (batch: Batch, [x, y, z]: Place, r: number, high: number, face: 'clay' | 'glaze' | 'cream' | 'basket'): Place => {
    const at = (a: number, b: number) => new Vector2(r * a, high * b);
    const rim = face === 'clay' ? [at(0.94, 0.76), at(1.06, 0.77), at(1.06, 1), at(0.94, 1)] : [at(1, 0.97), at(0.97, 1), at(0.9, 0.98)];
    batch.put(new LatheGeometry([at(0, 0), at(0.68, 0), at(0.72, 0.03), ...rim, at(0.88, 0.8)], 28), faces[face], [x, y, z]);
    batch.put(new CylinderGeometry(r * 0.92, r * 0.9, 0.1, 20), faces.soil, [x, y + high * 0.86, z]);
    return [x, y + high * 0.86, z];
  };

  return {
    /** The big one with split leaves, `tall` from its soil */
    monstera: (batch: Batch, at: Place, tall: number) => {
      const random = dice(7), [x, y, z] = pot(batch, at, 7.5, 13, 'basket'), LEAVES = 15;
      for (let i = 0; i < LEAVES; i++) {
        const share = i / (LEAVES - 1), yaw = i * 2.4 + random(-0.2, 0.2), out = 4 + (1 - share) * 9 + random(0, 3), high = tall * (0.3 + share * 0.62);
        const end = new Vector3(x + Math.sin(yaw) * out, y + high, z + Math.cos(yaw) * out);
        batch.put(tube([new Vector3(x + Math.sin(yaw), y, z + Math.cos(yaw)), new Vector3(x + Math.sin(yaw) * out * 0.35, y + high * 0.6, z + Math.cos(yaw) * out * 0.35), end], 0.28), faces.stem);
        const size = random(10, 13.5);
        batch.put(leaf({ long: size, wide: size, up: random(0.1, 0.5), droop: random(1, 1.5), fold: 0.18, belly: 0 }), faces.split, end.toArray(), [0, yaw, 0]);
      }
    },
    /** Tall banded blades, straight up */
    snake: (batch: Batch, at: Place) => {
      const random = dice(19), [x, y, z] = pot(batch, at, 4.4, 6.4, 'cream');
      for (let i = 0; i < 11; i++) {
        const yaw = i * 2.4, out = 0.4 + (i / 11) * 2.4;
        batch.put(leaf({ long: random(11, 19), wide: 2.5, up: 1.5 - out * 0.06, droop: random(-0.05, 0.16), fold: 0.35, belly: 0.72 }), faces.blade,
          [x + Math.sin(yaw) * out, y, z + Math.cos(yaw) * out], [0, yaw, 0]);
      }
    },
    /** A fountain of thin striped leaves, `size` long */
    spider: (batch: Batch, at: Place, size: number, face: 'clay' | 'glaze' = 'glaze') => {
      const random = dice(23), [x, y, z] = pot(batch, at, size * 0.36, size * 0.55, face);
      for (let i = 0; i < 38; i++) batch.put(
        leaf({ long: size * random(0.7, 1.15), wide: size * 0.1, up: random(0.8, 1.45), droop: random(1.6, 2.7), fold: 0.4, belly: 0.7 }), faces.strap, [x, y, z], [0, i * 2.4, 0]);
    },
    /** Vines of heart-shaped leaves that hang over the front of whatever it is on: `drops` is how far each falls */
    trailing: (batch: Batch, at: Place, drops: number[], face: 'clay' | 'glaze' | 'cream' = 'clay') => {
      const random = dice(31), [x, y, z] = pot(batch, at, 2.7, 3.8, face);
      const hang = (place: Vector3, yaw: number) => {
        const size = random(2, 3);
        batch.put(leaf({ long: size, wide: size * 0.85, up: random(-0.1, 0.5), droop: random(0.9, 1.5), belly: 0.6 }), faces.heart, place.toArray(), [0, yaw, 0]);
      };
      for (let i = 0; i < 16; i++) hang(new Vector3(x, y + random(0.2, 1.6), z), i * 2.4);
      drops.forEach((drop, i) => {
        const across = ((i + 0.5) / drops.length - 0.5) * 9, out = 4.6 + random(0, 0.8);
        const vine = new CatmullRomCurve3([
          new Vector3(x, y, z), new Vector3(x + across * 0.4, y + 1.6, z + 2.4), new Vector3(x + across * 0.8, y - 1.5, z + out),
          new Vector3(x + across + random(-1, 1), y - drop * 0.55, z + out + 0.3), new Vector3(x + across * 1.2 + random(-1, 1), y - drop, z + out - 0.2)
        ]);
        batch.put(new TubeGeometry(vine, 30, 0.1, 5), faces.stem);
        const count = Math.round(drop / 1.1) + 3;
        for (let n = 1; n <= count; n++) hang(vine.getPoint(n / count), n * 2.1 + random(-0.4, 0.4));
      });
    },
    /** A ribbed cactus with an arm or two and a flower */
    cactus: (batch: Batch, at: Place, size: number) => {
      const [x, y, z] = pot(batch, at, size * 0.36, size * 0.4, 'clay');
      const ribbed = (r: number, high: number) => {
        const body = new SphereGeometry(1, 48, 20), p = body.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const push = 1 + Math.cos(Math.atan2(p.getZ(i), p.getX(i)) * 12) * 0.07;
          p.setXYZ(i, p.getX(i) * r * push, p.getY(i) * high, p.getZ(i) * r * push);
        }
        body.computeVertexNormals();
        return body;
      };
      batch.put(ribbed(size * 0.21, size * 0.5), faces.cactus, [x, y + size * 0.42, z]);
      batch.put(ribbed(size * 0.1, size * 0.22), faces.cactus, [x + size * 0.27, y + size * 0.5, z], [0, 0, -0.35]);
      batch.put(ribbed(size * 0.08, size * 0.15), faces.cactus, [x - size * 0.24, y + size * 0.34, z], [0, 0, 0.45]);
      for (let i = 0; i < 8; i++) batch.put(leaf({ long: size * 0.14, wide: size * 0.09, up: 0.9, droop: 0.5 }), faces.flower, [x, y + size * 0.9, z], [0, (i * Math.PI) / 4, 0]);
    },
    /** Dried pampas grass in a tall vase */
    pampas: (batch: Batch, at: Place, tall: number) => {
      const random = dice(71), [x, y, z] = pot(batch, at, tall * 0.11, tall * 0.36, 'cream');
      for (let i = 0; i < 7; i++) {
        const yaw = i * 2.4, out = random(2, 5), high = tall * random(0.3, 0.42), tip = new Vector3(x + Math.sin(yaw) * out, y + high, z + Math.cos(yaw) * out);
        batch.put(tube([new Vector3(x, y, z), new Vector3(x + Math.sin(yaw) * out * 0.4, y + high * 0.6, z + Math.cos(yaw) * out * 0.4), tip], 0.12), faces.stalk);
        for (const turn of [0, Math.PI / 2]) batch.put(leaf({ long: tall * 0.34, wide: tall * 0.13, up: 1.35, droop: 0.7, fold: 0, belly: 0 }).rotateY(turn * 0.35), faces.plume, tip.toArray(), [0, yaw + turn * 0.4, 0]);
      }
    },
    /** Fat leaves in a rosette */
    succulent: (batch: Batch, at: Place, size: number) => {
      const [x, y, z] = pot(batch, at, size * 0.42, size * 0.5, 'glaze');
      for (let i = 0; i < 24; i++) batch.put(
        leaf({ long: size * (0.2 + 0.014 * i), wide: size * 0.24, up: 1.35 - i * 0.045, droop: -0.35, fold: 0.5, belly: 1.3 }), faces.heart, [x, y + size * 0.05, z], [0, i * 2.4, 0]);
    },
    /** A trailing one in a knotted hanger, from a hook at a point down to its pot */
    hanging: (batch: Batch, hook: Place, down: number, plants: { trailing: (batch: Batch, at: Place, drops: number[], face?: 'cream') => void }) => {
      const [x, y, z] = hook, low = y - down;
      for (let i = 0; i < 4; i++) {
        const turn = (i * Math.PI) / 2 + 0.4, side = new Vector3(Math.sin(turn) * 3, 0, Math.cos(turn) * 3);
        batch.put(tube([new Vector3(x, y, z), new Vector3(x + side.x, low + 3.8, z + side.z), new Vector3(x + side.x * 0.75, low, z + side.z * 0.75), new Vector3(x, low - 1.2, z), new Vector3(x, low - 5, z)], 0.12), faces.cord);
      }
      plants.trailing(batch, [x, low, z], [9, 14, 8, 17, 11], 'cream');
    },
    dispose: () => {
      for (const picture of pictures) picture.dispose();
      for (const face of Object.values(faces)) face.dispose();
    }
  };
};
