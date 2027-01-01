// What everyone gets up to on the progress bar while Computer loads
// (Opening.tsx): each has a way of arriving, something to do until the room is
// ready, and a trick for when they are poked (Alex, 2026-12-30). Nobody shares
// with anybody. Pure: what moves is written here as places in dots, and
// Opening.tsx turns it into movement.
import type { Ink } from './desktop/pen';
import { beep, hiss, later, tune, type Note } from './desktop/notes';

export type Rows = readonly string[];
/** When (0 to 1), dots across, dots down, degrees round, how wide, how tall, how much of it shows */
export type Frame = readonly [at: number, x?: number, y?: number, turn?: number, wide?: number, tall?: number, shown?: number];
export interface Move {
  ms: number;
  frames: readonly Frame[];
  /** Set off part of the way through, 0 to 1, so that two of a kind don't move as one */
  from?: number;
  /** At one speed, for what rolls or flows; anything else speeds up and slows down */
  even?: boolean;
}
export interface Part {
  /** What a trick calls it. `me` is the character */
  name: string;
  /** None for the character */
  art?: Rows;
  /** Its top left corner, in dots from that of the character's sixteen by fourteen. The bar is at 14 */
  x: number;
  y: number;
  move?: Move;
  /** Shows only this many dots of its width, for what flows past */
  window?: number;
  /** Hidden below the bar's top, for going under */
  dips?: boolean;
  /** Drawn the other way round */
  flip?: boolean;
  /** Not seen until a trick shows it */
  hidden?: boolean;
  /** What it turns and stretches about, as in CSS: its own middle, unless said */
  about?: string;
}
export interface Antic {
  /** What the loading screen says of them */
  said: string;
  icon: Rows;
  arrives: Move;
  parts: readonly Part[];
  trick: {
    ms: number;
    /** By part; `all` is everything at once */
    moves: Record<string, readonly Frame[]>;
    /** Six of these fly out of them */
    burst?: Rows;
    /** What it sounds like (speaker.ts) */
    sound: readonly Note[];
  };
}

/** One set of letters for everything here */
export const INKS: Record<string, Ink> = {
  k: 'black', s: 'slate', i: 'silver', m: 'mist', w: 'white', r: 'red', o: 'orange', y: 'yellow', g: 'green', l: 'lime',
  t: 'teal', b: 'sky', u: 'blue', p: 'purple', n: 'pink', h: 'brown'
};

const ball = (ink: string): Rows => ['.kk.', `k${ink}${ink}k`, `k${ink}${ink}k`, '.kk.'];
const flows = (rows: Rows, times: number): Rows => rows.map(row => row.repeat(times));

export const PROPS = {
  board: ['krrrrrrrrrrrrrrrrk', '.kkkkkkkkkkkkkkkk.', '..kyk........kyk..', '..kkk........kkk..'],
  water: flows(['..bbb...', '.bwwwb..', 'bbbbbbbb', 'ubbbubbb'], 5),
  ring: ['.kkkkkkkkkkkkkkkk.', 'krrwwrrwwrrwwrrwwk', 'krrwwrrwwrrwwrrwwk', '.kkkkkkkkkkkkkkkk.'],
  yarn: ['..kkk..', '.knnpk.', 'knpnnpk', 'knnpnnk', 'kpnnpnk', '.knpnk.', '..kkk..'],
  wing: ['...kkkk', '.kkhhhk', 'khhohhk', 'khohhk.', '.khhhk.', '..khk..', '..kkk..'],
  mirror: ['....k....', '....k....', '..kkkkk..', '.kiwbnik.', 'kwibiwnik', 'kiniwibik', 'kbiwnbiwk', '.kwibnik.', '..kkkkk..'],
  red: ball('r'), blue: ball('u'), yellow: ball('y'),
  horse: ['...kk.kk..', '..khhkhhk.', '.kohhhhhk.', 'kohhhkhhhk', 'kohhhhhkhk', '.kohhkkkk.', '.kohhk....', '..kkyk....', '...kyk....', '...kyk....', '...kyk....', '...kkk....'],
  car: ['....................kk......', '....................kbk.....', 'kkkkk...............kbbk....', 'kppppkkkkkkkkkkkkkkkkkkkkk..', 'kpppppppppppppppppppppppppk.', 'krppppppyyyppppppppppppppyyk', 'kppppppppppppppppppppppppppk', 'kkkkkkkkkkkkkkkkkkkkkkkkkkkk'],
  wheel: ['.kkk.', 'kiksk', 'kkwkk', 'kskik', '.kkk.'],
  wand: ['.y...', 'yyy..', '.yh..', '..hh.', '...hh', '....h'],
  star: ['..y..', '.yyy.', 'yyyyy', '.yyy.', '.y.y.'],
  puff: ['..iiii...', '.iwwwwii.', 'iwwmwwwwi', 'iwwwwwmwi', 'iwmwwwwwi', '.iiwwwwi.', '...iiii..'],
  marshmallow: ['......kkkk', 'hhhhhhkwwk', '......kwwk', '......kkkk'],
  fire: ['..o.o....', 'o.oooo.o.', 'ooyyyooo.', 'oyywyyyoo', 'ooyyyooo.', 'o.oooo.o.', '..o.o....'],
  surfboard: ['.kkkkkkkkkkkkkkkkkkkkkk.', 'kttttttwwttttttwwttttttk', '.kkkkkkkkkkkkkkkkkkkkkk.'],
  headphones: ['...pppppppp...', '..pp......pp..', '..p........p..', '..p........p..', '..p........p..', '.kkk......kkk.', 'kyyk......kyyk', 'kyyk......kyyk', '.kkk......kkk.'],
  note: ['..ppp', '..p.p', '..p.p', 'ppp..', 'ppp..'],
  bubble: ['.bbb.', 'b.w.b', 'bw..b', 'b...b', '.bbb.'],
  beachball: ['...kkkk...', '.kkrwwwkk.', '.krrwwwbk.', 'krrrwwbbbk', 'krrrwwbbbk', 'kyyywwgggk', 'kyyywwgggk', '.kyywwwgk.', '.kkywwwkk.', '...kkkk...'],
  rocket: ['.kkkkkkk..', 'krrkwwwwk.', 'krrkwwuwwk', 'krrkwwwwk.', '.kkkkkkk..'],
  flame: ['..o.oy', 'o.oyyw', 'ooyyww', 'o.oyyw', '..o.oy'],
  skis: ['...................kk.', 'kkkkkkkkkkkkkkkkkkkkrk', '.krrrrrrrrrrrrrrrrrrk.'],
  pole: ['rrr', '.k.', '.k.', '.k.', '.k.', '.k.', '.k.', '.k.', 'kkk', '.k.'],
  scarf: ['....rr', '.rrwrr', 'rrwr..', 'r.r...'],
  flake: ['b.b', '.b.', 'b.b'],
  pads: flows(['...kkkkkkkkkkkkk....', '..kgggglgggglgggk...', '...kkkkkkkkkkkkk....'], 4),
  fly: ['bb.bb', '.bkb.', '.kkk.'],
  tongue: ['nnnnnnnnnnnn', '.nnnnnnnnnnn'],
  pogo: ['rrrrrrrrr', '...iri...', '...rrr...', '...iri...', '...rrr...', '...iri...', '....r....'],
  dust: ['.iii.', 'iwwwi', 'iwwwi', '.iii.'],
  streaks: ['iiiiiiiiii....', '..............', '....iiiiiiiiii', '..............', 'iiiiiiiii.....'],
  shades: ['kkkkkkkkkk', 'kbkkkkkbkk', '.kkk..kkk.'],
  heart: ['.r.r.', 'rrrrr', 'rrrrr', '.rrr.', '..r..'],
  confetti: ['rr.yy', 'rr.yy', '.....', 'uu.ll', 'uu.ll'],
  splash: ['..b..', '.bbb.', 'bbwbb', 'bbbbb', '.bbb.'],
  spark: ['..o..', '.oyo.', 'oywyo', '.oyo.', '..o..'],
  tooth: ['wwwww', 'kwwwk', 'kkwkk', '.kwk.', '..k..'],
  treadmill: ['....kkkkkkkk....', '..kkiiiiiiiikk..', '.kii........iik.', '.ki..........ik.', 'kii..........iik', 'ki............ik', 'ki............ik', 'ki............ik', 'ki............ik', 'kii..........iik', '.ki..........ik.', '.kii........iik.', '..kkiiiiiiiikk..', '....kkkkkkkk....'],
  seed: ['.kk.', 'kwsk', 'kwsk', '.kk.'],
  perch: ['k............k', 'k............k', 'k............k', 'k............k', 'k............k', 'kkkkkkkkkkkkkk', 'khhhhhhhhhhhhk', 'kkkkkkkkkkkkkk'],
  feather: ['...rr', '.rryr', 'rryr.', 'ryr..', 'r....'],
  bin: ['kkkkkkkkkkkkkkkkkk', '.kimiimiimiimiimk.', '.kimiimiimiimiimk.', '.kimiimiimiimiimk.', '..kiimiimiimiiik..', '..kkkkkkkkkkkkkk..'],
  lid: ['.......kkkk.......', '.......k..k.......', '..kkkkkkkkkkkkkk..', 'kiiiiiiiiiiiiiiiik', 'kkkkkkkkkkkkkkkkkk'],
  bone: ['ww...ww', 'wwwwwww', 'ww...ww'],
  coffin: ['..kkkkkkkkkkkk..', '.khhhhhhhhhhhhk.', 'khhhhhhhhhhhhhhk', 'khhhhhyyyyhhhhhk', 'khhhhhhyyhhhhhhk', 'kkkkkkkkkkkkkkkk'],
  flying: ['pp.......pp', 'pppp.p.pppp', 'ppppppppppp', '.ppprprppp.', '..ppppppp..', '....p.p....'],
  lamp: ['......kk..........', '.....kyyk.........', 'kkk.kyyyyk...kkk..', 'kyykkyyyyykkk...k.', '.kyyyyyyyyyyk...k.', '..kkyyyyyyyykkkk..', '....kkoooookk.....', '...kkkkkkkkkk.....'],
  smoke: ['..ww...', '.wbbw..', 'wbbbbww', '.wbbbbw', '..wbbw.', '...ww..'],
  mound: ['......kkkkkk......', '...kkkhohhhhkkk...', '.kkhhhhhhohhhhokk.', 'khhohhhhhhhhhhhhhk', 'hhhhhhohhhhhohhhhh'],
  clod: ['.hh.', 'hohh', 'hhhh', '.hh.'],
  tennis: ['.kkkk.', 'klwllk', 'kwlllk', 'klllwk', 'kllwlk', '.kkkk.'],
  boat: ['k.....................k', 'khhhhhhhhhhhhhhhhhhhhhk', '.kohohohohohohohohohok.', '..khhhhhhhhhhhhhhhhhk..', '...kkkkkkkkkkkkkkkkk...'],
  flag: ['hkkkkkkkk', 'hkwwwwwkk', 'hkwkwkwkk', 'hkwwwwwkk', 'hkkwkwkkk', 'hkkkkkkkk', 'h........', 'h........', 'h........', 'h........', 'h........', 'h........'],
  coin: ['.kkk.', 'kywyk', 'kwyyk', 'kyyyk', '.kkk.'],
  barbell: ['.kk....................kk.', 'kssk..................kssk', 'ksrskkkkkkkkkkkkkkkkkksrsk', 'ksrsiiiiiiiiiiiiiiiiiisrsk', 'ksrskkkkkkkkkkkkkkkkkksrsk', 'kssk..................kssk', '.kk....................kk.'],
  hoop: ['..o.o.o..', '.oyoyoyo.', 'oyo...oyo', 'yo.....oy', 'oy.....yo', 'yo.....oy', 'oy.....yo', 'yo.....oy', 'oy.....yo', 'yo.....oy', 'oyo...oyo', '.oyoyoyo.', '...kkk...', '...kkk...', '..kkkkk..'],
  can: ['..kkkk......', '.k....k...kk', 'kttttttk.kkk', 'ktwttttkkk..', 'kttttttkk...', 'kttttttk....', '.kkkkkk.....'],
  flower: ['.nn.nn.', 'nnnynnn', '.nyyyn.', 'nnnynnn', '.nn.nn.', '...g...', '.ggg...', '...ggg.', '...g...', '...g...'],
  fish: ['..oooo..o', '.oowooooo', 'okoowooo.', '.ooowoooo', '..oooo..o'],
  honey: ['..kkkkkkkkkk..', '.kyyyyyyyyyyk.', '..kkkkkkkkkk..', '.koyooooooook.', 'kooyoowwwwoook', 'koooowyyyywook', 'kooooowwwwoook', '.kooooooooook.', '..kkkkkkkkkk..'],
  bee: ['.b.b..', '.bbb..', 'kykyk.', 'ykykyk', 'kykyk.'],
  plate: ['kkkkkkkkkkkkkk', '.kwwuwwuwwuwk.', '..kkkkkkkkkk..'],
  stick: ['h', 'h', 'h', 'h', 'h', 'h', 'h', 'h'],
  petal: ['.nn.', 'nnpn', 'nnnn', '.nn.'],
  blade: ['...k...', '.k.s.k.', '..sis..', 'kssisk.', '..sis..', '.k.s.k.', '...k...'],
  logTop: ['.kkkkkkk.', 'kyyoyoyyk', 'khkkkkkhk', 'khhohhhhk', 'khhhhohhk', 'khohhhhhk'],
  logLow: ['khhhhhohk', 'khohhhhhk', 'khhhohhhk', 'khhhhhhhk', 'kkkkkkkkk']
} as const satisfies Record<string, Rows>;
const P = PROPS;

const FEET = '50% 100%';
const me = (y = 0, move?: Move, more: Partial<Part> = {}): Part => ({ name: 'me', x: 0, y, move, about: FEET, ...more });
/** Rolling, one way round after the other */
const roll = (ms: number): Move => ({ ms, even: true, frames: [[0], [1, 0, 0, 360]] });
const flow = (by: number, ms: number): Move => ({ ms, even: true, frames: [[0], [1, -by]] });
/** Up and away, fading */
const drift = (x: number, y: number, ms: number, from: number): Move => ({ ms, from, even: true, frames: [[0, 0, 0, 0, 0.4, 0.4, 0], [0.2, x * 0.2, y * 0.2, 0, 1, 1, 1], [0.7, x * 0.7, y * 0.7, 0, 1, 1, 1], [1, x, y, 0, 1, 1, 0]] });
/** Wind, water or a bang, by how long */
const waves = (ms: number, y = 11): Part => ({ name: 'water', art: P.water, x: -8, y, window: 32, move: flow(8, ms) });

export const ANTICS: Record<string, Antic> = {
  Snail: {
    said: 'Greasing the skateboard…', icon: P.board,
    arrives: { ms: 1500, frames: [[0, -96], [0.75, 6], [1]] },
    parts: [
      me(-4, { ms: 1400, frames: [[0, 0, 0, -5], [0.5, 1, 0, 6], [1, 0, 0, -5]] }),
      { name: 'board', art: P.board, x: -1, y: 10, move: { ms: 700, frames: [[0], [0.5, 1], [1]] } }
    ],
    // A kickflip
    trick: {
      ms: 1100,
      sound: [beep(260, 0.16, 0.4, 0.12, 640, 'triangle'), hiss(0.05, 0.6, 0.92), beep(170, 0.06, 0.5, 0.92, 80), hiss(0.18, 0.2, 0.98)],
      burst: P.star, moves: { me: [[0], [0.15, 0, 1, 0, 1.1, 0.8], [0.5, 0, -17], [0.85, 0, 1, 0, 1.1, 0.8], [1]], board: [[0], [0.15], [0.32, 0, -6, 0, 1, -1], [0.5, 0, -8, 0, 1, 1], [0.68, 0, -5, 0, 1, -1], [0.85, 0, 0, 0, 1, 1], [1]] }
    }
  },
  Duck: {
    said: 'Filling the pool…', icon: P.ring,
    arrives: { ms: 1800, frames: [[0, -90], [0.3, -58, 0, -6], [0.6, -26, 0, 6], [1]] },
    parts: [
      me(-1, { ms: 1300, frames: [[0, 0, 0, -6], [0.5, 0, 2, 6], [1, 0, 0, -6]] }, { dips: true }),
      { name: 'ring', art: P.ring, x: -1, y: 8, move: { ms: 1300, frames: [[0, 0, 0, -4], [0.5, 0, 2, 4], [1, 0, 0, -4]] } },
      waves(900)
    ],
    // Under, and up again
    trick: {
      ms: 1500,
      sound: [hiss(0.3, 0.45, 0.4), beep(400, 0.25, 0.35, 0.42, 110, 'triangle'), hiss(0.22, 0.35, 0.86), beep(430, 0.1, 0.4, 1.02, 300), beep(450, 0.14, 0.4, 1.16, 290)],
      burst: P.splash, moves: { me: [[0], [0.12, 0, -6, 20], [0.3, 0, 17, 70], [0.5, 0, 17, 0], [0.7, 0, -12], [0.88, 0, 1, 0, 1.1, 0.85], [1]], ring: [[0], [0.3, 0, 1], [0.6, 0, -1, 8], [0.8, 0, 1, -8], [1]] }
    }
  },
  Cat: {
    said: 'Winding the yarn…', icon: P.yarn,
    arrives: { ms: 1400, frames: [[0, -90], [0.3, -58, -7], [0.45, -48], [0.75, -12, -8], [0.9], [1]] },
    parts: [
      me(0, { ms: 1800, frames: [[0, 0, 0, 0, 1.12, 0.84], [0.25, -2, 0, 0, 1.16, 0.78], [0.35, 2, -5, 8], [0.45, 3, 0, 0, 1.08, 0.9], [0.7, 0, 0, -6], [1, 0, 0, 0, 1.12, 0.84]] }),
      { name: 'yarn', art: P.yarn, x: 17, y: 7, move: { ms: 1800, frames: [[0], [0.33], [0.55, 11, -4, 300], [0.65, 10, 0, 330], [0.95, 0, 0, 0], [1]] } }
    ],
    // Has it
    trick: {
      ms: 1300,
      sound: [beep(560, 0.12, 0.45, 0, 920, 'triangle'), beep(920, 0.29, 0.45, 0.12, 430, 'triangle'), beep(620, 0.08, 0.3, 0.78, 1240, 'triangle')],
      burst: P.heart, moves: { me: [[0], [0.12, -3, 0, 0, 1.2, 0.7], [0.4, 9, -15, 200], [0.6, 14, 0, 360], [0.8, 12, 0, 350], [1, 0, 0, 360]], yarn: [[0], [0.4], [0.55, -2, 0, 0, 1.3, 0.6], [0.75, 0, -14, 400], [0.92], [1]] }
    }
  },
  Owl: {
    said: 'Clearing the runway…', icon: P.wing,
    arrives: { ms: 1700, frames: [[0, -80, -46, 16], [0.45, -28, -24, 12], [0.75, 0, -13, -6], [1]] },
    parts: [
      { name: 'left', art: P.wing, x: -6, y: 4, about: '100% 20%', move: { ms: 420, frames: [[0, 0, -5, 34], [0.5, 0, -2, -38], [1, 0, -5, 34]] } },
      { name: 'right', art: P.wing, x: 13, y: 4, flip: true, about: '100% 20%', move: { ms: 420, frames: [[0, 0, -5, 34], [0.5, 0, -2, -38], [1, 0, -5, 34]] } },
      me(0, { ms: 420, frames: [[0, 0, -2], [0.5, 0, -5], [1, 0, -2]] })
    ],
    // Loops the loop
    trick: {
      ms: 1500,
      sound: [beep(392, 0.2, 0.55, 0, 370, 'sine'), beep(415, 0.12, 0.5, 0.3, 392, 'sine'), beep(392, 0.45, 0.55, 0.46, 330, 'sine')],
      burst: P.star, moves: { all: [[0], [0.2, 14, -5, -45], [0.4, 18, -24, -130], [0.6, 0, -34, -200], [0.8, -14, -16, -290], [1, 0, 0, -360]] }
    }
  },
  Robot: {
    said: 'Hanging the disco ball…', icon: P.mirror,
    arrives: { ms: 1500, frames: [[0, 0, -90], [0.5, 0, 0, 0, 1.25, 0.6], [0.65, 0, -9], [0.8, 0, 0, 0, 1.1, 0.88], [1]] },
    parts: [
      me(0, { ms: 2000, frames: [[0, -3], [0.2, -3, 0, -8], [0.25, 3, 0, 0], [0.45, 3, 0, 8], [0.5, 0, 0, 0, -1, 1], [0.7, 0, -4, 0, -1, 1], [0.75, 0, 0, 0, 1, 1], [0.95, 0, -4], [1, -3]] }),
      { name: 'mirror', art: P.mirror, x: 17, y: -12, about: '50% 0%', move: { ms: 1600, frames: [[0, 0, 0, -9], [0.5, 0, 0, 9], [1, 0, 0, -9]] } },
      { name: 'light', art: P.star, x: 13, y: 3, move: { ms: 900, frames: [[0, 0, 0, 0, 0.3, 0.3, 0], [0.5, 2, 3, 90, 1, 1, 1], [1, 4, 6, 180, 0.3, 0.3, 0]] } },
      { name: 'light2', art: P.star, x: 25, y: 2, move: { ms: 900, from: 0.5, frames: [[0, 0, 0, 0, 0.3, 0.3, 0], [0.5, 1, 4, 90, 1, 1, 1], [1, 2, 8, 180, 0.3, 0.3, 0]] } }
    ],
    // Spins on its head
    trick: {
      ms: 1600,
      sound: tune([880, 440, 1320, 660, 990, 495, 1175, 587, 1760], 0.13, 0.28),
      burst: P.spark, moves: { me: [[0], [0.15, 0, -10, 90], [0.25, 0, -14, 180], [0.37, 0, -14, 180, -1, 1], [0.5, 0, -14, 180, 1, 1], [0.62, 0, -14, 180, -1, 1], [0.74, 0, -14, 180, 1, 1], [0.87, 0, -10, 270], [1, 0, 0, 360]] }
    }
  },
  Jester: {
    said: 'Counting the juggling balls…', icon: P.red,
    // Head over heels
    arrives: { ms: 1500, even: true, frames: [[0, -96, 0, -720], [0.5, -40, -8, -360], [0.95, 0, 0, 0], [1]] },
    parts: [
      me(0, { ms: 800, frames: [[0, -1, 0, -5], [0.5, 1, 0, 5], [1, -1, 0, -5]] }),
      ...(['red', 'blue', 'yellow'] as const).map((name, i): Part => ({
        name, art: P[name], x: 6, y: 2,
        move: { ms: 1200, from: i / 3, even: true, frames: [[0, -9, 4], [0.12, -8, -6], [0.25, -4, -13], [0.37, 0, -15], [0.5, 4, -13], [0.62, 8, -6], [0.75, 9, 4], [0.87, 0, 7], [1, -9, 4]] }
      }))
    ],
    // All of them, over the computer
    trick: {
      ms: 1500,
      sound: [beep(380, 0.5, 0.35, 0.15, 1500, 'sine'), beep(1500, 0.5, 0.35, 0.7, 420, 'sine'), ...later(1.22, tune([1047, 1319, 1568], 0.06, 0.3))],
      burst: P.confetti, moves: { me: [[0], [0.15, 0, 0, 0, 1.15, 0.75], [0.35, 0, -10, 180], [0.55, 0, 0, 360], [0.75, 0, 0, 360, 1.12, 0.85], [1, 0, 0, 360]], red: [[0], [0.15], [0.45, -20, -34], [0.85], [1]], blue: [[0], [0.15], [0.5, 0, -44], [0.9], [1]], yellow: [[0], [0.15], [0.45, 20, -34], [0.85], [1]] }
    }
  },
  Knight: {
    said: 'Saddling the horse…', icon: P.horse,
    arrives: { ms: 1500, even: true, frames: [[0, -96], [0.2, -76, -7, -8], [0.4, -56, 0, 6], [0.6, -36, -7, -8], [0.8, -14, 0, 6], [1]] },
    parts: [
      me(-2, { ms: 560, frames: [[0, 0, 0, 4], [0.5, 0, -3, -4], [1, 0, 0, 4]] }),
      { name: 'horse', art: P.horse, x: 9, y: 2, about: '30% 100%', move: { ms: 560, frames: [[0, 0, 0, 7], [0.5, 0, -3, -8], [1, 0, 0, 7]] } },
      { name: 'dust', art: P.dust, x: -4, y: 10, move: drift(-9, -3, 560, 0) }
    ],
    // Up on its hind leg, and a charge
    trick: {
      ms: 1500,
      sound: [...tune([392, 523, 659, 784], 0.09, 0.4), ...later(0.45, [beep(659, 0.09, 0.4), beep(784, 0.29, 0.42, 0.1)]), ...[0.9, 1, 1.15, 1.25].map(at => beep(150, 0.04, 0.6, at, 70, 'triangle'))],
      burst: P.dust, moves: { all: [[0], [0.2, -4, -2, -26], [0.4, -5, -3, -30], [0.62, 22, 0, 4], [0.75, 20], [1]] }
    }
  },
  Queen: {
    said: 'Bringing the car round…', icon: P.wheel,
    arrives: { ms: 1600, frames: [[0, -104], [0.8, 3, 0, 1], [0.9, -1, 0, -1], [1]] },
    parts: [
      me(-7, { ms: 1500, frames: [[0, 0, 0, -5], [0.5, 0, 0, 5], [1, 0, 0, -5]] }),
      { name: 'car', art: P.car, x: -6, y: 4, move: { ms: 260, frames: [[0], [0.5, 0, -0.6], [1]] } },
      { name: 'back', art: P.wheel, x: -2, y: 9, move: roll(500) },
      { name: 'front', art: P.wheel, x: 13, y: 9, move: roll(500) },
      { name: 'smoke', art: P.dust, x: -12, y: 8, move: drift(-8, -5, 900, 0) }
    ],
    // On two wheels
    trick: {
      ms: 1500,
      sound: [0, 0.22].flatMap(at => [beep(349, 0.14, 0.32, at), beep(440, 0.14, 0.32, at)]).concat([beep(1300, 0.28, 0.12, 0.8, 900), hiss(0.2, 0.3, 1.08)]),
      burst: P.confetti, moves: { all: [[0], [0.2, -3, -3, -17], [0.55, 8, -4, -22], [0.72, 6, 0, 3], [0.82, 5, -1, -2], [1]] }
    }
  },
  Wizard: {
    said: 'Looking up the spell…', icon: P.wand,
    // Out of a puff of smoke
    arrives: { ms: 900, frames: [[0, 0, 0, 0, 0.1, 0.1, 0], [0.4, 0, -6, 0, 0.1, 0.1, 0], [0.75, 0, -5, 0, 1.2, 1.2, 1], [1]] },
    parts: [
      me(-3, { ms: 2200, frames: [[0, 0, 0, -3], [0.5, 0, -4, 3], [1, 0, 0, -3]] }),
      { name: 'wand', art: P.wand, x: 14, y: 2, flip: true, about: '100% 100%', move: { ms: 1100, frames: [[0, 0, 0, -12], [0.5, 0, -4, 28], [1, 0, 0, -12]] } },
      { name: 'star', art: P.star, x: 18, y: 0, move: drift(9, -12, 1100, 0) },
      { name: 'star2', art: P.star, x: 18, y: 0, move: drift(15, -2, 1100, 0.4) },
      { name: 'puff', art: P.puff, x: 3, y: 2, hidden: true }
    ],
    // Gone, and back somewhere else, twice
    trick: {
      ms: 1800,
      sound: [hiss(0.25, 0.45, 0.12), ...later(0.3, tune([784, 988, 1175, 1568], 0.07, 0.28, 'sine')), hiss(0.25, 0.45, 1), ...later(1.2, tune([1568, 1976, 2349], 0.07, 0.28, 'sine'))],
      burst: P.star, moves: { me: [[0], [0.1, 0, 0, 0, 0, 1.4, 0], [0.25, -34, 0, 0, 0, 1.4, 0], [0.35, -34, 0, 0, 1, 1, 1], [0.5, -34], [0.58, -34, 0, 0, 0, 1.4, 0], [0.7, 0, 0, 0, 0, 1.4, 0], [0.82, 0, 0, 0, 1, 1, 1], [1]], puff: [[0, 0, 0, 0, 0.5, 0.5, 1], [0.2, 0, -4, 40, 2, 2, 0], [0.24, -34, 0, 0, 0.4, 0.4, 0], [0.28, -34, 0, 0, 0.6, 0.6, 1], [0.5, -34, -4, 40, 2, 2, 0], [0.68, 0, 0, 0, 0.4, 0.4, 0], [0.72, 0, 0, 0, 0.6, 0.6, 1], [1, 0, -4, 40, 2, 2, 0]] }
    }
  },
  Dragon: {
    said: 'Toasting the marshmallows…', icon: P.marshmallow,
    arrives: { ms: 1600, frames: [[0, -84, -30], [0.3, -52, -14], [0.6, -20, -22], [0.85, 0, 0, 0, 1.15, 0.8], [1]] },
    parts: [
      { name: 'stick', art: P.marshmallow, x: 17, y: 6, flip: true, move: { ms: 1500, frames: [[0, 0, 0, -4], [0.5, 1, -1, 4], [1, 0, 0, -4]] } },
      { name: 'fire', art: P.fire, x: 12, y: 6, about: '0% 50%', move: { ms: 1500, frames: [[0, 0, 0, 0, 0.1, 0.3, 0], [0.3, 0, 0, 0, 0.1, 0.3, 0], [0.4, 0, 0, 0, 1, 1, 1], [0.5, 0, 0, 0, 0.8, 1.2, 1], [0.6, 0, 0, 0, 1, 0.9, 1], [0.7, 0, 0, 0, 0.2, 0.3, 0], [1, 0, 0, 0, 0.1, 0.3, 0]] } },
      { name: 'blaze', art: P.fire, x: 12, y: 4, about: '0% 50%', hidden: true },
      me(0, { ms: 1500, frames: [[0], [0.3, -2, 0, -7], [0.42, 1, 0, 6], [0.6, 1, 0, 6], [0.8], [1]] })
    ],
    // A bit much
    trick: {
      ms: 1500,
      sound: [beep(90, 0.3, 0.4, 0.05, 160, 'triangle'), hiss(0.85, 0.9, 0.4), beep(150, 0.8, 0.5, 0.4, 55), beep(980, 0.1, 0.2, 1.3, 1500, 'sine')],
      burst: P.spark, moves: { me: [[0], [0.25, -5, 0, -12, 1.2, 1.15], [0.35, 1, 0, 8, 0.95, 1], [0.7, 0, 0, 7], [1]], blaze: [[0, 0, 0, 0, 0.1, 0.3, 0], [0.27, 0, 0, 0, 0.1, 0.3, 0], [0.35, 0, 0, 0, 3.4, 2.4, 1], [0.5, 0, 0, 0, 3, 2.9], [0.65, 0, 0, 0, 3.4, 2.3], [0.8, 0, 0, 0, 0.1, 0.3, 0], [1, 0, 0, 0, 0.1, 0.3, 0]], stick: [[0], [0.33], [0.5, -12, -26, 200], [0.8, 0, 0, 360], [1, 0, 0, 360]] }
    }
  },
  Starfish: {
    said: 'Waxing the surfboard…', icon: P.surfboard,
    arrives: { ms: 1800, frames: [[0, -96, -16, 14], [0.4, -48, -4, 6], [0.65, -20, -8, -10], [1]] },
    parts: [
      me(-5, { ms: 1500, frames: [[0, 0, 0, -9], [0.5, 1, -3, 8], [1, 0, 0, -9]] }),
      { name: 'board', art: P.surfboard, x: -4, y: 9, move: { ms: 1500, frames: [[0, 0, 0, -7], [0.5, 1, -3, 6], [1, 0, 0, -7]] } },
      waves(520)
    ],
    // Cartwheels off it and back on
    trick: {
      ms: 1500,
      sound: [...tune([196, 196, 233, 262, 233, 196, 294], 0.09, 0.34), hiss(0.35, 0.45, 1.2)],
      burst: P.splash, moves: { me: [[0], [0.12, 0, 1, 0, 1.1, 0.8], [0.5, 0, -22, 360], [0.85, 0, 0, 720], [1, 0, 0, 720]], board: [[0], [0.2, 0, 1], [0.5, 0, -1, 180], [0.8, 0, 1, 360], [1, 0, 0, 360]] }
    }
  },
  Crab: {
    said: 'Turning it up…', icon: P.headphones,
    // Sideways, of course, in time
    arrives: { ms: 1900, even: true, frames: [[0, -88], [0.2, -66, -4], [0.25, -60], [0.45, -44, -4], [0.5, -38], [0.7, -20, -4], [0.75, -14], [0.95, 0, -4], [1]] },
    parts: [
      me(0, { ms: 960, frames: [[0, -4], [0.12, -4, -3], [0.25, -4], [0.37, -4, -3], [0.5, 4], [0.62, 4, -3], [0.75, 4], [0.87, 4, -3], [1, -4]] }),
      { name: 'headphones', art: P.headphones, x: 1, y: -1, about: FEET, move: { ms: 960, frames: [[0, -4], [0.12, -4, -4], [0.25, -4], [0.37, -4, -4], [0.5, 4], [0.62, 4, -4], [0.75, 4], [0.87, 4, -4], [1, -4]] } },
      { name: 'note', art: P.note, x: 17, y: -2, move: drift(7, -15, 1400, 0) },
      { name: 'note2', art: P.note, x: -6, y: -2, move: drift(-7, -15, 1400, 0.5) }
    ],
    trick: {
      ms: 1600,
      sound: [0, 0.4, 0.8, 1.2].flatMap(at => [beep(120, 0.1, 0.8, at, 45, 'triangle'), beep(330, 0.08, 0.28, at + 0.1), beep(at % 0.8 ? 440 : 392, 0.08, 0.28, at + 0.2), hiss(0.04, 0.35, at + 0.3)]),
      burst: P.note, moves: { all: [[0], [0.12, 0, 0, 0, 1.2, 0.7], [0.25, 0, -16, 0, 1, 1.1], [0.38, 0, 0, 0, 1.2, 0.7], [0.5, 0, -16, 0, -1, 1.1], [0.62, 0, 0, 0, -1.2, 0.7], [0.75, 0, -16, 0, 1, 1.1], [0.88, 0, 0, 0, 1.2, 0.75], [1]] }
    }
  },
  Pufferfish: {
    said: 'Blowing the bubbles…', icon: P.bubble,
    // Let go of, like a balloon
    arrives: { ms: 1900, frames: [[0, -70, -40, 0, 0.6, 0.6], [0.25, -20, -46, 200, 0.7, 0.7], [0.5, -50, -14, 420, 0.8, 0.8], [0.75, -4, -20, 660, 0.9, 0.9], [1, 0, 0, 720]] },
    parts: [
      me(-3, { ms: 2400, frames: [[0, 0, 0, 0, 0.72, 0.72], [0.45, 0, -3, 0, 1.12, 1.12], [0.6, 0, -4, 3, 1.14, 1.14], [1, 0, 0, 0, 0.72, 0.72]] }, { about: '50% 50%' }),
      { name: 'bubble', art: P.bubble, x: 17, y: 5, move: drift(5, -22, 1900, 0) },
      { name: 'bubble2', art: P.bubble, x: 14, y: 5, move: drift(12, -17, 1900, 0.36) },
      { name: 'bubble3', art: P.bubble, x: -5, y: 6, move: drift(-6, -20, 1900, 0.7) }
    ],
    trick: {
      ms: 1500,
      sound: [beep(180, 0.6, 0.45, 0.1, 950, 'sine'), hiss(0.06, 0.8, 0.9), beep(950, 0.5, 0.35, 0.95, 160)],
      burst: P.bubble, moves: { me: [[0], [0.2, 0, 0, -4, 0.7, 0.7], [0.45, 0, -10, 6, 2.3, 2.3], [0.55, 1, -10, -6, 2.4, 2.4], [0.62, -1, -10, 6, 2.4, 2.4], [0.75, 0, -14, 200, 0.6, 0.6], [1, 0, 0, 360]] }
    }
  },
  Shark: {
    said: 'Humming that tune…', icon: P.tooth,
    arrives: { ms: 2100, frames: [[0, -96], [0.55, -14], [0.75, 0], [1]] },
    parts: [
      // Only its fin, now and then the rest of it
      me(0, { ms: 3000, frames: [[0, 0, 8], [0.3, 0, 8], [0.42, 0, -9, -24], [0.52, 2, -7, 6], [0.62, 2, 8, 22], [0.7, 0, 9], [1, 0, 8]] }, { dips: true, about: '50% 50%' }),
      waves(620)
    ],
    trick: {
      ms: 1500,
      sound: [beep(70, 0.28, 0.6, 0, 180, 'triangle'), hiss(0.3, 0.55, 0.2), beep(700, 0.03, 0.45, 0.72, 300), beep(700, 0.03, 0.45, 0.82, 300), hiss(0.4, 0.6, 1.12), beep(300, 0.25, 0.35, 1.14, 80, 'triangle')],
      burst: P.splash, moves: { me: [[0], [0.12, -6, 3], [0.35, 2, -30, -50], [0.5, 8, -34, 10], [0.62, 12, -26, 60], [0.78, 12, 6, 80], [0.85, 0, 8], [1]] }
    }
  },
  Octopus: {
    said: 'Pumping up the beach ball…', icon: P.beachball,
    arrives: { ms: 1700, frames: [[0, -92], [0.2, -74, 0, 0, 0.85, 1.12], [0.4, -50, 0, 0, 1.15, 0.86], [0.6, -30, 0, 0, 0.85, 1.12], [0.8, -8, 0, 0, 1.15, 0.86], [1]] },
    parts: [
      // Always a little late for it
      me(0, { ms: 2400, frames: [[0, -2], [0.2, 5, -6], [0.3, 6, 0, 0, 1.12, 0.85], [0.5, 6], [0.7, -4, -7], [0.8, -5, 0, 0, 1.12, 0.85], [1, -2]] }),
      { name: 'ball', art: P.beachball, x: 3, y: 4, move: { ms: 2400, frames: [[0, -9], [0.12, 6, -20, 90], [0.3, 19, 0, 200], [0.36, 20, -6, 230], [0.44, 19, 0, 260], [0.62, 2, -22, 120], [0.8, -17, 0, 20], [0.86, -17, -6, 10], [0.92, -14], [1, -9]] } }
    ],
    // Has got it at last
    trick: {
      ms: 1800,
      sound: [...[0.05, 0.45, 0.75].map(at => beep(230, 0.09, 0.5, at, 420, 'triangle')), ...later(0.95, tune([659, 784, 988, 784, 988, 1319], 0.08, 0.3))],
      burst: P.heart, moves: { me: [[0], [0.15, 0, 0, 0, 1.15, 0.75], [0.35, 0, -10], [0.5, 0, 0, 0, 1.1, 0.88], [0.7, 0, 0, -8], [0.85, 0, 0, 8], [1]], ball: [[0], [0.15], [0.35, 0, -26, 200], [0.5, 0, -14, 500], [0.85, 0, -14, 1400], [1, 0, 0, 1440]] }
    }
  },
  Turtle: {
    said: 'Lighting the rocket…', icon: P.rocket,
    arrives: { ms: 1300, frames: [[0, -110], [0.55, 14], [0.75, -4], [1]] },
    parts: [
      { name: 'flame', art: P.flame, x: -9, y: -2, about: '100% 50%', move: { ms: 200, frames: [[0, 0, 0, 0, 1, 1], [0.5, 0, 0, 0, 1.5, 0.8], [1, 0, 0, 0, 1, 1]] } },
      { name: 'rocket', art: P.rocket, x: -3, y: -2, move: { ms: 160, frames: [[0], [0.5, 0, -0.5, 1], [1]] } },
      me(0, { ms: 900, frames: [[0, 0, 0, -2], [0.5, 1, -2, 2], [1, 0, 0, -2]] }),
      { name: 'smoke', art: P.dust, x: -14, y: -2, move: drift(-12, 4, 600, 0) }
    ],
    // Off the edge of the world, and round again
    trick: {
      ms: 1700,
      sound: [hiss(0.75, 0.6, 0.12), beep(110, 0.75, 0.3, 0.12, 900), beep(1100, 0.55, 0.25, 0.95, 220), hiss(0.2, 0.35, 1.45)],
      burst: P.spark, moves: { all: [[0], [0.12, -6], [0.45, 190, -30, -12], [0.46, 190, -30, -12, 1, 1, 0], [0.5, -190, -10, 0, 1, 1, 0], [0.51, -190, -10, 0, 1, 1, 1], [0.88, 5], [1]] }
    }
  },
  Penguin: {
    said: 'Making some snow…', icon: P.flake,
    arrives: { ms: 1700, frames: [[0, -90, -40, 26], [0.4, -36, -14, 22], [0.55, -20, -16, -8], [0.75, 0, 1, 0, 1.1, 0.85], [1]] },
    parts: [
      { name: 'scarf', art: P.scarf, x: -3, y: 4, about: '100% 50%', move: { ms: 420, frames: [[0, 0, -2, -10], [0.5, 0, -2, 14], [1, 0, -2, -10]] } },
      me(-2, { ms: 1300, frames: [[0, 0, 0, 7], [0.5, 0, 0, -5, 1.05, 0.93], [1, 0, 0, 7]] }),
      { name: 'skis', art: P.skis, x: -2, y: 11, move: { ms: 1300, frames: [[0, -1], [0.5, 2], [1, -1]] } },
      { name: 'pole', art: P.pole, x: 15, y: 2, about: '50% 10%', move: { ms: 1300, frames: [[0, 0, 0, 38], [0.5, 0, 0, -16], [1, 0, 0, 38]] } },
      { name: 'flake', art: P.flake, x: 22, y: -14, move: drift(-22, 26, 1500, 0) },
      { name: 'flake2', art: P.flake, x: 30, y: -10, move: drift(-34, 20, 1500, 0.4) },
      { name: 'flake3', art: P.flake, x: 8, y: -15, move: drift(-22, 27, 1500, 0.75) }
    ],
    // Off a jump, with a backflip
    trick: {
      ms: 1600,
      sound: [hiss(0.22, 0.3), beep(420, 0.55, 0.32, 0.22, 1250, 'sine'), beep(1250, 0.45, 0.32, 0.78, 420, 'sine'), hiss(0.25, 0.5, 1.28), ...later(1.3, tune([1319, 1568], 0.08, 0.25, 'sine'))],
      burst: P.flake, moves: { all: [[0], [0.15, -4, 0, 0, 1.08, 0.86], [0.5, 4, -30, -190], [0.8, 0, 0, -360], [0.88, 0, 0, -360, 1.12, 0.8], [1, 0, 0, -360]] }
    }
  },
  Frog: {
    said: 'Laying out the lily pads…', icon: P.fly,
    arrives: { ms: 1500, frames: [[0, -96], [0.17, -78, -16], [0.33, -62, 0, 0, 1.15, 0.8], [0.5, -46, -16], [0.66, -30, 0, 0, 1.15, 0.8], [0.83, -14, -16], [1]] },
    parts: [
      { name: 'pads', art: P.pads, x: -11, y: 11, window: 40, move: { ms: 900, frames: [[0], [0.25], [0.75, -20], [1, -20]] } },
      me(-2, { ms: 900, frames: [[0, 0, 1, 0, 1.12, 0.84], [0.25, 0, 0, 0, 1.12, 0.8], [0.5, 0, -13, 0, 0.94, 1.08], [0.75, 0, 1, 0, 1.14, 0.8], [1, 0, 1, 0, 1.12, 0.84]] }),
      { name: 'tongue', art: P.tongue, x: 9, y: 6, about: '0% 50%', hidden: true },
      { name: 'fly', art: P.fly, x: 21, y: -10, move: { ms: 1100, frames: [[0], [0.25, 3, -3], [0.5, 0, -5], [0.75, -3, -2], [1]] } }
    ],
    // Got it. There is always another
    trick: {
      ms: 1500,
      sound: [...[0, 0.05, 0.1].map(at => beep(190, 0.035, 0.5, at, 260)), beep(300, 0.18, 0.4, 0.28, 1300, 'triangle'), beep(1000, 0.18, 0.35, 0.5, 300, 'triangle'), beep(170, 0.14, 0.6, 0.86, 90, 'triangle')],
      burst: P.heart, moves: { tongue: [[0, 0, 0, -45, 0, 1, 0], [0.18, 0, 0, -45, 0, 1, 1], [0.32, 0, 0, -45, 1.4, 1, 1], [0.5, 0, 0, -45, 0, 1, 1], [0.55, 0, 0, -45, 0, 1, 0], [1, 0, 0, -45, 0, 1, 0]], fly: [[0], [0.32], [0.5, -13, 15, 0, 0.6, 0.6], [0.52, -13, 15, 0, 0.6, 0.6, 0], [0.7, 26, -10, 0, 1, 1, 0], [0.72, 26, -10, 0, 1, 1, 1], [1]], me: [[0], [0.5], [0.6, 0, 0, 0, 1.2, 0.85], [0.72, 0, 0, 0, 0.92, 1.1], [0.84, 0, 0, 0, 1.12, 0.9], [1]] }
    }
  },
  Rabbit: {
    said: 'Oiling the pogo stick…', icon: P.pogo,
    arrives: { ms: 1500, frames: [[0, -96], [0.17, -78, -24, 8], [0.33, -62], [0.5, -46, -24, 8], [0.66, -30], [0.83, -12, -20, 6], [1]] },
    parts: [
      { name: 'pogo', art: P.pogo, x: 2, y: 7, about: FEET, move: { ms: 620, frames: [[0, 0, 0, 0, 1, 0.55], [0.5, 0, -12], [1, 0, 0, 0, 1, 0.55]] } },
      me(-7, { ms: 620, frames: [[0, 0, 2.5, 0, 1.08, 0.88], [0.5, 0, -12, 0, 0.96, 1.06], [1, 0, 2.5, 0, 1.08, 0.88]] })
    ],
    trick: {
      ms: 1600,
      sound: [0.12, 0.2, 0.28].map((at, i) => beep(150 + i * 90, 0.22, 0.32, at, 520 + i * 240, 'triangle')).concat([beep(900, 0.4, 0.22, 0.75, 260, 'sine'), beep(200, 0.2, 0.45, 1.36, 480, 'triangle')]),
      burst: P.star, moves: { all: [[0], [0.15, 0, 1, 0, 1.2, 0.6], [0.5, 0, -48, 360], [0.8, 0, 0, 720], [0.87, 0, 1, 720, 1.2, 0.65], [1, 0, 0, 720]] }
    }
  },
  Cheetah: {
    said: 'Finding the sunglasses…', icon: P.shades,
    // Too fast to stop: past, and back
    arrives: { ms: 1500, frames: [[0, -120], [0.3, 42, 0, 14], [0.45, 46, 0, -10], [0.8, -4, 0, -8], [1]] },
    parts: [
      { name: 'streaks', art: P.streaks, x: -16, y: 3, about: '100% 50%', move: { ms: 340, even: true, frames: [[0, 6, 0, 0, 0.3, 1, 0], [0.3, 3, 0, 0, 1, 1, 1], [1, -10, 0, 0, 0.6, 1, 0]] } },
      me(0, { ms: 300, frames: [[0, 0, 0, 6], [0.5, 0, -3, 10], [1, 0, 0, 6]] }),
      { name: 'shades', art: P.shades, x: 1, y: 5, move: { ms: 300, frames: [[0, 0, 0, 6], [0.5, 0, -3, 10], [1, 0, 0, 6]] } },
      { name: 'dust', art: P.dust, x: -4, y: 10, move: drift(-14, -2, 420, 0) },
      { name: 'dust2', art: P.dust, x: -4, y: 10, move: drift(-12, -6, 420, 0.5) }
    ],
    // A lap, before you can blink, and the glasses land after
    trick: {
      ms: 1500,
      sound: [beep(160, 0.26, 0.35, 0.08, 1500), hiss(0.25, 0.4, 0.1), beep(1500, 0.28, 0.35, 0.45, 160), hiss(0.12, 0.45, 0.72), beep(1760, 0.09, 0.22, 1.28, undefined, 'sine')],
      burst: P.dust, moves: { me: [[0], [0.1, -5, 0, -12], [0.25, 130, 0, 14], [0.26, 130, 0, 14, 1, 1, 0], [0.3, -130, 0, 14, 1, 1, 0], [0.31, -130, 0, 14, 1, 1, 1], [0.5, 3, 0, -10], [0.6], [1]], shades: [[0], [0.12, 0, -10, 90], [0.4, 0, -22, 500], [0.7, 0, -10, 700], [0.85, 0, 0, 720], [1, 0, 0, 720]] }
    }
  },
  Hamster: {
    said: 'Oiling the wheel…', icon: P.seed,
    arrives: { ms: 1500, even: true, frames: [[0, -92], [0.14, -80, -2, 5], [0.28, -66, 0, -4], [0.42, -52, -2, 5], [0.57, -38, 0, -4], [0.71, -24, -2, 5], [0.86, -10, 0, -4], [1]] },
    parts: [
      { name: 'wheel', art: P.treadmill, x: 0, y: -2, move: { ms: 640, even: true, frames: [[0, 0, 0, 0, 1.45, 1.35], [1, 0, 0, -360, 1.45, 1.35]] } },
      me(0, { ms: 320, frames: [[0, -1, 0, 5], [0.5, 1, -1, -4], [1, -1, 0, 5]] }),
      { name: 'dust', art: P.dust, x: -9, y: 9, move: drift(-9, -6, 760, 0) }
    ],
    // Too fast: round with the wheel, and the seeds come out of its cheeks
    trick: {
      ms: 1400,
      sound: [0, 0.1, 0.19, 0.27, 0.34, 0.4, 0.46, 0.52].map((at, i) => beep(520 + i * 90, 0.05, 0.34, at, 760 + i * 110, 'triangle')).concat([beep(1500, 0.5, 0.32, 0.6, 420, 'triangle'), hiss(0.1, 0.5, 1.12)]),
      burst: P.seed, moves: { me: [[0], [0.2, 4, -4, -60], [0.4, 0, -12, -180], [0.6, -4, -4, -300], [0.78, 0, 0, -360, 1.2, 0.75], [1, 0, 0, -360]] }
    }
  },
  Parrot: {
    said: 'Saying it twice, saying it twice…', icon: P.feather,
    arrives: { ms: 1600, frames: [[0, -70, -50, 20], [0.3, -44, -24, -10], [0.6, -14, -18, 12], [0.85, 0, -3, -6], [1]] },
    parts: [
      { name: 'perch', art: P.perch, x: 1, y: 7, about: '50% -200%', move: { ms: 1700, frames: [[0, 0, 0, -9], [0.5, 0, 0, 9], [1, 0, 0, -9]] } },
      me(-2, { ms: 1700, frames: [[0, 2, 0, -9], [0.5, -2, 0, 9], [1, 2, 0, -9]] })
    ],
    // Right over the bar, and again, as with everything it does
    trick: {
      ms: 1700,
      sound: [0, 0.85].flatMap(by => [beep(700, 0.3, 0.34, by, 1400, 'triangle'), beep(1400, 0.12, 0.34, by + 0.34, 900), beep(1400, 0.14, 0.34, by + 0.5, 800)]),
      burst: P.feather, moves: { me: [[0], [0.12, 8, 2, 90], [0.25, 0, 14, 180], [0.37, -8, 2, 270], [0.5, 0, 0, 360], [0.62, 8, 2, 450], [0.75, 0, 14, 540], [0.87, -8, 2, 630], [1, 0, 0, 720]] }
    }
  },
  Raccoon: {
    said: 'Looking through the bins…', icon: P.bone,
    // On tiptoe, so that nobody hears
    arrives: { ms: 2000, frames: [[0, -92, 0, 6], [0.2, -72, -3, -6], [0.35, -66, 0, 6], [0.55, -40, -3, -6], [0.7, -34, 0, 6], [0.9, -4, -3, -4], [1]] },
    parts: [
      me(-1, { ms: 2600, frames: [[0, 0, 9], [0.2, 0, 9], [0.3, 0, -5], [0.45, 0, -5, -8], [0.6, 0, -5, 8], [0.72, 0, -4], [0.82, 0, 9], [1, 0, 9]] }, { dips: true }),
      { name: 'bin', art: P.bin, x: -1, y: 8, move: { ms: 2600, frames: [[0], [0.18, 0, 0, 2], [0.26, 0, 0, -2], [0.32], [1]] } },
      { name: 'lid', art: P.lid, x: -1, y: 3, about: '100% 100%', move: { ms: 2600, frames: [[0], [0.2], [0.3, 4, -2, 62], [0.72, 4, -2, 62], [0.84], [1]] } }
    ],
    // All of it, everywhere
    trick: {
      ms: 1600,
      sound: [hiss(0.07, 0.5, 0.1), beep(900, 0.05, 0.4, 0.12, 500), hiss(0.07, 0.5, 0.34), beep(760, 0.05, 0.4, 0.36, 420), ...[0.9, 1.05, 1.17, 1.26, 1.33, 1.39, 1.44].map((at, i) => beep(1250 - (i % 2) * 260, 0.06, 0.34 - i * 0.03, at, 1000 - (i % 2) * 200, 'triangle'))],
      burst: P.bone, moves: { bin: [[0], [0.1, -2, 0, -9], [0.2, 2, 0, 9], [0.3, -2, 0, -9], [0.4], [1]], lid: [[0], [0.3], [0.5, 14, -30, 300], [0.75, 4, -8, 660], [0.85, 0, 0, 720], [1, 0, 0, 720]], me: [[0], [0.35, 0, 6], [0.55, 0, -20, 0, 1.1, 1.1], [0.8, 0, 2], [1]] }
    }
  },
  Vampire: {
    said: 'Counting everything. Ah, ah…', icon: P.flying,
    // As a bat would, if it had his face
    arrives: { ms: 1900, frames: [[0, -74, -44, -14, 0.5, 0.5], [0.3, -40, -20, 12, 0.6, 0.6], [0.55, -24, -34, -12, 0.75, 0.75], [0.8, -4, -14, 8, 0.9, 0.9], [1]] },
    parts: [
      { name: 'bat', art: P.flying, x: -12, y: -10, move: { ms: 2200, frames: [[0, 0, 0, 0, 1, 1], [0.12, 5, -4, 6, 1, 0.5], [0.25, 11, 0, 0, 1, 1], [0.37, 17, -4, -6, 1, 0.5], [0.5, 22, 0, 0, 1, 1], [0.62, 17, 4, -6, 1, 0.5], [0.75, 11, 2, 0, 1, 1], [0.87, 5, 4, 6, 1, 0.5], [1]] } },
      me(-4, { ms: 2800, frames: [[0, 0, 11], [0.25, 0, 11], [0.45, 0, 0], [0.75, 0, -1], [0.9, 0, 11], [1, 0, 11]] }, { dips: true }),
      { name: 'coffin', art: P.coffin, x: 0, y: 8 }
    ],
    // One! Two! Three!
    trick: {
      ms: 1700,
      sound: [0, 0.35, 0.7].map((at, i) => beep([392, 440, 494][i], 0.2, 0.4, at, [370, 415, 466][i])).concat([beep(0, 0.4, 0.4, 1.1, undefined, 'noise'), beep(520, 0.4, 0.34, 1.1, 130, 'triangle')]),
      burst: P.flying, moves: { me: [[0], [0.1, 0, -7, 0, 1.1, 1.1], [0.2], [0.31, 0, -12, 0, 1.15, 1.15], [0.41], [0.52, 0, -18, 0, 1.25, 1.25], [0.64, 0, -18, 0, 1.25, 1.25], [0.8, 0, 3, 0, 1.1, 0.8], [1]], coffin: [[0], [0.52], [0.66, 0, 1, 0, 1.06, 0.8], [0.8], [1]] }
    }
  },
  Genie: {
    said: 'Rubbing the lamp…', icon: P.lamp,
    // Out of the lamp, as thin as smoke to begin with
    arrives: { ms: 1500, frames: [[0, 8, 14, 0, 0.05, 0.1, 0], [0.35, 8, 6, 20, 0.2, 0.6, 1], [0.6, -5, -6, -14, 0.6, 1.3, 1], [0.8, 3, -4, 6, 1.1, 1.1, 1], [1]] },
    parts: [
      { name: 'smoke', art: P.smoke, x: 2, y: 3, move: drift(4, -10, 1300, 0) },
      { name: 'smoke2', art: P.smoke, x: 7, y: 3, move: drift(-5, -12, 1300, 0.5) },
      me(-7, { ms: 2600, frames: [[0, -3, 0, -5], [0.25, 0, -3], [0.5, 3, 0, 5], [0.75, 0, -3], [1, -3, 0, -5]] }),
      { name: 'lamp', art: P.lamp, x: -1, y: 6, move: { ms: 1300, frames: [[0, 0, 0, -2], [0.5, 0, 0, 2], [1, 0, 0, -2]] } }
    ],
    // Three wishes, granted
    trick: {
      ms: 1800,
      sound: [beep(262, 0.5, 0.34, 0, 1400, 'sine'), ...later(0.5, tune([988, 1047, 1319, 1397, 1661, 2093], 0.09, 0.3, 'triangle')), beep(2637, 0.5, 0.2, 1.1, undefined, 'sine')],
      burst: P.star, moves: { me: [[0], [0.2, 0, 8, 0, 0.3, 0.3], [0.45, 0, -20, 360, 1.7, 1.7], [0.65, 0, -20, 360, 1.6, 1.6], [0.85, 0, 0, 720, 1.05, 0.9], [1, 0, 0, 720]], lamp: [[0], [0.15, 0, 0, -12], [0.25, 0, 0, 12], [0.35, 0, 0, -8], [0.5], [1]] }
    }
  },
  Mole: {
    said: 'Digging a way in…', icon: P.mound,
    // Under the bar the whole way, but for the earth on top
    arrives: { ms: 1900, even: true, frames: [[0, -98, 9], [0.3, -64, 8, -2], [0.6, -30, 9, 2], [0.85, 0, 8], [1]] },
    parts: [
      me(-3, { ms: 2400, frames: [[0, 0, 16], [0.15, 0, 16], [0.3, 0, -2], [0.42, -2, 0, -8], [0.58, 2, 0, 8], [0.72, 0, 0], [0.85, 0, 16], [1, 0, 16]] }, { dips: true }),
      { name: 'mound', art: P.mound, x: -1, y: 10, about: FEET, move: { ms: 2400, frames: [[0, 0, 0, 0, 1, 0.9], [0.22, 0, 0, 0, 1.08, 1.15], [0.35], [0.8], [1, 0, 0, 0, 1, 0.9]] } },
      { name: 'clod', art: P.clod, x: -2, y: 9, move: drift(-9, -7, 1200, 0) },
      { name: 'clod2', art: P.clod, x: 13, y: 9, move: drift(9, -8, 1200, 0.5) }
    ],
    // Down here, and up over there
    trick: {
      ms: 1700,
      sound: [...[0, 0.1, 0.2, 0.3].map(at => hiss(0.06, 0.45, at)), beep(300, 0.14, 0.5, 0.5, 700, 'triangle'), ...[0.8, 0.9, 1].map(at => hiss(0.06, 0.45, at)), beep(400, 0.16, 0.5, 1.2, 950, 'triangle')],
      burst: P.clod, moves: { all: [[0], [0.25], [0.3, 26], [0.6, 26], [0.66], [1]], me: [[0], [0.2, 0, 18], [0.3, 0, 18], [0.42, 0, -14, 180], [0.56, 0, 18, 360], [0.68, 0, 18, 360], [0.8, 0, -12, 360], [1, 0, 0, 360]] }
    }
  },
  Bulldog: {
    said: 'Throwing the ball. Again…', icon: P.tennis,
    // After it, and not stopping in time
    arrives: { ms: 1500, frames: [[0, -96], [0.2, -72, -3, -8], [0.4, -48, 0, 8], [0.6, -20, -3, -8], [0.8, 7, 0, 10], [1]] },
    parts: [
      me(0, { ms: 1700, frames: [[0, 0, 0, 0, 1.05, 0.94], [0.2, 0, -1, -10], [0.45, 3, -6, 8], [0.55, 4, 0, 0, 1.12, 0.86], [0.75, 1, 0, -4], [1, 0, 0, 0, 1.05, 0.94]] }),
      { name: 'tennis', art: P.tennis, x: 18, y: 8, move: { ms: 1700, frames: [[0], [0.25, 3, -14, 90], [0.5, 6, 0, 180], [0.7, 8, -6, 270], [0.85, 4, 0, 330], [1, 0, 0, 360]] } }
    ],
    // Swallowed it. No, here it is
    trick: {
      ms: 1600,
      sound: [beep(180, 0.14, 0.55, 0, 260), beep(520, 0.16, 0.45, 0.42, 130, 'triangle'), beep(180, 0.12, 0.5, 0.8, 110), beep(160, 0.16, 0.6, 1.08, 250), beep(300, 0.2, 0.4, 1.16, 900, 'triangle')],
      burst: P.bone, moves: { tennis: [[0], [0.2, -10, -6, 0], [0.3, -12, 0, 0, 0.3, 0.3], [0.65, -12, 0, 0, 0.3, 0.3], [0.8, 4, -22, 400], [1, 0, 0, 720]], me: [[0], [0.15, 0, -4, -14], [0.3, 0, 0, 0, 1.2, 0.8], [0.45, 0, 0, 0, 1.3, 1.1], [0.6, 0, 0, 0, 1.35, 1.1], [0.72, 0, -3, 14], [1]] }
    }
  },
  Pirate: {
    said: 'Hoisting the flag…', icon: P.flag,
    arrives: { ms: 2100, frames: [[0, -104, 0, 5], [0.25, -78, 0, -5], [0.5, -48, 0, 5], [0.75, -16, 0, -4], [1]] },
    parts: [
      { name: 'flag', art: P.flag, x: -4, y: -6, about: '0% 100%', move: { ms: 1900, frames: [[0, 0, 0, -6], [0.5, 0, 1, 5], [1, 0, 0, -6]] } },
      me(-3, { ms: 1900, frames: [[0, 0, 0, -5], [0.5, 0, 1, 5], [1, 0, 0, -5]] }),
      { name: 'boat', art: P.boat, x: -4, y: 8, move: { ms: 1900, frames: [[0, 0, 0, -5], [0.5, 0, 1, 5], [1, 0, 0, -5]] } },
      waves(1300, 12)
    ],
    // Fire!
    trick: {
      ms: 1700,
      sound: [beep(1500, 0.35, 0.2, 0, 700, 'sine'), hiss(0.35, 0.8, 0.4), beep(140, 0.35, 0.8, 0.4, 50, 'triangle'), ...later(0.95, tune([1976, 2349, 1760, 2637, 2093], 0.08, 0.26, 'triangle'))],
      burst: P.coin, moves: { all: [[0], [0.2, 2, 0, 4], [0.3, -12, -2, -16], [0.5, -6, 0, 8], [0.7, -2, 0, -5], [0.85, 0, 0, 2], [1]], me: [[0], [0.25, 0, 2], [0.35, 0, -12, -14], [0.55, 0, 0, 6], [0.75, 0, -5], [1]] }
    }
  },
  Moose: {
    said: 'Warming up the antlers…', icon: P.barbell,
    arrives: { ms: 2000, frames: [[0, -100, 0, 3], [0.25, -74, -1, -3], [0.5, -48, 0, 3], [0.75, -22, -1, -3], [1]] },
    parts: [
      me(0, { ms: 1800, frames: [[0, 0, 0, 0, 1.1, 0.8], [0.3, 0, 0, 0, 1.12, 0.78], [0.5, 0, -1, 0, 0.96, 1.06], [0.75, 0, 0, 0, 0.98, 1.03], [1, 0, 0, 0, 1.1, 0.8]] }),
      { name: 'barbell', art: P.barbell, x: -5, y: -6, move: { ms: 1800, frames: [[0, 0, 4, -2], [0.3, 0, 5, 2], [0.5, 0, -2, 0], [0.75, 0, -1, 1], [1, 0, 4, -2]] } }
    ],
    // All the way up, and under it again
    trick: {
      ms: 1800,
      sound: [beep(165, 0.35, 0.5, 0, 350, 'triangle'), beep(700, 0.4, 0.22, 0.4, 1500, 'sine'), beep(1500, 0.4, 0.22, 0.8, 700, 'sine'), beep(110, 0.25, 0.8, 1.26, 60, 'triangle'), hiss(0.12, 0.6, 1.26), beep(262, 0.3, 0.4, 1.5, 196, 'triangle')],
      burst: P.spark, moves: { barbell: [[0], [0.12, 0, 6], [0.45, 0, -40, 180], [0.7, 0, 6, 360], [0.85, 0, 0, 360], [1, 0, 0, 360]], me: [[0], [0.12, 0, 0, 0, 1.15, 0.7], [0.25, 0, -4, 0, 0.9, 1.15], [0.45, 0, 0, 0, 1, 1], [0.7, 0, 0, 0, 1.3, 0.55], [0.85, 0, 0, 0, 0.95, 1.08], [1]] }
    }
  },
  Lion: {
    said: 'Lighting the hoop…', icon: P.hoop,
    arrives: { ms: 1700, frames: [[0, -96], [0.3, -60, 0], [0.45, -46, -18, -14], [0.6, -28, 0, 6], [0.8, -8], [1]] },
    parts: [
      { name: 'hoop', art: P.hoop, x: 19, y: -1, about: FEET, move: { ms: 320, frames: [[0], [0.5, 0, 0, 0, 1.05, 1.03], [1]] } },
      // He isn't sure about it
      me(0, { ms: 2200, frames: [[0], [0.2, -4, 0, 4], [0.35, -4, 0, 0, 1.1, 0.85], [0.5, 2, -3, -6], [0.6, 3, 0], [0.8, 0, 0, 5], [1]] })
    ],
    // Through it, there and back
    trick: {
      ms: 1700,
      sound: [beep(131, 0.3, 0.55, 0, 294), hiss(0.3, 0.45, 0.28), beep(300, 0.3, 0.3, 0.28, 900, 'sine'), hiss(0.3, 0.45, 0.85), beep(900, 0.3, 0.3, 0.85, 300, 'sine'), ...later(1.25, tune([523, 659, 784], 0.1, 0.38))],
      burst: P.spark, moves: { me: [[0], [0.12, -6, 0, 0, 1.15, 0.8], [0.28, 16, -12, 180], [0.42, 36, 0, 360], [0.55, 36, 0, 360, -1, 1], [0.7, 16, -12, 180, -1, 1], [0.85, 0, 0, 0, -1, 1], [1]] }
    }
  },
  Gnome: {
    said: 'Watering the flowers…', icon: P.flower,
    arrives: { ms: 1900, even: true, frames: [[0, -96], [0.12, -84, -4, 6], [0.25, -72, 0, -6], [0.37, -60, -4, 6], [0.5, -48, 0, -6], [0.62, -36, -4, 6], [0.75, -24, 0, -6], [0.87, -12, -4, 6], [1]] },
    parts: [
      { name: 'flower', art: P.flower, x: 22, y: 4, about: FEET, move: { ms: 2600, frames: [[0, 0, 0, 0, 0.3, 0.2], [0.35, 0, 0, 0, 0.3, 0.2], [0.7, 0, 0, 5, 1.1, 1.2], [0.85, 0, 0, -5], [0.97, 0, 0, 0, 0.3, 0.2], [1, 0, 0, 0, 0.3, 0.2]] } },
      me(0, { ms: 2600, frames: [[0], [0.2, 1, 0, 8], [0.55, 1, 0, 8], [0.7, 0, -4], [0.8], [0.9, 0, -3], [1]] }),
      { name: 'can', art: P.can, x: 12, y: 3, about: '20% 60%', move: { ms: 2600, frames: [[0], [0.2, 1, -3, 32], [0.55, 1, -3, 32], [0.7], [1]] } },
      { name: 'drops', art: P.splash, x: 23, y: 3, move: { ms: 2600, frames: [[0, 0, 0, 0, 0.5, 0.5, 0], [0.2, 0, 0, 0, 0.5, 0.5, 0], [0.3, 0, 2, 0, 0.6, 0.6, 1], [0.5, 0, 6, 0, 0.6, 0.6, 1], [0.55, 0, 7, 0, 0.5, 0.5, 0], [1, 0, 0, 0, 0.5, 0.5, 0]] } }
    ],
    // That was a bit much
    trick: {
      ms: 1700,
      sound: [hiss(0.3, 0.3), beep(220, 0.75, 0.4, 0.3, 1320, 'triangle'), ...later(1.08, tune([1175, 1480, 1760, 2349], 0.08, 0.28, 'sine'))],
      burst: P.petal, moves: { can: [[0], [0.15, 2, -5, 60], [0.35, 2, -5, 60], [0.5], [1]], flower: [[0], [0.25], [0.6, 0, 0, -8, 3, 3.6], [0.75, 0, 0, 6, 2.8, 3.4], [0.85, 0, 0, 0, 2.9, 3.5], [1]], me: [[0], [0.3, 0, 0, 8], [0.55, -4, 0, -12], [0.7, -4, -8], [0.85, -2], [1]] }
    }
  },
  Pelican: {
    said: 'Waiting for lunch…', icon: P.fish,
    // Low, and then feet first
    arrives: { ms: 1800, frames: [[0, -92, -30, 10], [0.3, -60, -14, 4], [0.5, -40, -18, -4], [0.75, -12, -12, -16], [0.9, 2, 0, 6], [1]] },
    parts: [
      me(0, { ms: 2300, frames: [[0], [0.25, 0, 0, -8], [0.45, 3, -7, -18], [0.6, 2, 0, 0, 1.15, 0.88], [0.75, 0, 0, 0, 1.05, 1], [0.85, 0, 0, 6], [1]] }),
      { name: 'fish', art: P.fish, x: 21, y: 15, move: { ms: 2300, frames: [[0, 6, 0, 50, 1, 1, 0], [0.12, 5, 0, 50, 1, 1, 1], [0.3, 0, -20, 0, 1, 1, 1], [0.45, -6, -16, -50, 1, 1, 1], [0.52, -8, -11, -70, 0.4, 0.4, 0], [1, 6, 0, 50, 1, 1, 0]] } }
    ],
    // Three at once
    trick: {
      ms: 1600,
      sound: [0, 0.14, 0.28].map(at => beep(500 + at * 900, 0.13, 0.34, at, 1100 + at * 900, 'sine')).concat([0.66, 0.78, 0.9].map(at => beep(280, 0.07, 0.5, at, 160)), [beep(240, 0.22, 0.44, 1.18, 130)]),
      burst: P.fish, moves: { me: [[0], [0.15, 0, 0, 0, 1.2, 0.7], [0.4, 0, -18, -30], [0.6, 0, 0, 0, 1.3, 0.8], [0.75, 0, 0, 0, 1.3, 1], [0.88, 0, -2, 0, 1.05, 1.05], [1]] }
    }
  },
  Bear: {
    said: 'Borrowing some honey…', icon: P.honey,
    arrives: { ms: 2100, frames: [[0, -98, 0, -5], [0.2, -78, 0, 5], [0.4, -58, 0, -5], [0.6, -38, 0, 5], [0.8, -16, 0, -5], [1]] },
    parts: [
      me(0, { ms: 2100, frames: [[0], [0.25, 7, 3, 24], [0.5, 8, 4, 28, 1.04, 0.96], [0.75, 7, 3, 24], [1]] }),
      { name: 'honey', art: P.honey, x: 14, y: 5, move: { ms: 2100, frames: [[0], [0.3, 0, 0, -3], [0.5, 0, 0, 3], [0.7, 0, 0, -3], [1]] } },
      { name: 'bee', art: P.bee, x: 6, y: -7, move: { ms: 1500, even: true, frames: [[0, -10, 2], [0.15, -5, -3], [0.3, 1, 1], [0.5, 12, -2], [0.65, 14, 2], [0.8, 4, 4], [1, -10, 2]] } }
    ],
    // It is their honey
    trick: {
      ms: 1700,
      sound: [beep(233, 0.5, 0.34, 0, 311), beep(311, 0.5, 0.36, 0.45, 392), beep(147, 0.2, 0.55, 0.95, 420, 'triangle'), beep(349, 0.45, 0.26, 1.15, 220)],
      burst: P.bee, moves: { bee: [[0], [0.25, 4, 4, 30], [0.5, 4, 12, 60], [0.65, 14, -12, -30], [1]], me: [[0], [0.3, 7, 3, 24], [0.5, 7, 3, 24], [0.62, 0, -22, -20, 1.15, 1.15], [0.78, -6, 0, 0, 1.2, 0.75], [1]], honey: [[0], [0.5], [0.62, 2, -5, 24], [0.78, 0, 0, -8], [1]] }
    }
  },
  Seal: {
    said: 'Spinning a plate…', icon: P.plate,
    // On its belly
    arrives: { ms: 1600, frames: [[0, -98, 2, 14], [0.7, -4, 2, 8], [0.85, 4, 0, -6], [1]] },
    parts: [
      me(0, { ms: 1500, frames: [[0, -2, 0, -4], [0.5, 2, 0, 4], [1, -2, 0, -4]] }),
      { name: 'stick', art: P.stick, x: 8, y: -7, about: FEET, move: { ms: 1500, frames: [[0, -2, 0, 5], [0.5, 2, 0, -5], [1, -2, 0, 5]] } },
      { name: 'plate', art: P.plate, x: 1, y: -9, move: { ms: 750, frames: [[0, 0, 0, -7], [0.25, 1, 0, 0, 0.7, 1], [0.5, 0, 0, 7], [0.75, -1, 0, 0, 0.7, 1], [1, 0, 0, -7]] } }
    ],
    // Off it goes, and round again
    trick: {
      ms: 1700,
      sound: [beep(600, 0.45, 0.28, 0, 1700, 'sine'), beep(1700, 0.45, 0.28, 0.45, 600, 'sine'), beep(1900, 0.06, 0.4, 0.98, 1500, 'triangle'), ...[1.15, 1.27, 1.39].map(at => beep(340, 0.1, 0.44, at, 250))],
      burst: P.star, moves: { plate: [[0], [0.3, 8, -28, 400], [0.5, 0, -32, 720], [0.62, 0, 1, 1080], [0.75, 0, -2, 1080], [1, 0, 0, 1080]], me: [[0], [0.15, 0, 0, 0, 1.1, 0.85], [0.35, 0, -17, 180], [0.5, 0, 0, 360], [0.62, 0, 0, 360, 1.1, 0.85], [0.8, 0, -4, 360], [1, 0, 0, 360]], stick: [[0], [0.15, 0, 2], [0.35, 0, -2, 90, 1, 1, 0], [0.5, 0, 0, 0, 1, 1, 1], [1]] }
    }
  },
  Ninja: {
    said: 'You didn\'t see anything…', icon: P.blade,
    // Behind you
    arrives: { ms: 1300, frames: [[0, 40, -50, -30], [0.3, -46, -10, 200], [0.45, -46, 0, 360, 1.15, 0.75], [0.7, -46, 0, 360], [0.85, -4, 0, 360, 1.25, 0.85], [1, 0, 0, 360]] },
    parts: [
      { name: 'low', art: P.logLow, x: 21, y: 9 },
      { name: 'top', art: P.logTop, x: 21, y: 3, about: '100% 100%' },
      me(0, { ms: 2000, frames: [[0], [0.3, -2, 0, -6], [0.4, 2, 0, 10], [0.5, 1, 0, 4], [0.7], [0.85, 0, -1], [1]] }),
      { name: 'blade', art: P.blade, x: 11, y: 3, move: { ms: 2000, even: true, frames: [[0, 0, 0, 0, 0.4, 0.4, 0], [0.38, 0, 0, 0, 0.4, 0.4, 0], [0.4, 0, 0, 90, 1, 1, 1], [0.5, 8, 1, 540, 1, 1, 1], [0.9, 8, 1, 540, 1, 1, 1], [1, 8, 1, 540, 1, 1, 0]] } }
    ],
    // Past it. Wait for it
    trick: {
      ms: 1800,
      sound: [beep(1900, 0.5, 0.14, 0, 2600, 'sine'), hiss(0.07, 0.8, 0.5), beep(2600, 0.3, 0.26, 0.52, 1700, 'sine'), beep(180, 0.16, 0.7, 1.28, 70, 'triangle'), hiss(0.08, 0.5, 1.28)],
      burst: P.blade, moves: { me: [[0], [0.25, -6, 0, -12, 1.1, 0.85], [0.32, 38, 0, 12, 1.5, 0.8], [0.45, 38], [0.8, 38, 0, 0], [0.88, 0, -12, 0], [1]], top: [[0], [0.5], [0.66, 3, 0, 24], [0.74, 6, 6, 95], [0.9, 6, 6, 95], [1]] }
    }
  }
};
