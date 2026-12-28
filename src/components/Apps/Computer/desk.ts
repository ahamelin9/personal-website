// What else is on the desk: the round mouse that came with the computer, and
// the two cords. Only scene.ts imports this (it touches three).
import {
  BoxGeometry, BufferGeometry, CanvasTexture, CatmullRomCurve3, Group, Material, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, SRGBColorSpace,
  SphereGeometry, TubeGeometry, Vector3
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { SCENE_COLOURS, type CaseColour } from './palette';

const CORD = 0.11;
/** The keyboard's long cord, wound into a neat bundle beside the computer: its middle and half its size */
export const COIL = { x: 14.6, z: -8.6, wide: 2.9, deep: 1.7 };
const TURNS = 4;
/** The mouse: where its middle rests, and half its size each way */
export const MOUSE = { x: 15.6, z: 0.6, r: 2.05, high: 0.72 };

export interface DeskModel {
  object: Group;
  /** What a tap can land on, so nothing behind the mouse is pressed through it */
  targets: Mesh[];
  /** Slides the mouse, its cord with it, this far from where it rests; its button is down while `pressed` */
  moveMouse: (x: number, z: number, pressed: boolean) => void;
  /** Whether a point on it (in the world) is its button, at the front, rather than the rest */
  onButton: (point: Vector3) => boolean;
  setColour: (colour: CaseColour) => void;
  dispose: () => void;
}

/** The frosted middle of the mouse from above: waisted, with the tinted sides showing either side of it */
const mouseTop = () => {
  const SIZE = 512, canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const c = canvas.getContext('2d');
  if (c) {
    const at = (v: number) => (v + 1) * (SIZE / 2);
    const outline = new Path2D();
    outline.moveTo(at(-0.72), at(-1));
    outline.bezierCurveTo(at(-0.75), at(-0.55), at(-0.42), at(-0.45), at(-0.44), at(-0.05));
    outline.bezierCurveTo(at(-0.46), at(0.3), at(-0.86), at(0.35), at(-0.8), at(1));
    outline.lineTo(at(0.8), at(1));
    outline.bezierCurveTo(at(0.86), at(0.35), at(0.46), at(0.3), at(0.44), at(-0.05));
    outline.bezierCurveTo(at(0.42), at(-0.45), at(0.75), at(-0.55), at(0.72), at(-1));
    outline.closePath();
    c.fillStyle = SCENE_COLOURS.frost;
    c.fill(outline);
    c.save();
    c.clip(outline);
    // The ring its ball sits in and the ball itself, faint through the frosting
    const disc = (y: number, r: number, ink: string, strength: number) => {
      const shade = c.createRadialGradient(at(0), at(y), SIZE * r * 0.2, at(0), at(y), SIZE * r);
      shade.addColorStop(0, ink);
      shade.addColorStop(0.86, ink);
      shade.addColorStop(1, SCENE_COLOURS.frost);
      c.globalAlpha = strength;
      c.fillStyle = shade;
      c.beginPath();
      c.arc(at(0), at(y), SIZE * r, 0, Math.PI * 2);
      c.fill();
    };
    disc(0.16, 0.36, SCENE_COLOURS.groove, 0.5);
    disc(0.16, 0.29, SCENE_COLOURS.frost, 0.75);
    disc(0.16, 0.19, SCENE_COLOURS.groove, 0.55);
    // The edge of its one button: a dark line with the light catching under it
    c.globalAlpha = 1;
    for (const [ink, drop, wide] of [[SCENE_COLOURS.inside, 0, 4], [SCENE_COLOURS.lamp, 0.02, 4]] as const) {
      c.strokeStyle = ink;
      c.lineWidth = wide;
      c.beginPath();
      c.moveTo(at(-0.8), at(-0.62 + drop));
      c.quadraticCurveTo(at(0), at(-0.36 + drop), at(0.8), at(-0.62 + drop));
      c.stroke();
    }
    // The dimple that says which way is up
    const dimple = c.createRadialGradient(at(-0.03), at(-0.27), 2, at(0), at(-0.24), SIZE * 0.07);
    dimple.addColorStop(0, SCENE_COLOURS.groove);
    dimple.addColorStop(0.8, SCENE_COLOURS.frost);
    dimple.addColorStop(1, SCENE_COLOURS.lamp);
    c.fillStyle = dimple;
    c.beginPath();
    c.arc(at(0), at(-0.24), SIZE * 0.07, 0, Math.PI * 2);
    c.fill();
    c.restore();
    // Where the cover meets the sides
    c.strokeStyle = SCENE_COLOURS.groove;
    c.lineWidth = 7;
    c.stroke(outline);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
};

/** Out of the keyboard's left end, along behind it, round into the bundle, then up to the computer's side */
const keyboardCord = (from: Vector3, to: Vector3, coilX: number) => {
  const behind = from.z - 0.75;
  const points = [
    from, from.clone().add(new Vector3(-0.9, -0.12, -0.02)), new Vector3(from.x - 1.1, CORD + 0.06, behind + 0.2), new Vector3(from.x + 0.4, CORD, behind),
    new Vector3(0, CORD, behind), new Vector3(coilX - 5, CORD, behind), new Vector3(coilX - 2.4, CORD, COIL.z + COIL.deep + 0.6)
  ];
  // Each turn lies just inside the one before. Squarer than an ellipse, as a wound cord is
  const steps = 28, flat = (v: number) => Math.sign(v) * Math.abs(v) ** 0.8;
  for (let i = 0; i <= TURNS * steps + steps * 0.35; i++) {
    const turn = i / steps, angle = -Math.PI * 0.6 + turn * Math.PI * 2, inset = turn * (CORD * 2 + 0.03);
    points.push(new Vector3(coilX + flat(Math.cos(angle)) * (COIL.wide - inset), CORD, COIL.z - flat(Math.sin(angle)) * (COIL.deep - inset)));
  }
  points.push(new Vector3(coilX - 1.2, 0.5, COIL.z + 0.1), new Vector3(coilX - 2.6, 1.1, COIL.z + 0.5), new Vector3(to.x + 0.9, to.y - 0.1, to.z), to);
  return new CatmullRomCurve3(points, false, 'centripetal');
};

/** `closer`: how much nearer to the keyboard the mouse and the bundle are, beside a shorter one */
export const buildDesk = (keyboardSocket: Vector3, mouseSocket: Vector3, machineSocket: Vector3, closer = 0): DeskModel => {
  const mouseX = MOUSE.x - closer, coilX = COIL.x - closer;
  const object = new Group();
  const geometries = new Set<BufferGeometry>();
  const add = (geometry: BufferGeometry, material: Material, parent: Group = object) => {
    geometries.add(geometry);
    const mesh = new Mesh(geometry, material);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const cordFace = new MeshStandardMaterial({ color: SCENE_COLOURS.cord, roughness: 0.4 });
  const plugFace = new MeshStandardMaterial({ color: SCENE_COLOURS.front, roughness: 0.4 });
  const rubber = new MeshStandardMaterial({ color: SCENE_COLOURS.rubber, roughness: 0.9 });
  const sides = new MeshPhysicalMaterial({ color: SCENE_COLOURS.frost, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.03 });
  const top = mouseTop();
  const cover = new MeshPhysicalMaterial({ map: top, alphaTest: 0.5, roughness: 0.4, clearcoat: 0.7, clearcoatRoughness: 0.12 });

  // ---- The mouse: a tinted pebble, with the frosted cover a hair outside it
  const mouse = new Group();
  mouse.position.set(mouseX, MOUSE.high * 0.86, MOUSE.z);
  mouse.rotation.y = -0.12;
  object.add(mouse);
  const pebble = add(new SphereGeometry(1, 64, 40), sides, mouse);
  pebble.scale.set(MOUSE.r, MOUSE.high, MOUSE.r);
  const lid = new SphereGeometry(1.008, 96, 48, 0, Math.PI * 2, 0, Math.PI * 0.62);
  // Laid on from straight above
  const at = lid.attributes.position, uv = lid.attributes.uv;
  for (let i = 0; i < at.count; i++) uv.setXY(i, (at.getX(i) / 1.01 + 1) / 2, (1 - at.getZ(i) / 1.01) / 2);
  const lidMesh = add(lid, cover, mouse);
  lidMesh.scale.copy(pebble.scale);
  lidMesh.castShadow = false;
  object.updateMatrixWorld(true);

  // ---- The cords, each with a plug where it goes in
  const plug = (where: Vector3, side: number) => {
    const body = add(new RoundedBoxGeometry(0.8, 0.34, 0.46, 3, 0.1), plugFace);
    body.position.copy(where).x += side * 0.35;
  };
  add(new TubeGeometry(keyboardCord(keyboardSocket, machineSocket, coilX), 460, CORD, 10), cordFace);
  plug(machineSocket, 1);
  plug(keyboardSocket, keyboardSocket.x < 0 ? -1 : 1);
  const tie = add(new RoundedBoxGeometry(1.3, 0.32, 0.3, 3, 0.1), rubber);
  tie.position.set(coilX + COIL.wide - 0.45, 0.15, COIL.z);

  const mouseCord = (nose: Vector3) => new CatmullRomCurve3([
    nose, nose.clone().add(new Vector3(0.1, -0.2, -0.8)), new Vector3(nose.x + 0.5, CORD, nose.z - 2.2),
    new Vector3(mouseSocket.x + 2.4, CORD, mouseSocket.z - 0.9), new Vector3(mouseSocket.x + 1.2, mouseSocket.y - 0.12, mouseSocket.z - 0.1), mouseSocket
  ], false, 'centripetal');
  const nose = () => mouse.localToWorld(new Vector3(0, -0.12, -MOUSE.r + 0.05));
  const tail = add(new TubeGeometry(mouseCord(nose()), 90, CORD, 10), cordFace);
  // A tiny metal collar where it leaves the mouse
  const collar = add(new BoxGeometry(0.34, 0.22, 0.3), plugFace);
  collar.position.copy(nose());
  pebble.name = 'mouse';
  // It has a soft shadow of its own (scene.ts); in the lamp's, every slide would mean drawing everyone's shadow again
  for (const mesh of [pebble, tail, collar]) mesh.castShadow = false;

  return {
    object,
    targets: [pebble],
    moveMouse: (x, z, pressed) => {
      mouse.position.set(mouseX + x, MOUSE.high * 0.86 - (pressed ? 0.03 : 0), MOUSE.z + z);
      mouse.rotation.x = pressed ? -0.03 : 0;
      mouse.updateMatrixWorld(true);
      collar.position.copy(nose());
      geometries.delete(tail.geometry);
      tail.geometry.dispose();
      tail.geometry = new TubeGeometry(mouseCord(nose()), 90, CORD, 10);
      geometries.add(tail.geometry);
    },
    onButton: point => mouse.worldToLocal(point.clone()).z < -MOUSE.r * 0.1,
    setColour: colour => { sides.color.set(colour.tint); },
    dispose: () => {
      geometries.forEach(g => g.dispose());
      top.dispose();
      for (const m of [cordFace, plugFace, rubber, sides, cover]) m.dispose();
    }
  };
};
