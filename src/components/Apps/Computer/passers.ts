// Who and what goes by outside the windows when something in the room is
// tapped: a hot-air balloon, an airliner, a toucan, a rocket and a
// shooting star. They cross whichever window is in view, along the lines the
// visitor sees it by, so they are never missed. Only outside.ts imports this.
import {
  BoxGeometry, ConeGeometry, CylinderGeometry, Group, LatheGeometry, Mesh, Quaternion, SphereGeometry, TorusGeometry, Vector2, Vector3, type BufferGeometry, type Camera, type ShaderMaterial
} from 'three';
import { clayMaterial, createClay, type Clay, type Opening, type Weather } from './clay';
import { OUTSIDE as O } from './palette';

export type Passer = 'balloon' | 'plane' | 'toucan' | 'rocket' | 'star';

/** How each goes: seconds it takes, how far beyond the window, and where across it (-1 to 1) and up it (-1 to 1) it starts and ends */
const WAYS: Record<Passer, { long: number; deep: number; from: [number, number]; to: [number, number] }> = {
  balloon: { long: 10, deep: 60, from: [-1.35, -0.62], to: [1.35, 0.12] },
  plane: { long: 5.5, deep: 62, from: [-1.7, -0.05], to: [1.7, 0.32] },
  toucan: { long: 4.6, deep: 42, from: [1.5, 0.05], to: [-1.5, 0.45] },
  rocket: { long: 4, deep: 70, from: [-0.35, -1.6], to: [0.1, 1.9] },
  star: { long: 1.7, deep: 520, from: [-1.3, 1.05], to: [1.3, 0.2] }
};

/** How big each is, of how big it is modelled */
const SIZES: Partial<Record<Passer, number>> = { balloon: 0.72, plane: 0.62, rocket: 0.72 };

/** Builds one, nose along z; hands back what moves on it */
const MODELS: Record<Passer, (body: Clay, limb: (at: [number, number, number], shape: (clay: Clay) => void) => void) => void> = {
  // Striped down its panels, lit from inside at night by its own flame. Nobody is in it: a face at the window was creepy (Alex)
  balloon: (body, limb) => {
    const TOP = 9.2, shape = Array.from({ length: 19 }, (_, i) => {
      const a = (i / 18) * Math.PI, low = Math.max(0, -Math.cos(a));
      return new Vector2(Math.max(0.01, Math.sin(a) * 6.6 * (1 - low * 0.12) + (i === 18 ? 0 : low ** 4 * 1.5)), Math.cos(a) * (a < Math.PI / 2 ? 6.6 : 8.6) + TOP - 6.6);
    }).filter(p => p.y > -5.6).reverse();
    const PANELS = 12, inks = [O.red, O.eye, O.orange, O.eye, O.blue, O.eye];
    for (let i = 0; i < PANELS; i++)
      body.put(new LatheGeometry(shape, 5, (i / PANELS) * Math.PI * 2, (Math.PI * 2) / PANELS), inks[i % inks.length], [0, 0, 0], { dark: 0.3, glow: 0.92 });
    body.put(new TorusGeometry(2.1, 0.22, 8, 28).rotateX(Math.PI / 2), O.stone, [0, -5.5, 0]);
    for (const x of [-1, 1]) for (const z of [-1, 1]) {
      const foot = new Vector3(x * 1.15, -9.1, z * 1.15), head = new Vector3(x * 1.5, -5.5, z * 1.5), line = head.clone().sub(foot), long = line.length();
      const rope = new CylinderGeometry(0.07, 0.07, long, 6).applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), line.normalize()));
      body.put(rope, O.bark, foot.add(head).multiplyScalar(0.5).toArray());
    }
    body.put(new BoxGeometry(2.5, 2.1, 2.5), O.plank, [0, -10.1, 0], { dark: 0.35 });
    body.put(new BoxGeometry(2.8, 0.35, 2.8), O.bark, [0, -9, 0]);
    body.put(new BoxGeometry(2.6, 0.2, 2.6), O.plankDark, [0, -10.2, 0]);
    for (const x of [-1, 1]) body.put(new SphereGeometry(0.42, 10, 8), O.horn, [x * 1.4, -10.2, 0.5], { size: [0.8, 1.3, 0.8] });
    limb([0, -7.6, 0], clay => clay.put(new ConeGeometry(0.5, 2.4, 14).translate(0, 1.2, 0), O.yellow, [0, 0, 0], { glow: 1 }));
  },
  plane: body => {
    body.put(new CylinderGeometry(1.7, 1.7, 20, 20).rotateX(Math.PI / 2), O.eye, [0, 0, 0], { dark: 0.2 });
    body.put(new SphereGeometry(1.7, 20, 14), O.eye, [0, 0, 10], { size: [1, 1, 1.8] });
    body.put(new ConeGeometry(1.7, 7, 20).rotateX(-Math.PI / 2), O.eye, [0, 0.4, -13.4]);
    body.put(new CylinderGeometry(1.74, 1.74, 18, 20, 1, true, Math.PI * 0.3, Math.PI * 0.12).rotateX(Math.PI / 2), O.blue, [0, 0, 0]);
    for (const side of [-1, 1]) {
      body.put(new BoxGeometry(15, 0.4, 4), O.stone, [side * 8, -0.7, -1.4], { turn: [0, side * 0.42, side * 0.08] });
      body.put(new BoxGeometry(5, 0.3, 2.2), O.stone, [side * 3, 0.8, -14.6], { turn: [0, side * 0.45, 0] });
      body.put(new CylinderGeometry(0.95, 0.8, 3.6, 16).rotateX(Math.PI / 2), O.red, [side * 5.6, -1.9, 0.6]);
      body.put(new SphereGeometry(0.4, 8, 6), side > 0 ? O.green : O.red, [side * 14.6, -0.1, -4.6], { glow: 1 });
    }
    body.put(new BoxGeometry(0.4, 6, 3.4), O.red, [0, 3.6, -14.6], { turn: [-0.45, 0, 0] });
    for (let i = 0; i < 12; i++) for (const side of [-1, 1]) body.put(new SphereGeometry(0.28, 6, 5), O.glass, [side * 1.62, 0.45, 7 - i * 1.25], { glow: 1 });
  },
  toucan: (body, limb) => {
    body.put(new SphereGeometry(1.7, 24, 18), O.black, [0, 0, 0], { size: [1, 1, 1.9] });
    body.put(new SphereGeometry(1.35, 20, 14), O.black, [0, 0.9, 3]);
    body.put(new SphereGeometry(1.1, 18, 12), O.eye, [0, 0.3, 3.3]);
    body.put(new SphereGeometry(0.85, 20, 14), O.beak, [0, 0.8, 5.8], { size: [0.75, 1.1, 2.7] });
    body.put(new SphereGeometry(0.5, 12, 8), O.black, [0, 0.5, 7.8], { size: [0.7, 0.9, 1] });
    for (const side of [-1, 1]) {
      body.put(new SphereGeometry(0.42, 12, 8), O.blue, [side * 1.05, 1.3, 3.7]);
      body.put(new SphereGeometry(0.2, 8, 6), O.black, [side * 1.4, 1.35, 3.85]);
      limb([side * 1.2, 0.5, 0.6], clay => clay.put(new SphereGeometry(1, 20, 12), O.black, [side * 3.1, 0, -0.4], { size: [3.5, 0.22, 1.7] }));
    }
    body.put(new BoxGeometry(1.7, 0.25, 4.4), O.black, [0, 0.1, -4.6]);
    body.put(new BoxGeometry(1.2, 0.3, 1.2), O.red, [0, -0.3, -2.9]);
  },
  rocket: body => {
    body.put(new CylinderGeometry(2.5, 2.2, 10, 24).rotateX(Math.PI / 2), O.eye, [0, 0, 0]);
    body.put(new SphereGeometry(2.5, 24, 16), O.red, [0, 0, 5], { size: [1, 1, 2.1] });
    body.put(new TorusGeometry(1.2, 0.35, 10, 24).rotateX(Math.PI / 2), O.stone, [0, 2.4, 1.6]);
    body.put(new SphereGeometry(1.15, 16, 10), O.glass, [0, 2.1, 1.6], { size: [1, 0.5, 1], glow: 1 });
    for (let i = 0; i < 3; i++) {
      const a = Math.PI / 2 + (i * Math.PI * 2) / 3;
      body.put(new BoxGeometry(3.6, 0.5, 4), O.red, [Math.cos(a) * 3.2, Math.sin(a) * 3.2, -4.4], { turn: [0, 0, a] });
    }
    body.put(new ConeGeometry(1.9, 9, 20).rotateX(-Math.PI / 2), O.orange, [0, 0, -9], { glow: 1 });
    body.put(new ConeGeometry(1.2, 6, 16).rotateX(-Math.PI / 2), O.yellow, [0, 0, -7.6], { glow: 1 });
  },
  star: body => {
    body.put(new SphereGeometry(3.2, 16, 12), O.sun, [0, 0, 0], { glow: 1 });
    body.put(new ConeGeometry(2.7, 74, 16, 1, true).rotateX(-Math.PI / 2), O.sun, [0, 0, -37], { glow: 1 });
  }
};

export const createPassers = (parent: Group, weather: Weather, openings: Opening[]) => {
  const material: ShaderMaterial = clayMaterial(weather, { value: 1 }), shapes: BufferGeometry[] = [];
  const UP = new Vector3(0, 1, 0);
  type Going = { group: Group; limbs: Group[]; t: number; kind: Passer; from: Vector3; to: Vector3 };
  const made = new Map<Passer, Going>();
  const mesh = (into: Group, clay: Clay) => {
    const shape = clay.fire(), one = new Mesh(shape, material);
    shapes.push(shape);
    one.renderOrder = 1;
    into.add(one);
  };
  const make = (kind: Passer) => {
    const group = new Group(), limbs: Group[] = [], body = createClay();
    MODELS[kind](body, (at, shape) => {
      const limb = new Group(), clay = createClay();
      limb.position.set(...at);
      shape(clay);
      mesh(limb, clay);
      group.add(limb);
      limbs.push(limb);
    });
    mesh(group, body);
    group.scale.setScalar(SIZES[kind] ?? 1);
    group.visible = false;
    parent.add(group);
    const going: Going = { group, limbs, t: -1, kind, from: new Vector3(), to: new Vector3() };
    made.set(kind, going);
    return going;
  };
  const inward = new Vector3(), across = new Vector3(), eye = new Vector3();
  /** Where the eye sees a spot in the window, `deep` beyond it */
  const beyond = ({ middle, half, yaw }: Opening, [u, v]: [number, number], deep: number, into: Vector3) => {
    inward.set(0, 0, 1).applyAxisAngle(UP, yaw);
    across.set(1, 0, 0).applyAxisAngle(UP, yaw);
    into.copy(middle).addScaledVector(across, u * half[0]).setY(middle.y + v * half[1]);
    const away = Math.max(12, eye.clone().sub(middle).dot(inward));
    return into.sub(eye).multiplyScalar((away + deep) / away).add(eye);
  };
  return {
    /** False if it is out already */
    send: (kind: Passer, camera: Camera) => {
      const going = made.get(kind) ?? make(kind);
      if (going.t >= 0) return false;
      eye.copy(camera.position);
      // Whichever window is nearest the middle of the view
      const off = (o: Opening) => {
        const p = o.middle.clone().project(camera);
        return p.z > 1 ? Infinity : Math.hypot(p.x, p.y);
      };
      const opening = [...openings].sort((a, b) => off(a) - off(b))[0], { deep, from, to } = WAYS[kind];
      beyond(opening, from, deep, going.from);
      beyond(opening, to, deep, going.to);
      going.t = 0;
      return true;
    },
    /** True while anything is out */
    step: (dt: number) => {
      let out = false;
      for (const going of made.values()) {
        if (going.t < 0) continue;
        const { group, limbs, kind, from, to } = going, { long } = WAYS[kind];
        going.t += dt;
        out = true;
        group.visible = going.t < long;
        const t = going.t / long;
        if (kind === 'balloon') {
          // Upright whichever way it goes, turning and swinging a little, its flame coming in puffs
          group.position.lerpVectors(from, to, t).y += Math.sin(going.t * 0.9) * 1.2;
          group.rotation.set(0, going.t * 0.16, Math.sin(going.t * 1.1) * 0.035);
          const puff = Math.max(0, Math.sin((going.t - 0.1) * 2.4));
          limbs[0].scale.set(1, 0.15 + puff * (0.85 + Math.sin(going.t * 40) * 0.12), 1);
        } else {
          group.position.lerpVectors(from, to, kind === 'rocket' ? t ** 1.7 : t);
          group.lookAt(to);
          if (kind === 'toucan') {
            group.position.y += Math.sin(going.t * 4) * 1.6;
            limbs.forEach((wing, i) => { wing.rotation.z = (i ? 1 : -1) * (Math.sin(going.t * 13) * 0.75 + 0.15); });
          }
        }
        if (t >= 1) going.t = -1;
      }
      return out;
    },
    dispose: () => {
      shapes.forEach(s => s.dispose());
      material.dispose();
      for (const { group } of made.values()) group.removeFromParent();
    }
  };
};
