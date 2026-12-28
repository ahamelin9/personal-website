// The steel box under the picture tube, and the works that stand on its lid:
// the disk, the green board with the computer on it, the brown one that makes
// the high voltage, and the fan behind. Only insides.ts imports this (it
// touches three).
import { BoxGeometry, CylinderGeometry, ExtrudeGeometry, Shape, TorusGeometry } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { resistor, wire, type Paint, type Put } from './insides';

/** The top of the lid, and of a board on its stand-offs */
const LID = 4.75, DECK = LID + 0.36;

/** A box whose picture keeps its size on every side, whatever the side's shape: one of it to every `size` */
export const tiled = (w: number, h: number, d: number, size = 0.75) => {
  const geometry = new BoxGeometry(w, h, d), uv = geometry.attributes.uv;
  const sides = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let i = 0; i < uv.count; i++) {
    const [across, up] = sides[Math.floor(i / 4)];
    uv.setXY(i, (uv.getX(i) * across) / size, (uv.getY(i) * up) / size);
  }
  return geometry;
};

export const buildWorks = (put: Put) => {
  const box = (w: number, h: number, d: number) => new BoxGeometry(w, h, d);
  const upright = (r: number, h: number, round = 24) => new CylinderGeometry(r, r, h, round);

  /** A chip with its legs down both long sides, or all four */
  const chip = (x: number, z: number, w: number, d: number, square = false) => {
    put(new RoundedBoxGeometry(w, 0.2, d, 1, 0.03), 'chip', [x, DECK + 0.17, z]);
    for (let i = 0.12; i < w - 0.05; i += 0.17) for (const side of [-1, 1]) put(box(0.07, 0.1, 0.14), 'steel', [x - w / 2 + i, DECK + 0.07, z + side * (d / 2 + 0.05)]);
    if (square) for (let i = 0.12; i < d - 0.05; i += 0.17) for (const side of [-1, 1]) put(box(0.14, 0.1, 0.07), 'steel', [x + side * (w / 2 + 0.05), DECK + 0.07, z - d / 2 + i]);
  };
  /** A capacitor: a sleeved can with its stripe and its scored metal top */
  const can = (x: number, z: number, r: number, h: number, paint: Paint) => {
    put(upright(r, h), paint, [x, DECK + h / 2, z]);
    put(upright(r * 0.86, 0.03), 'steel', [x, DECK + h + 0.01, z]);
    put(box(r * 1.5, 0.015, 0.03), 'dull', [x, DECK + h + 0.03, z]);
    put(box(0.03, 0.015, r * 1.5), 'dull', [x, DECK + h + 0.03, z]);
    put(new CylinderGeometry(r + 0.012, r + 0.012, h * 0.94, 8, 1, true, 0.2, 0.7), 'white', [x, DECK + h / 2, z]);
  };
  const screw = (x: number, y: number, z: number) => {
    put(upright(0.17, 0.07, 18), 'steel', [x, y, z]);
    put(box(0.24, 0.02, 0.05), 'black', [x, y + 0.04, z], [0, x + z, 0]);
    put(box(0.05, 0.02, 0.24), 'black', [x, y + 0.04, z], [0, x + z, 0]);
  };
  const plug = (x: number, z: number, pins: number, across: boolean) => {
    const long = pins * 0.2 + 0.16;
    put(box(across ? long : 0.42, 0.42, across ? 0.42 : long), 'white', [x, DECK + 0.21, z]);
    put(box(across ? long - 0.12 : 0.24, 0.02, across ? 0.24 : long - 0.12), 'black', [x, DECK + 0.43, z]);
  };

  // ---- The box: holes all over, folded edges, a seam and its screws
  put(tiled(14, 1.9, 11), 'sheet', [0, LID - 0.95, -6.7]);
  for (const x of [-1, 1]) {
    put(box(0.34, 0.1, 11.1), 'steel', [x * 6.88, LID + 0.03, -6.7]);
    put(box(0.1, 0.42, 11.1), 'steel', [x * 7.02, LID - 0.16, -6.7]);
    for (const z of [-2, -5.1, -8.3, -11.6]) screw(x * 6.86, LID + 0.11, z);
  }
  put(box(14.1, 0.1, 0.34), 'steel', [0, LID + 0.03, -12.08]);
  put(box(14.1, 0.42, 0.1), 'steel', [0, LID - 0.16, -12.22]);

  // ---- The hard disk, under the tube on the left
  const disk = { x: -4.5, z: -4.4 };
  put(new RoundedBoxGeometry(3.9, 0.72, 5.5, 2, 0.08), 'dull', [disk.x, LID + 0.46, disk.z]);
  put(new RoundedBoxGeometry(3.7, 0.2, 5.3, 2, 0.07), 'steel', [disk.x, LID + 0.88, disk.z]);
  put(box(2.5, 0.012, 1.7), 'label', [disk.x, LID + 0.99, disk.z + 0.9]);
  put(upright(1.1, 0.03, 40), 'dull', [disk.x, LID + 0.985, disk.z - 1.3]);
  for (const x of [-1.6, 1.6]) for (const z of [-2.4, 0, 2.4]) put(upright(0.1, 0.03, 12), 'black', [disk.x + x, LID + 0.985, disk.z + z]);

  // ---- The green board: the computer itself
  put(box(6.7, 0.1, 4.5), 'board', [-3.35, DECK - 0.05, -9.75]);
  for (const x of [-6.45, -0.25]) for (const z of [-7.75, -11.75]) {
    put(upright(0.14, 0.3, 12), 'gold', [x, LID + 0.16, z]);
    screw(x, DECK + 0.03, z);
  }
  // The processor under its finned heat sink, held by a wire clip
  put(box(1.9, 0.14, 1.9), 'chip', [-5.1, DECK + 0.09, -10.2]);
  put(box(1.7, 0.14, 1.7), 'dull', [-5.1, DECK + 0.23, -10.2]);
  for (let i = 0; i < 10; i++) put(box(0.07, 0.75, 1.7), 'steel', [-5.1 - 0.8 + i * 0.178, DECK + 0.66, -10.2]);
  put(wire([[-6.1, DECK + 0.1, -10.2], [-5.9, DECK + 1.08, -10.2], [-5.1, DECK + 1.12, -10.2], [-4.3, DECK + 1.08, -10.2], [-4.1, DECK + 0.1, -10.2]], 0.045, 40), 'gold');
  // Two sticks of memory standing in their sockets
  for (const z of [-8.05, -8.55]) {
    put(box(3.5, 0.2, 0.3), 'black', [-4.4, DECK + 0.1, z]);
    put(box(3.2, 0.78, 0.07), 'green', [-4.4, DECK + 0.55, z]);
    for (let i = 0; i < 4; i++) put(box(0.6, 0.42, 0.12), 'chip', [-5.55 + i * 0.77, DECK + 0.6, z]);
    for (let i = 0; i < 16; i++) put(box(0.1, 0.1, 0.09), 'gold', [-5.9 + i * 0.2, DECK + 0.22, z]);
  }
  chip(-2.8, -9.9, 1.25, 1.25, true);
  chip(-1.2, -9.4, 1.5, 0.6);
  chip(-1.2, -10.35, 1.5, 0.6);
  chip(-3.3, -11.3, 0.9, 0.5);
  // The battery that keeps the clock going
  put(upright(0.44, 0.1, 32), 'black', [-1.3, DECK + 0.05, -8.2]);
  put(upright(0.38, 0.14, 32), 'steel', [-1.3, DECK + 0.1, -8.2]);
  put(box(0.18, 0.03, 0.7), 'gold', [-1.3, DECK + 0.19, -8.1]);
  for (const [x, z] of [[-2.35, -8.05], [-2.35, -8.5], [-0.45, -11.1], [-0.45, -8.6]]) can(x, z, 0.16, 0.42, 'blue');
  for (let i = 0; i < 9; i++) put(box(0.18, 0.08, 0.1), i % 3 ? 'amber' : 'black', [-6.3 + (i % 3) * 0.28, DECK + 0.04, -11.35 + Math.floor(i / 3) * 0.2]);
  plug(-1.45, -11.6, 9, true);

  // ---- The brown board: the power, and the high voltage
  put(box(6, 0.12, 9), 'brown', [3.65, DECK - 0.06, -7.35]);
  for (const x of [0.9, 6.4]) for (const z of [-3.1, -11.6]) {
    put(upright(0.14, 0.3, 12), 'gold', [x, LID + 0.16, z]);
    screw(x, DECK + 0.03, z);
  }
  // The block the red lead comes from, with its two knobs and its ferrite core
  put(new RoundedBoxGeometry(2.1, 1.7, 1.9, 3, 0.16), 'black', [4.3, DECK + 0.85, -10.3]);
  put(new CylinderGeometry(0.62, 0.78, 0.75, 28), 'black', [4.3, DECK + 2, -10.3]);
  put(new CylinderGeometry(0.3, 0.42, 0.35, 20), 'red', [4.3, DECK + 2.5, -10.3]);
  for (const y of [0.55, 1.15]) {
    put(new CylinderGeometry(0.2, 0.2, 0.14, 18), 'white', [4.3, DECK + y, -11.3], [Math.PI / 2, 0, 0]);
    put(box(0.28, 0.05, 0.05), 'black', [4.3, DECK + y, -11.38]);
  }
  put(box(0.4, 1.5, 0.5), 'ferrite', [5.6, DECK + 0.75, -10.3]);
  for (const y of [0.25, 1.3]) put(box(0.6, 0.4, 0.5), 'ferrite', [5.3, DECK + y, -10.3]);
  put(box(1.1, 0.7, 0.015), 'warning', [4.3, DECK + 1.2, -9.34]);
  // The main transformer: a ferrite frame round a winding in yellow tape
  put(box(1.9, 0.34, 1.3), 'ferrite', [2.3, DECK + 0.2, -7.4]);
  put(box(1.9, 0.34, 1.3), 'ferrite', [2.3, DECK + 1.3, -7.4]);
  for (const x of [-1, 1]) put(box(0.3, 1.2, 1.3), 'ferrite', [2.3 + x * 0.8, DECK + 0.75, -7.4]);
  put(new RoundedBoxGeometry(1.24, 0.8, 1.72, 3, 0.14), 'yellow', [2.3, DECK + 0.75, -7.4]);
  for (const y of [0.42, 1.08]) put(new RoundedBoxGeometry(1.28, 0.07, 1.76, 2, 0.03), 'copper', [2.3, DECK + y, -7.4]);
  // Two heat sinks with the hot parts screwed to them
  for (const [x, z] of [[6.1, -8.2], [2.5, -9.4]]) {
    const along = z === -8.2;
    put(along ? box(0.12, 1.6, 2) : box(2, 1.3, 0.12), 'steel', [x, DECK + (along ? 0.8 : 0.65), z]);
    for (let i = 0; i < 7; i++) {
      const at = -0.9 + i * 0.3;
      if (along) put(box(0.34, 1.6, 0.05), 'steel', [x + 0.2, DECK + 0.8, z + at]);
      else put(box(0.05, 1.3, 0.34), 'steel', [x + at, DECK + 0.65, z - 0.2]);
    }
    for (const at of [-0.5, 0.5]) {
      const place: [number, number, number] = along ? [x - 0.14, DECK + 0.75, z + at] : [x + at, DECK + 0.6, z + 0.14];
      put(along ? box(0.16, 0.6, 0.5) : box(0.5, 0.6, 0.16), 'black', place);
      put(new CylinderGeometry(0.1, 0.1, 0.24, 12), 'steel', [place[0], place[1] + 0.15, place[2]], along ? [0, 0, Math.PI / 2] : [Math.PI / 2, 0, 0]);
    }
  }
  // The big capacitor and its smaller neighbours, a ring wound with copper, a fuse
  can(4.7, -7.5, 0.62, 1.5, 'black');
  can(4.6, -5.9, 0.36, 0.95, 'blue');
  can(5.55, -6.2, 0.3, 0.8, 'black');
  can(3.75, -6, 0.26, 0.7, 'black');
  can(1.2, -10.9, 0.26, 0.7, 'blue');
  can(1.85, -10.9, 0.26, 0.7, 'blue');
  can(2.5, -10.9, 0.2, 0.55, 'black');
  put(new TorusGeometry(0.42, 0.17, 12, 36), 'ferrite', [1.45, DECK + 0.6, -5.6], [0, 0.5, 0]);
  for (let i = 0; i < 18; i++) {
    const angle = 0.5 + i * 0.3;
    put(new TorusGeometry(0.21, 0.045, 6, 16).rotateY(Math.PI / 2).translate(0, 0, 0).rotateZ(angle + Math.PI / 2).translate(Math.cos(angle) * 0.42, Math.sin(angle) * 0.42, 0), 'copper', [1.45, DECK + 0.6, -5.6], [0, 0.5, 0]);
  }
  put(new CylinderGeometry(0.11, 0.11, 0.9, 14), 'white', [5.6, DECK + 0.2, -4.6], [0, 0, Math.PI / 2]);
  for (const x of [5.15, 6.05]) put(new CylinderGeometry(0.13, 0.13, 0.2, 14), 'steel', [x, DECK + 0.2, -4.6], [0, 0, Math.PI / 2]);
  for (let i = 0; i < 6; i++) resistor(put, [2.6 + (i % 3) * 0.95, DECK + 0.12, -4.4 - Math.floor(i / 3) * 0.4], [0, 0, 0]);
  for (let i = 0; i < 4; i++) resistor(put, [6.15, DECK + 0.12, -10.6 - i * 0.28], [0, 0, 0]);
  for (const [x, z] of [[3.3, -8.7], [3.7, -5.1], [1.2, -8.8]]) put(new CylinderGeometry(0.22, 0.22, 0.09, 18), 'amber', [x, DECK + 0.3, z], [Math.PI / 2, 0.6, 0]);
  plug(1.7, -9, 4, true);

  // ---- The fan behind, blowing out: a frame with a round hole, seven blades and a guard
  const FAN = { x: 0, y: 5.9, z: -14.7, half: 2.05 };
  const frame = new Shape();
  frame.moveTo(-FAN.half, -FAN.half);
  for (const [x, y] of [[1, -1], [1, 1], [-1, 1], [-1, -1]]) frame.lineTo(x * FAN.half, y * FAN.half);
  frame.holes.push(new Shape().absarc(0, 0, 1.86, 0, Math.PI * 2, true));
  put(new ExtrudeGeometry(frame, { depth: 0.9, bevelEnabled: false, curveSegments: 40 }), 'black', [FAN.x, FAN.y, FAN.z - 0.45]);
  put(upright(0.66, 0.8, 32), 'black', [FAN.x, FAN.y, FAN.z], [Math.PI / 2, 0, 0]);
  put(upright(0.5, 0.02, 32), 'label', [FAN.x, FAN.y, FAN.z - 0.41], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 7; i++) {
    const angle = (i / 7) * Math.PI * 2;
    put(new BoxGeometry(1.2, 0.86, 0.06).rotateX(0.65).translate(1.18, 0, 0).rotateZ(angle), 'ferrite', [FAN.x, FAN.y, FAN.z]);
  }
  for (const r of [0.7, 1.15, 1.6]) put(new TorusGeometry(r, 0.035, 6, 48), 'steel', [FAN.x, FAN.y, FAN.z - 0.52]);
  for (const angle of [Math.PI / 4, -Math.PI / 4]) put(new CylinderGeometry(0.04, 0.04, 5.2, 8), 'steel', [FAN.x, FAN.y, FAN.z - 0.5], [0, 0, angle]);
  for (const x of [-1, 1]) for (const y of [-1, 1]) put(new CylinderGeometry(0.16, 0.16, 0.1, 14), 'steel', [FAN.x + x * 1.8, FAN.y + y * 1.8, FAN.z - 0.5], [Math.PI / 2, 0, 0]);
  // The bracket it stands on, off the back of the box
  put(box(4.3, 0.1, 3), 'steel', [0, FAN.y - FAN.half - 0.05, -13.7]);
  for (const x of [-1, 1]) put(box(0.1, 0.7, 2.7), 'steel', [x * 2.1, FAN.y - FAN.half + 0.25, -13.6]);
  (['red', 'black'] as Paint[]).forEach((paint, i) => put(wire([[1.7, 7.7 - i * 0.15, -14.3], [2.1, 7.6, -13.4], [2.2 + i * 0.14, 6.6, -12.6], [1.7 + i * 0.2, DECK + 0.4, -9]], 0.06, 30), paint));

  // ---- Bundles of wire along the boards, tied every so often
  const harness: [number, number, number][] = [[0, DECK + 0.25, -11.4], [0.3, DECK + 0.35, -9.6], [0.15, DECK + 0.3, -7.4], [-0.6, LID + 0.6, -6.3], [-1.6, LID + 0.55, -5.8], [-2.5, LID + 0.55, -5.9]];
  (['red', 'yellow', 'black', 'black', 'blue'] as Paint[]).forEach((paint, i) => {
    const angle = (i / 5) * Math.PI * 2;
    put(wire(harness.map(([x, y, z]) => [x + Math.cos(angle) * 0.1, y + Math.sin(angle) * 0.1, z + Math.cos(angle) * 0.06]), 0.075, 50), paint);
  });
  for (const [x, z] of [[0.3, -9.6], [0.15, -7.4]]) put(new TorusGeometry(0.19, 0.04, 8, 20), 'white', [x, DECK + 0.33, z]);
};
