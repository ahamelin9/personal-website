// The piano: a white Roland FP-30X on its own stand with its three pedals, at
// its real size (130 x 28.4 x 15.1 cm, 93 cm to the top of the music rest).
// The buttons on its panel are only roughly right. Its keys go down, each has
// the letter that plays it (music.ts), and a tune it knows makes sparks. The
// music on its stand is a real piece (pieces.ts).
// Imported only by room.ts (it touches three).
import {
  BoxGeometry, Color, CylinderGeometry, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, OctahedronGeometry, PlaneGeometry, Vector3,
  type BufferGeometry, type Intersection, type Material
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { HIGHEST, LETTER_NAMES, LOWEST, isBlack } from './music';
import { PIECES, type Piece } from './pieces';
import { drawBook } from './score';
import { OUTSIDE, ROOM_COLOURS as C, SCENE_COLOURS } from './palette';
import { dice } from './plants';
import { drawn, type Place, type Turn, type createBatch } from './shapes';

/** In key widths (19 mm). `up` is the underside of the case, from the floor */
export const PIANO = { wide: 68.4, deep: 14.9, high: 7.9, up: 32.6 };
const WHITES = 52;
/** One white key's width, how long they are, and how far one tips when it is pressed */
export const KEY = 64.5 / WHITES;
const LONG = 7.9, TIPS = 0.045;
/** Every key's middle, from the piano's: a black one stands between its neighbours */
const ALONG = (() => {
  const at: number[] = [];
  for (let note = LOWEST, white = 0; note <= HIGHEST; note++) at[note] = isBlack(note) ? (white - WHITES / 2) * KEY : (white++ - (WHITES - 1) / 2) * KEY;
  return at;
})();
export const alongOf = (note: number) => ALONG[note];

export interface Piano {
  /** Where it stands: its keys are towards z, the low ones towards -x */
  home: Group;
  /** What a pointer can land on, and which note that is */
  keys: InstancedMesh[];
  noteAt: (hit: Intersection) => number | undefined;
  /** How far down a key is, 0 to 1 */
  press: (note: number, down: number) => void;
  /** Shows the letters that play it, from the C the hand is at; none without one */
  label: (hand?: number) => void;
  /** Puts a piece's pages on the stand */
  open: (piece: Piece) => void;
  /** Sparks from the keys, in gold or every colour */
  celebrate: (gold: boolean) => void;
  /** Moves them on; true while there are any */
  step: (dt: number) => boolean;
  free: () => void;
}

/** Just above the middle of the open book, from the piano's: the room's box round the piano reaches it, so a mouse can go from one to the other */
export const OVER_MUSIC: Place = [-1, 53, -7];

/** The open book on the stand, in dots, and its colours */
const BOOK = { w: 1400, h: 920 }, BOOK_INKS = { ink: C.ink, paper: C.paper, mark: C.rust, fold: C.fold };

/** The panel behind the keys: the name, and a few round buttons */
const panel = () => drawn(2048, 128, c => {
  c.fillStyle = SCENE_COLOURS.front;
  c.fillRect(0, 0, 2048, 128);
  c.fillStyle = SCENE_COLOURS.groove;
  for (const x of [110, 210, 262, 400, 460, 520, 620, 680, 740]) {
    c.beginPath();
    c.arc(x, 64, 13, 0, Math.PI * 2);
    c.fill();
  }
  c.fillStyle = SCENE_COLOURS.key;
  c.font = 'bold 54px "Helvetica Neue", Arial, sans-serif';
  c.textAlign = 'right';
  c.fillText('Roland', 1990, 82);
});

/** Its middle stands on the floor at a point, its keys towards z before it is turned by `yaw`. The keys it hands back are for whoever builds the batch to put with it */
export const addPiano = (batch: ReturnType<typeof createBatch>, at: Place, yaw: number): Piano => {
  const pages = drawn(BOOK.w, BOOK.h, c => drawBook(c, PIECES[0], BOOK.w, BOOK.h, BOOK_INKS)), front = panel();
  const face = (color: string, roughness: number, rest = {}) => new MeshStandardMaterial({ color, roughness, ...rest });
  const white = face(SCENE_COLOURS.front, 0.38), ivory = face(SCENE_COLOURS.lamp, 0.25), ebony = face(SCENE_COLOURS.chip, 0.45);
  const steel = face(SCENE_COLOURS.steel, 0.3, { metalness: 0.7 }), felt = face(C.rust, 1);
  const paper = new MeshStandardMaterial({ map: pages, roughness: 0.9 }), printed = new MeshStandardMaterial({ map: front, roughness: 0.38 });
  // Built where it will stand
  const home = new Group();
  home.position.set(...at);
  home.rotation.y = yaw;
  home.updateMatrixWorld();
  const put = (geometry: BufferGeometry, material: Material, x: number, y: number, z: number, tilt = 0) => {
    const turn: Turn = [0, yaw, 0];
    batch.put(tilt ? geometry.rotateX(tilt) : geometry, material, home.localToWorld(new Vector3(x, y, z)).toArray(), turn);
  };
  const { wide, deep, high, up } = PIANO, top = up + high, near = deep / 2;
  const bed = top - 1.5;

  // ---- The case: a slab under the keys, a block at each end, and the panel behind
  put(new RoundedBoxGeometry(wide, high - 3, deep, 3, 0.6), white, 0, up + (high - 3) / 2, 0);
  for (const side of [-1, 1]) put(new RoundedBoxGeometry((wide - 64.7) / 2, high, deep, 3, 0.35), white, side * (wide + 64.7) / 4, up + high / 2, 0);
  put(new RoundedBoxGeometry(wide, high, deep - LONG - 0.5, 3, 0.4), white, 0, up + high / 2, -near + (deep - LONG - 0.5) / 2);
  put(new PlaneGeometry(62, 62 / 16).rotateX(-Math.PI / 2), printed, 0, top + 0.02, -near + 4.2);
  put(new BoxGeometry(64.6, 0.3, 0.35), felt, 0, bed + 1.2, near - LONG - 0.35);

  // ---- The keys, each tipping about its far end
  const whites: number[] = [], blacks: number[] = [];
  for (let note = LOWEST; note <= HIGHEST; note++) (isBlack(note) ? blacks : whites).push(note);
  const matrix = new Matrix4(), tip = new Matrix4();
  const row = (notes: number[], shape: BufferGeometry, material: Material, y: number) => {
    const mesh = new InstancedMesh(shape, material, notes.length);
    mesh.position.copy(home.position);
    mesh.rotation.copy(home.rotation);
    const set = (i: number, down: number) => {
      mesh.setMatrixAt(i, matrix.makeTranslation(ALONG[notes[i]], y, near - LONG - 0.15).multiply(tip.makeRotationX(down * TIPS)));
      mesh.instanceMatrix.needsUpdate = true;
    };
    notes.forEach((_, i) => set(i, 0));
    mesh.computeBoundingSphere();
    return { mesh, notes, set, y };
  };
  const rows = [
    row(whites, new RoundedBoxGeometry(KEY - 0.06, 1.3, LONG, 1, 0.09).translate(0, 0, LONG / 2), ivory, bed + 0.45),
    row(blacks, new RoundedBoxGeometry(0.62, 1.1, 5, 1, 0.12).translate(0, 0, 2.55), ebony, bed + 1.35)
  ];
  const CELL = 64, names = drawn(CELL * LETTER_NAMES.length, CELL, c => {
    c.font = 'bold 44px "Helvetica Neue", Arial, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    LETTER_NAMES.forEach((name, i) => {
      c.fillStyle = isBlack(60 + i) ? SCENE_COLOURS.lamp : SCENE_COLOURS.key;
      c.fillText(name, (i + 0.5) * CELL, CELL / 2);
    });
  });
  const letterFace = new MeshBasicMaterial({ map: names, transparent: true, depthWrite: false }), letters = new Group();
  const letterMeshes = LETTER_NAMES.map((_, i) => {
    const shape = new PlaneGeometry(0.62, 0.62).rotateX(-Math.PI / 2), uv = shape.attributes.uv;
    for (let n = 0; n < 4; n++) uv.setX(n, (uv.getX(n) + i) / LETTER_NAMES.length);
    const mesh = new Mesh(shape, letterFace);
    letters.add(mesh);
    return mesh;
  });
  home.add(letters);
  let from: number | undefined;
  /** Puts a letter on its key, however far down that is */
  const placeLetter = (note: number, down: number) => {
    const mesh = from === undefined ? undefined : letterMeshes[note - from];
    if (!mesh) return;
    const black = isBlack(note), out = black ? 3.9 : LONG - 1;
    mesh.position.set(ALONG[note], (black ? bed + 1.93 : bed + 1.13) - out * Math.sin(down * TIPS), near - LONG - 0.15 + out);
  };
  letters.visible = false;

  // ---- Sparks
  const COUNT = 46, sparkShape = new OctahedronGeometry(0.34), sparkFace = new MeshBasicMaterial(), sparks = new InstancedMesh(sparkShape, sparkFace, COUNT);
  const random = dice(515), flight = Array.from({ length: COUNT }, () => ({ x: random(-1, 1), up: random(5, 13), out: random(-1.5, 3), wait: random(0, 1.1), long: random(1.1, 1.9) }));
  sparks.visible = false;
  sparks.frustumCulled = false;
  home.add(sparks);
  let spark = -1, middle = 0;

  // ---- The music rest, leaning back, with a tune on it
  put(new RoundedBoxGeometry(40, 8.8, 0.5, 2, 0.2), white, 0, top + 4.1, -near + 1.6, -0.24);
  put(new BoxGeometry(40, 0.4, 1.4), white, 0, top + 0.5, -near + 3);
  put(new PlaneGeometry(17.5, 11.5), paper, -1, top + 6, -near + 1.75, -0.24);

  // ---- The stand: a panel at each end, one along the back, and the pedals
  for (const side of [-1, 1]) {
    put(new RoundedBoxGeometry(1.4, up, 9, 2, 0.3), white, side * (wide / 2 - 2.4), up / 2, -1.4);
    put(new RoundedBoxGeometry(1.6, 1.6, 18, 2, 0.4), white, side * (wide / 2 - 2.4), 0.8, 0.4);
  }
  put(new RoundedBoxGeometry(wide - 6, 9, 1, 2, 0.3), white, 0, up - 9, -4.6);
  put(new RoundedBoxGeometry(wide - 6, 3.4, 4.4, 2, 0.5), white, 0, 2.6, -2.2);
  for (const x of [-4.2, 0, 4.2]) {
    put(new RoundedBoxGeometry(1.3, 0.35, 4.6, 2, 0.15), steel, x, 2.5, 2, 0.05);
    put(new CylinderGeometry(0.95, 0.95, 0.35, 20), steel, x, 2.4, 4.2);
  }

  return {
    home,
    keys: rows.map(r => r.mesh),
    noteAt: hit => rows.find(r => r.mesh === hit.object)?.notes[hit.instanceId ?? -1],
    press: (note, down) => {
      const { notes, set } = rows[+isBlack(note)];
      set(notes.indexOf(note), down);
      placeLetter(note, down);
    },
    open: piece => {
      const c = (pages.image as HTMLCanvasElement).getContext('2d');
      if (!c) return;
      drawBook(c, piece, BOOK.w, BOOK.h, BOOK_INKS);
      pages.needsUpdate = true;
    },
    label: hand => {
      from = hand;
      letters.visible = hand !== undefined;
      if (hand === undefined) return;
      letterMeshes.forEach((mesh, i) => { mesh.visible = hand + i <= HIGHEST; });
      for (let i = 0; i < letterMeshes.length && hand + i <= HIGHEST; i++) placeLetter(hand + i, 0);
      middle = ALONG[hand + 7];
    },
    celebrate: gold => {
      const inks = gold ? [OUTSIDE.yellow, OUTSIDE.sun] : [OUTSIDE.red, OUTSIDE.yellow, OUTSIDE.blue, OUTSIDE.green, OUTSIDE.orange, OUTSIDE.blush];
      for (let i = 0; i < COUNT; i++) sparks.setColorAt(i, new Color(inks[i % inks.length]));
      sparks.instanceColor!.needsUpdate = true;
      sparks.visible = true;
      spark = 0;
    },
    step: dt => {
      if (spark < 0) return false;
      spark += dt;
      let flying = false;
      flight.forEach(({ x, up, out, wait, long }, i) => {
        const t = (spark - wait) / long, on = t > 0 && t < 1;
        flying ||= t < 1;
        const size = on ? Math.sin(t * Math.PI) : 0;
        matrix.makeRotationY(spark * 5 + i).scale(new Vector3(size, size * 1.6, size));
        sparks.setMatrixAt(i, matrix.setPosition(middle + x * 9, bed + 1 + up * (1 - (1 - Math.max(0, t)) ** 2), near - 4 + out * t));
      });
      sparks.instanceMatrix.needsUpdate = true;
      if (!flying) {
        spark = -1;
        sparks.visible = false;
      }
      return flying;
    },
    free: () => {
      home.removeFromParent();
      for (const { mesh } of rows) {
        mesh.geometry.dispose();
        mesh.dispose();
      }
      for (const mesh of letterMeshes) mesh.geometry.dispose();
      sparks.dispose();
      for (const thing of [pages, front, names, letterFace, sparkShape, sparkFace, white, ivory, ebony, steel, felt, paper, printed]) thing.dispose();
    }
  };
};
