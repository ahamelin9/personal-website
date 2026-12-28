// What shows through the computer's shell: the picture tube with everything
// that hangs on it, here, and the box under it with the works on its lid, in
// works.ts. It never moves, so all the parts of one material are joined into
// one mesh. Only machine.ts imports this (it touches three).
import {
  BoxGeometry, BufferGeometry, CatmullRomCurve3, CylinderGeometry, LatheGeometry, MeshStandardMaterial, RepeatWrapping, SphereGeometry,
  TorusGeometry, TubeGeometry, Vector2, Vector3, type Object3D, type Texture
} from 'three';
import { PICTURE } from './crt';
import { SCENE_COLOURS } from './palette';
import { createBatch, drawCircuit, drawn, loft, patch, roundSlice, sliceAt, type Place, type Slice, type Turn } from './shapes';
import { buildWorks, tiled } from './works';

/** The tube, from the glass back to its neck, about its own middle */
const TUBE: Slice[] = [
  { z: -1.1, half: 7.95, top: 6.1, bottom: -6.1, square: 9 },
  { z: -2.6, half: 7.8, top: 5.95, bottom: -5.95, square: 8 },
  { z: -5, half: 6.1, top: 4.8, bottom: -4.8, square: 5 },
  { z: -7.4, half: 3.7, top: 3.1, bottom: -3.1, square: 3 },
  { z: -9.2, half: 1.9, top: 1.8, bottom: -1.8, square: 2.1 },
  { z: -10.4, half: 1, top: 1, bottom: -1, square: 2 },
  { z: -14.4, half: 0.95, top: 0.95, bottom: -0.95, square: 2 }
];

const createPaints = () => {
  const textures: Texture[] = [];
  const picture = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, repeat?: [number, number]) => {
    const texture = drawn(w, h, draw);
    if (repeat) {
      texture.wrapS = texture.wrapT = RepeatWrapping;
      texture.repeat.set(...repeat);
    }
    textures.push(texture);
    return texture;
  };
  const paint = (color: string, roughness: number, metalness = 0) => new MeshStandardMaterial({ color, roughness, metalness });
  const printed = (map: Texture, roughness: number, metalness = 0, bump = 0) =>
    new MeshStandardMaterial({ map, roughness, metalness, ...(bump && { bumpMap: map, bumpScale: bump }) });
  const C = SCENE_COLOURS;
  /** A paper label: a coloured band, then lines of small print and a bar code */
  const label = (band: string) => (c: CanvasRenderingContext2D) => {
    c.fillStyle = C.paper;
    c.fillRect(0, 0, 256, 160);
    c.fillStyle = band;
    c.fillRect(0, 0, 256, 34);
    c.fillStyle = C.chip;
    for (let i = 0; i < 6; i++) c.fillRect(16, 50 + i * 11, i % 3 === 2 ? 88 : 128, 4);
    for (let x = 0; x < 72; x += 4) c.fillRect(168 + x, 50, (x * 7) % 3 + 1, 62);
    for (let i = 0; i < 9; i++) c.fillRect(16 + i * 25, 132, 17, 8);
  };
  const paints = {
    glass: paint(C.tube, 0.22),
    steel: paint(C.steel, 0.32, 0.6),
    dull: paint(C.groove, 0.5, 0.5),
    ferrite: paint(C.ferrite, 0.75),
    black: paint(C.chip, 0.42),
    white: paint(C.front, 0.45),
    red: paint(C.wire, 0.4),
    blue: paint(C.blue, 0.38),
    yellow: paint(C.tape, 0.45),
    green: paint(C.circuit, 0.5),
    gold: paint(C.gold, 0.3, 0.8),
    amber: paint(C.gold, 0.6),
    /** Enamelled wire, wound side by side */
    copper: printed(picture(64, 16, c => {
      for (let x = 0; x < 64; x++) {
        c.fillStyle = x % 8 < 2 ? C.copperDark : x % 8 === 4 ? C.copperLight : C.copper;
        c.fillRect(x, 0, 1, 16);
      }
    }, [14, 1]), 0.32, 0.55, 2),
    /** Sheet steel full of little round holes */
    sheet: printed(picture(64, 64, c => {
      c.fillStyle = C.steel;
      c.fillRect(0, 0, 64, 64);
      for (const [x, y] of [[16, 16], [48, 48]]) {
        c.fillStyle = C.lamp;
        c.beginPath();
        c.arc(x, y + 1.5, 10, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = C.chip;
        c.beginPath();
        c.arc(x, y, 9, 0, Math.PI * 2);
        c.fill();
      }
    }, [1, 1]), 0.38, 0.45),
    /** The green board, the brown one and the little one on the neck */
    board: printed(picture(1024, 768, c => drawCircuit(c, 1024, 768, C.circuit, C.trace, 7)), 0.42),
    brown: printed(picture(768, 1024, c => drawCircuit(c, 768, 1024, C.phenolic, C.phenolicDark, 23)), 0.6),
    neck: printed(picture(512, 512, c => drawCircuit(c, 512, 512, C.circuit, C.trace, 41)), 0.42),
    /** A chip's top: its dot, and a few lines of print */
    chip: printed(picture(128, 128, c => {
      c.fillStyle = C.chip;
      c.fillRect(0, 0, 128, 128);
      c.fillStyle = C.groove;
      for (const [y, w] of [[48, 74], [64, 58], [80, 66]]) c.fillRect(27, y, w, 6);
      c.beginPath();
      c.arc(18, 110, 6, 0, Math.PI * 2);
      c.fill();
    }), 0.45),
    label: printed(picture(256, 160, label(C.blue)), 0.6),
    warning: printed(picture(256, 160, label(C.tape)), 0.6),
    /** A resistor's coloured rings */
    rings: printed(picture(64, 8, c => {
      c.fillStyle = C.phenolicLight;
      c.fillRect(0, 0, 64, 8);
      [C.wire, C.chip, C.tape, C.gold].forEach((ink, i) => {
        c.fillStyle = ink;
        c.fillRect(12 + i * 11, 0, 5, 8);
      });
    }), 0.5)
  };
  return { paints, dispose: () => textures.forEach(t => t.dispose()) };
};
export type Paints = ReturnType<typeof createPaints>['paints'];
export type Paint = keyof Paints;
/** Adds one part, of one paint, at a place, turned */
export type Put = (geometry: BufferGeometry, paint: Paint, at?: Place, turn?: Turn) => void;

/** A wire through some points */
export const wire = (points: Place[], thick: number, steps = 32) =>
  new TubeGeometry(new CatmullRomCurve3(points.map(p => new Vector3(...p))), steps, thick, 8);

export const buildInsides = (parent: Object3D) => {
  const { paints, dispose } = createPaints();
  const batch = createBatch();
  const put: Put = (geometry, paint, at, turn) => batch.put(geometry, paints[paint], at, turn);
  const Y = PICTURE.y;
  /** A point on the tube, a little off its skin: how far back (0 to 1) and in which direction round it */
  const onTube = (t: number, angle: number, off = 0): Place => {
    const s = sliceAt(TUBE, t), [x, y] = roundSlice({ ...s, half: s.half + off, top: s.top + off, bottom: s.bottom - off }, angle);
    return [x, Y + y, s.z];
  };

  // ---- The tube, the steel band shrunk round it, and the ears it is screwed to the front by
  put(loft(TUBE, 64, 120), 'glass', [0, Y, 0]);
  put(loft([{ z: -1.4, half: 8.12, top: 6.27, bottom: -6.27, square: 9 }, { z: -2.6, half: 8.03, top: 6.18, bottom: -6.18, square: 8.5 }], 2, 160), 'steel', [0, Y, 0]);
  for (const z of [-1.4, -2.55]) put(new TubeGeometry(new CatmullRomCurve3(Array.from({ length: 80 }, (_, i) => new Vector3(...onTube(z === -1.4 ? 0.02 : 0.16, (i / 80) * Math.PI * 2, 0.24))), true), 200, 0.06, 6, true), 'dull');
  for (const x of [-1, 1]) for (const y of [-1, 1]) {
    put(new BoxGeometry(1.5, 0.95, 0.12), 'steel', [x * 8.15, Y + y * 6.05, -1.7], [0, 0, (x * y * Math.PI) / 4]);
    put(new CylinderGeometry(0.3, 0.3, 0.14, 6), 'dull', [x * 8.35, Y + y * 6.25, -1.82], [Math.PI / 2, 0, 0]);
    put(new CylinderGeometry(0.42, 0.42, 0.04, 20), 'steel', [x * 8.35, Y + y * 6.25, -1.78], [Math.PI / 2, 0, 0]);
  }

  // The steel shield down each side, full of holes, that shows first through the shell, and foil tape on the band
  for (const x of [-1, 1]) {
    put(tiled(0.08, 10.6, 1.7, 0.62), 'sheet', [x * 8.75, Y - 0.6, -3.7], [0, 0, x * 0.035]);
    for (const y of [-3, 2.6]) put(new BoxGeometry(0.03, 4, 0.8), 'dull', [x * 8.13, Y + y, -1.98]);
  }

  // The black coil that clears the picture's colours, taped on round the edge
  const degauss = Array.from({ length: 96 }, (_, i) => new Vector3(...onTube(0.235 + 0.012 * Math.sin((i / 96) * Math.PI * 8), (i / 96) * Math.PI * 2, 0.3)));
  put(new TubeGeometry(new CatmullRomCurve3(degauss, true), 220, 0.27, 10, true), 'black');
  for (const i of [6, 18, 30, 42, 54, 66, 78, 90]) {
    const along = degauss[(i + 1) % 96].clone().sub(degauss[i - 1]);
    put(new CylinderGeometry(0.31, 0.31, 0.55, 14), i % 12 ? 'yellow' : 'white', degauss[i].toArray(), [0, 0, Math.atan2(along.y, along.x) - Math.PI / 2]);
  }
  // The bare earth braid, strung over the back of the glass from under the coil
  for (const [from, to] of [[0.62, 2.5], [-0.62, -2.5]]) {
    const path = Array.from({ length: 13 }, (_, i) => {
      const f = i / 12;
      return onTube(0.22 + Math.sin(f * Math.PI) * 0.2, from + (to - from) * f, 0.05);
    });
    put(wire(path, 0.055, 60), 'gold');
  }
  // Its labels, laid on the curve of the glass
  put(patch(TUBE, [0.3, 0.45], [1.2, 1.94], 0.02), 'label', [0, Y, 0]);
  put(patch(TUBE, [0.3, 0.42], [2.72, 3.12], 0.02), 'warning', [0, Y, 0]);
  put(patch(TUBE, [0.3, 0.42], [-0.62, -0.3], 0.02), 'warning', [0, Y, 0]);

  // ---- The yoke: a flared bell of copper in a white former, a ferrite ring round it, and copper again behind
  const lathe = (points: [number, number][]) => new LatheGeometry(points.map(([r, y]) => new Vector2(r, y)), 64);
  const back: Turn = [-Math.PI / 2, 0, 0];
  put(lathe([[3.2, 0], [3.95, 0], [4, 0.2], [3.5, 0.4], [2.9, 0.8]]), 'white', [0, Y, -7.5], back);
  put(lathe([[3.2, 0], [3.22, 0.35], [2.85, 0.8], [2.55, 1.1]]), 'copper', [0, Y, -7.75], back);
  put(lathe([[2.4, 0], [2.85, 0], [2.72, 0.55], [2.42, 1.3], [1.7, 1.3]]), 'ferrite', [0, Y, -8.7], back);
  for (const x of [-1, 1]) {
    // The two halves of the ferrite, clipped together
    put(new BoxGeometry(0.16, 0.5, 1.2), 'steel', [x * 2.66, Y, -9.3], [0, x * 0.22, 0]);
    put(new BoxGeometry(0.5, 0.62, 0.12), 'steel', [x * 2.6, Y, -9.98]);
  }
  put(lathe([[1.7, 0], [2.3, 0], [2.42, 0.3], [2.2, 0.62], [1.5, 0.72]]), 'copper', [0, Y, -10], back);
  put(lathe([[1.2, 0], [2.2, 0], [2.2, 0.14], [1.3, 0.2], [1.3, 0.75], [1, 0.75]]), 'white', [0, Y, -10.7], back);
  put(new TorusGeometry(1.36, 0.09, 8, 40), 'steel', [0, Y, -11.25]);
  put(new BoxGeometry(0.5, 0.34, 0.34), 'steel', [0, Y + 1.5, -11.25]);
  put(new CylinderGeometry(0.09, 0.09, 0.8, 10), 'dull', [0, Y + 1.5, -11.25], [0, 0, Math.PI / 2]);
  // Six thin rings that line up the three colours, each with the tab it is turned by
  for (let i = 0; i < 6; i++) {
    const z = -11.75 - i * 0.17, paint: Paint = i % 2 ? 'black' : 'white', angle = 0.5 + i * 0.75;
    put(new CylinderGeometry(1.42, 1.42, 0.11, 40), paint, [0, Y, z], [Math.PI / 2, 0, 0]);
    put(new BoxGeometry(0.42, 0.34, 0.1), paint, [Math.cos(angle) * 1.55, Y + Math.sin(angle) * 1.55, z], [0, 0, angle]);
  }
  // Where its four wires are joined on, and where they go
  put(new BoxGeometry(1.5, 0.2, 0.7), 'amber', [0, Y - 2.95, -9.2], [0.2, 0, 0]);
  (['red', 'blue', 'yellow', 'green'] as Paint[]).forEach((paint, i) => {
    const x = -0.54 + i * 0.36;
    put(new CylinderGeometry(0.07, 0.07, 0.34, 8), 'gold', [x, Y - 2.8, -9.2]);
    put(wire([[x, Y - 3, -9.25], [x + 0.2, Y - 4, -9.7], [1.2 + i * 0.12, Y - 5.4, -9.4 + i * 0.1], [1.5 + i * 0.18, 5.1, -8.9]], 0.065), paint);
  });

  // ---- The board on its neck
  const NECK = -14.1;
  put(new BoxGeometry(4.6, 4.3, 0.12), 'neck', [0.2, Y - 0.2, NECK]);
  put(new CylinderGeometry(1.2, 1.2, 0.5, 32), 'white', [0, Y, NECK + 0.3], [Math.PI / 2, 0, 0]);
  put(new CylinderGeometry(1.05, 1.15, 0.55, 32), 'white', [0, Y, NECK - 0.3], [Math.PI / 2, 0, 0]);
  put(new CylinderGeometry(0.4, 0.4, 0.62, 24), 'black', [0, Y, NECK - 0.3], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 9; i++) put(new CylinderGeometry(0.05, 0.05, 0.1, 8), 'gold', [Math.cos(i * 0.62) * 0.72, Y + Math.sin(i * 0.62) * 0.72, NECK - 0.6], [Math.PI / 2, 0, 0]);
  // Three output chips on a finned plate, one for each colour, and the small parts round them
  put(new BoxGeometry(3.4, 0.1, 0.9), 'steel', [0.2, Y + 1.72, NECK - 0.5]);
  for (let i = 0; i < 9; i++) put(new BoxGeometry(0.06, 0.42, 0.9), 'steel', [-1.4 + i * 0.4, Y + 1.95, NECK - 0.5]);
  for (const x of [-1, 0.2, 1.4]) put(new BoxGeometry(0.62, 0.5, 0.2), 'black', [x, Y + 1.42, NECK - 0.22]);
  for (const [x, y] of [[-1.7, 0.6], [-1.7, 0.2], [-1.7, -0.2], [2, 0.7], [2, 0.3], [2, -0.1]]) resistor(put, [x, Y + y, NECK - 0.2], [0, 0, 0]);
  for (const [x, y, paint] of [[-1.5, -1.3, 'blue'], [-0.8, -1.8, 'black'], [1.9, -1.2, 'blue'], [1.3, -1.8, 'black']] as [number, number, Paint][]) {
    put(new CylinderGeometry(0.24, 0.24, 0.62, 20), paint, [x, Y + y, NECK - 0.36], [Math.PI / 2, 0, 0]);
    put(new CylinderGeometry(0.2, 0.2, 0.02, 20), 'steel', [x, Y + y, NECK - 0.68], [Math.PI / 2, 0, 0]);
  }
  for (const [x, paint] of [[-0.1, 'red'], [0.3, 'green'], [0.7, 'blue']] as [number, Paint][]) put(new BoxGeometry(0.28, 0.28, 0.24), paint, [x, Y - 1.95, NECK - 0.18]);

  // ---- The red high-voltage lead's rubber cup, sat square on the side of the glass
  const cup = new Vector3(...onTube(0.42, 0.42, 0.05));
  const out = new Vector3(...onTube(0.42, 0.47, 0.05)).sub(cup).cross(new Vector3(...onTube(0.45, 0.42, 0.05)).sub(cup)).normalize();
  if (out.x < 0) out.negate();
  const tilt: Turn = [0, Math.atan2(out.x, out.z), 0];
  const tip = -Math.asin(out.y);
  put(new SphereGeometry(1, 32, 16).scale(0.85, 0.85, 0.2).rotateX(tip), 'red', cup.toArray(), tilt);
  put(new SphereGeometry(1, 24, 16).scale(0.42, 0.42, 0.34).rotateX(tip), 'red', cup.clone().addScaledVector(out, 0.2).toArray(), tilt);
  const lead = cup.clone().addScaledVector(out, 0.42);
  put(wire([lead.toArray(), [lead.x + 0.75, lead.y - 0.5, lead.z - 0.9], [6.5, Y - 1.6, -8.3], [5.7, 9.4, -9.9], [4.5, 8.4, -10.3], [4.3, 7.5, -10.3]], 0.17, 60), 'red');

  buildWorks(put);
  // A flat grey cable from the green board up to the neck, its first wire red
  for (let i = 0; i < 12; i++) {
    const x = i * 0.13;
    put(wire([[-2.2 + x, 5.35, -11.6], [-2.2 + x, 6.4, -12.5], [-1.5 + x, 8, -13.1], [-0.9 + x, Y - 2.4, -13.6], [-0.7 + x, Y - 1.9, -13.95]], 0.07, 28), i === 0 ? 'red' : i % 2 ? 'white' : 'dull');
  }

  const stop = batch.build(parent);
  return () => {
    stop();
    Object.values(paints).forEach(p => p.dispose());
    dispose();
  };
};

/** A resistor with its legs, lying across */
export function resistor(put: Put, at: Place, turn: Turn) {
  put(new CylinderGeometry(0.1, 0.1, 0.42, 12).rotateZ(Math.PI / 2), 'rings', at, turn);
  put(new CylinderGeometry(0.022, 0.022, 0.8, 6).rotateZ(Math.PI / 2), 'steel', at, turn);
}
