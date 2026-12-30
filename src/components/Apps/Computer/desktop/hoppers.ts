// How Frogger looks: who hops, the creature of each world, its ground, its
// traffic and what floats, all drawn dot by dot for it. A square is 14 dots.
// crossings.ts says what goes where. Pure but for the pen.
import { DIVE, dived, isSolid, isStirring, POND, signalOf, thingsIn, TRAIN, WORLDS, type Row, type Thing } from './crossings';
import type { Ink, Pen } from './pen';
import { disc } from './shapes';
import type { SoundName } from './sounds';

export const CELL = 14;
export type Way = 'up' | 'right' | 'down' | 'left';
type Rows = readonly string[];
type Key = Record<string, Ink>;

const flips = new WeakMap<Rows, Rows>();
const flipped = (rows: Rows) => {
  let back = flips.get(rows);
  if (!back) flips.set(rows, (back = rows.map(row => [...row].reverse().join(''))));
  return back;
};

// ---- Who hops. Each but the frog is won by finishing a world, in the worlds' order (Alex)
export interface Hopper { name: string; key: Key; rows: Rows; hop: SoundName; cheer: SoundName }
const K: Ink = 'black';
export const HOPPERS: readonly Hopper[] = [
  { name: 'Frog', key: { x: 'lime', y: 'yellow', o: K }, hop: 'hop', cheer: 'frog', rows: ['x...xx...x', 'xx.oxxo.xx', '.x.xxxx.x.', '.xxxxxxxx.', '...xyyx...', '...xyyx...', '.xxxyyxxx.', '.x.xxxx.x.', 'xx..xx..xx', 'x........x'] },
  { name: 'Duck', key: { k: K, y: 'yellow', o: 'orange' }, hop: 'hopDuck', cheer: 'duck', rows: ['....kkkk....', '...kyyyyk...', '...kyykyook.', '...kyyyyook.', 'k..kyyyykk..', 'kkkkyyyyyk..', 'kyyyyooyyyk.', 'kyyyooyyyyk.', '.kyyyyyyyk..', '..kkkkkkk...', '...o..o.....'] },
  { name: 'Penguin', key: { k: K, s: 'slate', w: 'white', o: 'orange' }, hop: 'hopPenguin', cheer: 'penguin', rows: ['...kkkkkk...', '..kssssssk..', '..kwwsswwk..', '..kwkwwkwk..', '..kwwoowwk..', '.kskwwwwksk.', '.kskwwwwksk.', '.kkkwwwwkkk.', '...kwwwwk...', '...kkkkkk...', '...oo..oo...'] },
  { name: 'Cactus', key: { k: K, g: 'green', p: 'pink', b: 'brown' }, hop: 'hopCactus', cheer: 'cactus', rows: ['.....pp.....', '....kkkk....', '...kggggk...', 'kk.kggggk.kk', 'kgkkkggkkkgk', 'kgkkggggkkgk', 'kgggkppkgggk', '.kkggggggkk.', '...kggggk...', '..kbbbbbbk..', '...kkkkkk...'] },
  { name: 'Crab', key: { k: K, r: 'red', w: 'white' }, hop: 'hopCrab', cheer: 'crab', rows: ['kk........kk', 'krrk....krrk', 'krk.w..w.krk', 'krk.k..k.krk', '.krkk..kkrk.', '..krrrrrrk..', '.krrkrrkrrk.', '.krrrrrrrrk.', '.krrkkkkrrk.', '..kkrrrrkk..', '.k.k.kk.k.k.'] },
  { name: 'Sheep', key: { k: K, w: 'white', p: 'pink' }, hop: 'hopSheep', cheer: 'sheep', rows: ['...kkkkkk...', '.kkwwwwwwkk.', 'kwwwwwwwwwwk', 'kwwkkkkkkwwk', 'kkkppppppkkk', 'kwkpkppkpkwk', 'kwkppppppkwk', 'kwwkpkkpkwwk', 'kwwwkkkkwwwk', '.kkwwwwwwkk.', '..kk....kk..'] },
  { name: 'Alien', key: { k: K, l: 'lime', p: 'pink' }, hop: 'hopAlien', cheer: 'alien', rows: ['.l..kkkk..l.', '..lkllllkl..', '..kllllllk..', '.kllllllllk.', '.klkkllkklk.', '.klkkllkklk.', '.kllllllllk.', '..kllkkllk..', '...kllllk...', '..kppppppk..', '..kk.kk.kk..'] }
];
/** The frog is seen from above, so it turns; the rest only look left or right */
const FROG = (() => {
  const turn = (rows: Rows) => [...rows].map((_, y) => rows.map(row => row[y]).reverse().join(''));
  const up = HOPPERS[0].rows, right = turn(up), down = turn(right);
  return { up, right, down, left: turn(down) };
})();
/** In its square at x, y; `gone`: only its shape, for one not won yet. `big`: twice the size */
export const drawHopper = (pen: Pen, who: number, x: number, y: number, way: Way = 'up', { gone = false, big = false } = {}) => {
  const { rows, key } = HOPPERS[who], art = who ? (way === 'left' ? flipped(rows) : rows) : FROG[way], n = big ? 2 : 1;
  const left = x + Math.floor(((CELL - art[0].length) / 2) * n), top = y + Math.floor(((CELL - art.length) / 2) * n);
  const inks = gone ? (Object.fromEntries(Object.keys(key).map(k => [k, 'slate'])) as Key) : key;
  if (!big) pen.sprite(art, left, top, inks);
  else art.forEach((row, dy) => [...row].forEach((dot, dx) => { if (inks[dot]) pen.rect(left + dx * 2, top + dy * 2, 2, 2, inks[dot]); }));
};

// ---- The worlds
export interface Creature { name: string; says: string; voice: SoundName; key: Key; rows: Rows }
interface Look {
  ground: Ink; fleck: Ink;
  tar: Ink; paint: Ink;
  /** Water, or what it has instead, the marks on it, and what is said when somebody goes in */
  wet: Ink; wave: Ink; lost: string;
  /** Along the far side, in turn */
  finish: readonly [Ink, Ink];
  /** What goes along the road, seen going right: `b` is its own colour, one for each row */
  car: { rows: Rows; key: Key }; paints: readonly Ink[]; racer: Ink;
  lorry: { box: Ink; line: Ink; cab: Ink };
  log: { fill: Ink; light: Ink; end: Ink };
  /** The other thing that floats, and what is changed on one that dives */
  floats: { rows: Rows; key: Key; dives: Key };
  block: (pen: Pen, x: number, y: number) => void;
  creature: Creature;
}
const CAR = ['..kk....kk..', '.bbbbbbbbbb.', 'bbbbsssbbbby', 'bbbbsssbbbbb', 'bbbbsssbbbbb', 'bbbbsssbbbbb', 'bbbbsssbbbby', '.bbbbbbbbbb.', '..kk....kk..'];
const carKey: Key = { k: 'slate', s: 'sky', y: 'yellow' };
/** Dreamland's stars, which fade in and out */
const STAR = ['.....ww.....', '.....ww.....', '....wwww....', 'wwwwwwwwwwww', '.wwkwwwwkww.', '..wwwwwwww..', '..wwwwwwww..', '.wwww..wwww.', '.ww......ww.'];
/** A tree from the side: a point, and a trunk */
const pine = (pen: Pen, x: number, y: number) => {
  pen.rect(x + 6, y + 10, 2, 3, 'brown');
  for (let i = 0; i < 9; i++) pen.rect(x + 7 - Math.ceil((i + 1) / 2) - (i > 4 ? 1 : 0), y + 2 + i, Math.ceil((i + 1) / 2) * 2 + (i > 4 ? 2 : 0), 1, i % 4 === 0 ? 'white' : 'teal');
};
const LOOKS: readonly Look[] = [
  { ground: 'green', fleck: 'lime', tar: 'black', paint: 'slate', wet: 'blue', wave: 'sky', lost: 'Splash!', finish: ['white', 'red'],
    car: { rows: CAR, key: carKey }, paints: ['red', 'yellow', 'pink', 'orange', 'purple'], racer: 'white', lorry: { box: 'mist', line: 'silver', cab: 'blue' }, log: { fill: 'brown', light: 'orange', end: 'orange' },
    floats: { rows: ['..gg...gg...', '.ggggggggg..', 'ggglllllgg..', 'ggllgglllggy', 'ggllgglllggy', 'ggglllllgg..', '.ggggggggg..', '..gg...gg...'], key: { g: 'green', l: 'lime', y: 'yellow' }, dives: { g: 'teal', l: 'sky' } },
    block: (pen, x, y) => {
      disc(pen, x + 7, y + 7, 6, 'teal');
      disc(pen, x + 6, y + 6, 4, 'green');
      pen.rect(x + 4, y + 4, 2, 2, 'lime');
      pen.rect(x + 8, y + 7, 2, 1, 'lime');
    },
    creature: { name: 'goose', says: 'HONK!', voice: 'honk', key: { k: K, w: 'white', o: 'orange', s: 'silver' }, rows: ['......kkk...', '.....kwwwk..', '.....kwkwook', '.....kwwwook', '.....kwwk...', 'kk..kwwwk...', 'kwkkkwwwwk..', 'kwwwwwwwwwk.', '.kwwsswwwwk.', '..kkwwwwkk..', '....o..o....'] } },
  { ground: 'white', fleck: 'mist', tar: 'slate', paint: 'silver', wet: 'blue', wave: 'sky', lost: 'Brrr!', finish: ['red', 'blue'],
    car: { rows: ['.kkkkkkkkkk.', '...bbbbb..k.', '..bbbbbbbb..', '.kkbbsssbbb.', '.kkbbsssbbby', '.kkbbsssbbb.', '..bbbbbbbb..', '...bbbbb..k.', '.kkkkkkkkkk.'], key: { k: 'black', s: 'sky', y: 'yellow' } }, paints: ['red', 'lime', 'orange', 'pink', 'yellow'], racer: 'white', lorry: { box: 'orange', line: 'yellow', cab: 'red' }, log: { fill: 'mist', light: 'white', end: 'sky' },
    floats: { rows: ['....ssss....', '..ssssssss..', '.ssssssskss.', 'sssssssssssk', 'sssssssssssk', '.ssssssskss.', '..ssssssss..', 's...ssss...s'], key: { s: 'silver', k: K }, dives: { s: 'teal' } },
    block: pine,
    creature: { name: 'yeti', says: 'GRRR!', voice: 'growl', key: { k: K, w: 'white', b: 'sky' }, rows: ['..kkkkkkkk..', '.kwwwwwwwwk.', 'kwwbbbbbbwwk', 'kwwbkbbkbwwk', 'kwwbbbbbbwwk', 'kwwbwkkwbwwk', 'kwwwbbbbwwwk', 'kwkwwwwwwkwk', 'kwkwwwwwwkwk', '.kkwwkkwwkk.', '..kkk..kkk..'] } },
  { ground: 'orange', fleck: 'yellow', tar: 'brown', paint: 'orange', wet: 'blue', wave: 'sky', lost: 'Splash!', finish: ['white', 'brown'],
    car: { rows: ['.kk...kk....', '.wwwwwwwbb..', 'wwmwwmwwbbb.', 'wwmwwmwwbbnn', 'wwmwwmwwbbnn', 'wwmwwmwwbbb.', '.wwwwwwwbb..', '.kk...kk....'], key: { k: K, w: 'white', m: 'silver', n: 'black' } }, paints: ['red', 'sky', 'lime', 'pink', 'yellow'], racer: 'yellow', lorry: { box: 'mist', line: 'red', cab: 'black' }, log: { fill: 'brown', light: 'yellow', end: 'orange' },
    // Barrels
    floats: { rows: ['.bbsbbbbsbb.', 'bbbsbbbbsbbb', 'boosoooosoob', 'bbbsbbbbsbbb', 'bbbsbbbbsbbb', 'boosoooosoob', 'bbbsbbbbsbbb', '.bbsbbbbsbb.'], key: { b: 'brown', o: 'orange', s: 'silver' }, dives: { b: 'teal', o: 'sky' } },
    block: (pen, x, y) => {
      pen.rect(x + 5, y + 1, 4, 12, 'green');
      for (const [dx, dy, h] of [[1, 4, 4], [11, 3, 4]]) pen.rect(x + dx, y + dy, 2, h, 'green');
      pen.rect(x + 1, y + 7, 4, 2, 'green');
      pen.rect(x + 9, y + 6, 4, 2, 'green');
      pen.rect(x + 6, y + 2, 1, 10, 'lime');
    },
    creature: { name: 'rattlesnake', says: 'Ssss!', voice: 'rattle', key: { k: K, g: 'lime', y: 'yellow', r: 'red' }, rows: ['....kkkkk...', '...kgggggk..', '...kgkgkgk..', '...kgggggk..', '....kgggkrr.', '..kkkggk....', '.kggkkggkkk.', 'kgyggggggygk', 'kggkkkkkkggk', '.kggyggyggkk', '..kkkkkkkk.y'] } },
  { ground: 'yellow', fleck: 'orange', tar: 'blue', paint: 'sky', wet: 'black', wave: 'blue', lost: 'Glub!', finish: ['white', 'teal'],
    car: { rows: ['.....bbb....', 'b..bbbbbbb..', 'bbbbbybybbb.', 'bbbbbybybkbb', 'bbbbbybybbbb', 'bbbbbybybbb.', 'b..bbbbbbb..', '.....bbb....'], key: { k: K, y: 'white' } }, paints: ['orange', 'pink', 'lime', 'red', 'yellow'], racer: 'silver', lorry: { box: 'yellow', line: 'orange', cab: 'yellow' }, log: { fill: 'green', light: 'lime', end: 'teal' },
    // Jellyfish
    floats: { rows: ['...pppppp...', '..pppppppp..', '.ppwppppwpp.', '.pppppppppp.', '.pppppppppp.', '..pppppppp..', '..p.p..p.p..', '...p.pp.p...'], key: { p: 'pink', w: 'white' }, dives: { p: 'purple' } },
    block: (pen, x, y) => {
      for (const [dx, dy, w, h] of [[6, 4, 2, 9], [2, 6, 2, 4], [3, 9, 4, 2], [10, 5, 2, 4], [8, 8, 4, 2], [3, 2, 2, 3], [8, 1, 2, 4]]) pen.rect(x + dx, y + dy, w, h, 'red');
      for (const [dx, dy] of [[3, 2], [8, 1], [2, 6], [10, 5], [6, 4]]) pen.rect(x + dx, y + dy, 2, 1, 'pink');
    },
    creature: { name: 'eel', says: 'Bzzt!', voice: 'zap', key: { k: K, y: 'green', o: 'lime', w: 'white' }, rows: ['.......kkk..', '......kyyyk.', '......kwkyyk', '......kyyyyk', '.kkk..kwwyk.', 'kyyyk.kyyk..', 'kyoyyk.kyyk.', 'kykkoyk.kyyk', 'kyk.kyokkoyk', '.k...kyooyk.', '......kkkk..'] } },
  { ground: 'pink', fleck: 'white', tar: 'purple', paint: 'pink', wet: 'blue', wave: 'yellow', lost: 'Aaaah!', finish: ['yellow', 'purple'],
    // Beds
    car: { rows: ['kkkkkkkkkkk.', 'kwwwbbbbbbbk', 'kwwwbybbybbk', 'kwwwbbbbbbbk', 'kwwwbbbbbbbk', 'kwwwbybbybbk', 'kwwwbbbbbbbk', 'kkkkkkkkkkk.'], key: { k: 'brown', w: 'white', y: 'yellow' } }, paints: ['red', 'sky', 'lime', 'orange', 'teal'], racer: 'silver', lorry: { box: 'lime', line: 'white', cab: 'orange' }, log: { fill: 'white', light: 'mist', end: 'mist' },
    // Pillows
    floats: { rows: ['s..........s', '.ssssssssss.', '.ssosssosss.', '.ssssssssss.', '.ssssssssss.', '.sssosssoss.', '.ssssssssss.', 's..........s'], key: { s: 'sky', o: 'white' }, dives: { s: 'purple', o: 'pink' } },
    block: (pen, x, y) => {
      pen.rect(x + 5, y + 7, 4, 6, 'white');
      disc(pen, x + 7, y + 6, 5, 'red');
      pen.rect(x + 2, y + 8, 10, 3, 'pink');
      pen.rect(x + 5, y + 8, 4, 5, 'white');
      for (const [dx, dy] of [[4, 4], [8, 3], [6, 6], [9, 6]]) pen.rect(x + dx, y + dy, 2, 1, 'white');
    },
    creature: { name: 'monster', says: 'Boo!', voice: 'groan', key: { k: K, u: 'teal', w: 'white' }, rows: ['..k......k..', '.kwk....kwk.', '.kukkkkkkuk.', 'kuuuuuuuuuuk', 'kuwwwuuwwwuk', 'kuwkwuuwkwuk', 'kuwwwuuwwwuk', 'kuuuuuuuuuuk', 'kuwkwkwkwkuk', '.kuuuuuuuuk.', '..kkkkkkkk..'] } },
  { ground: 'mist', fleck: 'silver', tar: 'slate', paint: 'sky', wet: 'black', wave: 'white', lost: 'Wheee!', finish: ['lime', 'black'],
    car: { rows: ['....ssss....', '...ssssss...', '..ssssssss..', '.bbbbbbbbbb.', 'bbybbybbybbb', 'bbbbbbbbbbbb', '.bbbbbbbbbb.', '...kkkkkk...', '....yyyy....'], key: { s: 'sky', y: 'yellow', k: K } }, paints: ['red', 'lime', 'orange', 'pink', 'purple'], racer: 'yellow', lorry: { box: 'white', line: 'red', cab: 'orange' }, log: { fill: 'silver', light: 'white', end: 'yellow' },
    floats: { rows: ['bbb..ss..bbb', 'bbb.ssss.bbb', 'bbbssssssbbb', 'bbb.syys.bbb', 'bbb.syys.bbb', 'bbbssssssbbb', 'bbb.ssss.bbb', 'bbb..ss..bbb'], key: { b: 'blue', s: 'silver', y: 'yellow' }, dives: { b: 'purple', s: 'teal' } },
    block: (pen, x, y) => {
      disc(pen, x + 7, y + 7, 6, 'slate');
      disc(pen, x + 6, y + 6, 4, 'silver');
      pen.rect(x + 7, y + 7, 3, 2, 'slate');
      pen.rect(x + 4, y + 4, 2, 2, 'slate');
    },
    creature: { name: 'blob', says: 'Blorp!', voice: 'blorp', key: { k: K, u: 'purple', w: 'white' }, rows: ['............', '....kkkk....', '..kkuuuukk..', '.kuuuuuuuuk.', '.kuwwuuwwuk.', 'kuuwkuuwkuuk', 'kuuuuuuuuuuk', 'kuuukkkkuuuk', 'kuuuuuuuuuuk', 'kukuuukuukuk', '.k.kkk.kk.k.'] } }
];
export const creatureOf = (world: number) => LOOKS[world].creature;
export const lostIn = (world: number) => LOOKS[world].lost;
/** Every picture there is, for the test: they have to fit their square */
export const ALL_ART = [...HOPPERS, ...LOOKS.map(l => l.creature), ...LOOKS.map(l => l.car), ...LOOKS.map(l => l.floats)].map(({ rows, key }) => ({ rows, key }));

const drawThing = (pen: Pen, row: Row, n: number, { kind, x, long }: Thing, y: number, time: number) => {
  const look = LOOKS[row.world], left = Math.round(x * CELL), wide = long * CELL, right = row.go > 0;
  const each = (rows: Rows, key: Key) => {
    const art = right ? rows : flipped(rows), top = y + Math.floor((CELL - art.length) / 2);
    for (let i = 0; i < long; i++) pen.sprite(art, left + i * CELL + 1, top, key);
  };
  if (kind === 'L') {
    const { fill, light, end } = look.log;
    pen.rect(left + 1, y + 2, wide - 2, CELL - 4, fill);
    pen.rect(left + 2, y + 4, wide - 6, 1, light);
    pen.rect(left + 5, y + 8, wide - 14, 1, fill === 'brown' ? 'black' : light);
    pen.rect(left + wide - 4, y + 3, 3, CELL - 6, end);
  } else if (kind === 't' || kind === 'd') {
    const beat = dived(time), deep = kind === 'd' && beat > DIVE.under, sinking = kind === 'd' && (beat > DIVE.sink || beat < 0.2);
    if (deep) return;
    if (sinking) for (let i = 0; i < long; i++) pen.frame(left + i * CELL + 3, y + 3, CELL - 6, CELL - 6, look.wave);
    else each(look.floats.rows, kind === 'd' ? { ...look.floats.key, ...look.floats.dives } : look.floats.key);
  } else if (kind === 'train') {
    for (let i = 0; i < long; i++) {
      const at = left + i * CELL, engine = right ? i === long - 1 : i === 0, ink = engine ? 'red' : (['blue', 'green', 'orange', 'purple'] as const)[Math.floor(i / 2) % 4];
      pen.rect(at + (engine ? 0 : 1), y + 2, CELL - (engine ? 0 : 2), CELL - 4, ink);
      pen.rect(at + 4, y + 5, 6, 4, engine ? 'yellow' : 'white');
      for (const dx of [2, 9]) pen.rect(at + dx, y + CELL - 2, 3, 2, 'black');
    }
  } else if (kind === 'T') {
    const { box, line, cab } = look.lorry, at = right ? left + wide - 9 : left + 1, body = right ? left + 1 : left + 10;
    pen.rect(body, y + 2, wide - 11, CELL - 4, box);
    pen.rect(body, y + 6, wide - 11, 1, line);
    pen.rect(at, y + 3, 8, CELL - 6, cab);
    pen.rect(right ? at + 5 : at + 1, y + 4, 2, CELL - 8, 'sky');
  } else if (row.ghost) {
    // Faint, it is only an outline of itself; it flickers before it is back
    const faint = !isSolid(row, time) && !(isStirring(row, time) && Math.floor(time * 10) % 2);
    each(STAR, faint ? { w: 'slate', k: 'purple' } : { w: 'yellow', k: 'black' });
  } else {
    each(look.car.rows, { ...look.car.key, b: kind === 'R' ? look.racer : look.paints[n % look.paints.length] });
    if (kind === 'R') pen.rect(left + 2, y + 6, CELL - 4, 2, 'red');
  }
};

/** The ground of the nth row, across the window, from y down */
const drawGround = (pen: Pen, row: Row, n: number, y: number, time: number) => {
  const look = LOOKS[row.world], w = POND.w * CELL;
  const flecks = (ink: Ink, many: number, long = 2) => { for (let i = 0; i < many; i++) pen.rect((i * 41 + n * 29) % w, y + 2 + ((i * 5 + n * 3) % 10), long, 1, ink); };
  if (row.kind === 'river') {
    pen.rect(0, y, w, CELL, look.wet);
    flecks(look.wave, look.wet === 'black' ? 9 : 6, look.wet === 'black' ? 1 : 4);
  } else if (row.kind === 'road') {
    pen.rect(0, y, w, CELL, look.tar);
    for (let x = 4 + (n % 2) * 8; x < w; x += 22) pen.rect(x, y, 9, 1, look.paint);
  } else if (row.kind === 'rail') {
    pen.rect(0, y, w, CELL, look.ground);
    for (let x = 1; x < w; x += 8) pen.rect(x, y + 2, 4, CELL - 4, 'brown');
    for (const dy of [4, 9]) pen.rect(0, y + dy, w, 1, 'slate');
    const since = signalOf(row, time), on = since < TRAIN.warns && Math.floor(since * 6) % 2 === 0;
    for (const x of [2, w - 9]) {
      pen.rect(x, y + 3, 7, 7, 'black');
      pen.rect(x + 2, y + 5, 3, 3, on ? 'red' : since < TRAIN.warns ? 'yellow' : 'slate');
    }
  } else if (row.kind === 'ice') {
    pen.rect(0, y, w, CELL, 'sky');
    for (let i = 0; i < 8; i++) {
      const x = (i * 33 + n * 17) % w;
      for (let d = 0; d < 4; d++) pen.rect(x + d, y + 9 - d, 1, 1, 'white');
    }
  } else {
    pen.rect(0, y, w, CELL, look.ground);
    flecks(look.fleck, 9);
  }
  for (let x = 0; x < POND.w; x++) {
    if (row.squares[x] === '#') look.block(pen, x * CELL, y);
    else if (row.squares[x] === '~') {
      pen.rect(x * CELL, y, CELL, CELL, look.wet);
      pen.rect(x * CELL + 3, y + 4 + (x % 2) * 4, 5, 1, look.wave);
    } else if (row.kind === 'goal') for (let i = 0; i < 4; i++) pen.rect(x * CELL + (i % 2) * 7, y + CELL - 6 + Math.floor(i / 2) * 3, 7, 3, look.finish[(i + Math.floor(i / 2)) % 2]);
  }
};
export const drawRow = (pen: Pen, row: Row, n: number, y: number, time: number) => {
  drawGround(pen, row, n, y, time);
  for (const thing of thingsIn(row, time)) if (thing.x < POND.w) drawThing(pen, row, n, thing, y, time);
};
/** Its creature in a square; `awake`: it has seen somebody */
export const drawCreature = (pen: Pen, world: number, x: number, y: number, left: boolean, awake: boolean) => {
  const { rows, key } = LOOKS[world].creature;
  pen.sprite(left ? flipped(rows) : rows, x + 1, y + 1, key);
  if (!awake) return;
  pen.rect(x + 5, y - 9, 4, 5, 'red');
  pen.rect(x + 5, y - 3, 4, 2, 'red');
};
/** A picture of a world for its list: its ground and creature, its water and its road */
export const sceneOf = (world: number) => (pen: Pen) => {
  const row = (kind: Row['kind'], text: string, go: number): Row => ({ kind, world, row: text, go, squares: '.'.repeat(POND.w), phase: 0, every: 1, ghost: false, hard: 0 });
  const river = row('river', 'LL.t....................', 0.01), road = row('road', '.c.R....................', 1e-9);
  drawGround(pen, row('safe', '', 0), world + 1, 0, 0);
  LOOKS[world].block(pen, 2, 0);
  drawCreature(pen, world, 32, 0, true, false);
  drawRow(pen, { ...river, go: 1e-9 }, 2, 11, 0);
  drawRow(pen, road, 3, 23, 0);
};
/** A whole crossing, small: a dot or so to a row */
export const drawSmall = (pen: Pen, rows: readonly Row[], w: number, h: number) => {
  rows.forEach((row, n) => {
    const look = LOOKS[row.world], top = h - Math.round(((n + 1) * h) / rows.length), high = h - Math.round((n * h) / rows.length) - top, square = w / POND.w;
    pen.rect(0, top, w, high, row.kind === 'river' ? look.wet : row.kind === 'road' ? look.tar : row.kind === 'ice' ? 'sky' : row.kind === 'rail' ? 'brown' : look.ground);
    for (let x = 0; x < POND.w; x++) if (row.squares[x] !== '.') pen.rect(Math.round(x * square), top, 2, high, row.squares[x] === '~' ? look.wet : 'teal');
    if (row.kind === 'road' || row.kind === 'river') for (const { kind, x, long } of thingsIn(row, 0)) pen.rect(Math.round(x * square), top, Math.max(2, Math.round(long * square) - 1), 1, kind === 'L' ? look.log.fill : kind === 'T' ? look.lorry.box : row.ghost ? 'yellow' : row.kind === 'river' ? 'lime' : look.paints[n % 5]);
    if (row.creature !== undefined) pen.rect(Math.round(row.creature * square), top, 2, high, 'red');
    if (row.kind === 'goal') pen.rect(0, top, w, 1, 'white');
  });
};
export const nameOf = (world: number) => WORLDS[world].name;
