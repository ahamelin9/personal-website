// Mini Golf's worlds: seven, of nine holes each, and what every hole is made of.
// The first is grass and has a bit of everything plain; each of the others
// brings something of its own, plainly at first. The ninth is bigger than the
// window and asks for everything its world has taught, like the last fight in a
// game (Alex, 2026-12-30). golf.ts has the rules and draws them. Pure.
import type { Ink } from './pen';

/** What shows of a hole at once, in dots: all of it, but for a ninth, whose view goes with the ball */
export const GREEN = { w: 240, h: 164 }, BIG = { w: 400, h: 280 };

export type Spot = [x: number, y: number];
export type Box = [x: number, y: number, w: number, h: number];
/** Something that goes to and fro: from there, that far, in so many seconds */
export interface Slider { box: Box; x: number; y: number; every: number }
export interface Hole {
  name: string;
  par: number;
  /** If not GREEN's */
  size?: { w: number; h: number };
  tee: Spot;
  cup: Spot;
  /** The ground, its corners in order. The ball stays inside */
  edge: readonly Spot[];
  /** Blocks standing on it, by their corners */
  blocks?: readonly (readonly Spot[])[];
  water?: readonly Box[];
  /** Water that comes in and goes out again. It carries off a ball lying in its way, too */
  tides?: readonly Slider[];
  sand?: readonly Box[];
  /** Hardly slows it at all */
  ice?: readonly Box[];
  /** Ground that slopes, and which way it rolls the ball, in dots a second a second */
  slopes?: readonly { box: Box; x: number; y: number }[];
  /** Shoots the ball off that way, whichever way it came */
  boosts?: readonly { box: Box; x: -1 | 0 | 1; y: -1 | 0 | 1 }[];
  /** A block that slides to and fro. It always leaves room for the ball at either end, or it would squeeze it into the wall */
  gates?: readonly Slider[];
  /** A button that knocks the ball away */
  bumpers?: readonly { x: number; y: number; r: number }[];
  /** Two sails that go round, each so long; the other way if `every` is less than nothing */
  mills?: readonly { x: number; y: number; long: number; every: number }[];
  /** In at either end, out at the other, as fast as it went in */
  portals?: readonly (readonly [Spot, Spot])[];
  /** Draws the ball to it: `pull` is how hard thirty dots away, in dots a second a second, and more the nearer it is. A `hole` swallows it, as water does */
  planets?: readonly { x: number; y: number; r: number; pull: number; hole?: boolean }[];
  /** Where the ghosts of its world live. One comes for a ball that lies still too long, and throws it */
  ghosts?: readonly Spot[];
}
export type Grabber = 'ghost' | 'crab' | 'robot' | 'alien';
export interface World {
  name: string;
  holes: readonly Hole[];
  /** Its ground and the flecks in it, what is all round, the rim between them, and its blocks */
  ground: Ink;
  fleck: Ink;
  outside: Ink;
  rim: Ink;
  block: Ink;
  /** Water, or what it has instead, and what is said when a ball goes in */
  wet: readonly [Ink, Ink];
  lost: string;
  /** The dots that show the way of a gentle shot, to be seen on that ground */
  aim: Ink;
  ball: Ink;
  /** Its sand, and its slopes and the arrows on them */
  sand: readonly [Ink, Ink];
  slope: readonly [Ink, Ink];
  /** What moves to and fro */
  gate: Ink;
  /** What its ghosts are, if it has any, and what they say as they throw */
  ghost?: Grabber;
  caught?: string;
  /** What is new there, in a few words */
  about: string;
  /** How much its ground slows a ball, against grass */
  slows: number;
}

const box = (x: number, y: number, w: number, h: number): Spot[] => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
/** Round enough: eight corners */
const round = (x: number, y: number, r: number): Spot[] => {
  const c = Math.round(r * 0.42);
  return [[x - c, y - r], [x + c, y - r], [x + r, y - c], [x + r, y + c], [x + c, y + r], [x - c, y + r], [x - r, y + c], [x - r, y - c]];
};

const PARK: readonly Hole[] = [
  { name: 'A gentle start', par: 2, tee: [40, 82], cup: [200, 82], edge: box(20, 52, 200, 60), blocks: [box(112, 52, 10, 22)] },
  { name: 'Round the corner', par: 2, tee: [42, 134], cup: [198, 40], edge: [[22, 14], [220, 14], [220, 66], [84, 66], [84, 152], [22, 152]], blocks: [[[22, 14], [54, 14], [22, 46]]] },
  { name: 'Over the bridge', par: 3, tee: [34, 82], cup: [208, 82], edge: box(14, 22, 212, 120), water: [[100, 22, 34, 48], [100, 94, 34, 48]], blocks: [box(164, 62, 8, 40)] },
  { name: 'Sand trap', par: 3, tee: [38, 30], cup: [200, 132], edge: box(16, 12, 208, 140), sand: [[92, 12, 34, 86], [142, 74, 30, 78]], blocks: [box(60, 62, 8, 90)] },
  { name: 'The hill', par: 2, tee: [120, 144], cup: [120, 30], edge: box(52, 12, 136, 144), slopes: [{ box: [52, 58, 136, 44], x: 0, y: 130 }], blocks: [box(104, 46, 32, 6)] },
  { name: 'The gate', par: 3, tee: [32, 82], cup: [210, 82], edge: box(14, 40, 214, 84), blocks: [box(112, 40, 10, 20), box(112, 104, 10, 20)], gates: [{ box: [113, 68, 8, 16], x: 0, y: 12, every: 2.4 }] },
  { name: 'Zigzag', par: 4, tee: [32, 138], cup: [208, 138], edge: box(14, 14, 212, 138), blocks: [box(62, 48, 9, 104), box(112, 14, 9, 104), box(162, 48, 9, 104)] },
  { name: 'The island', par: 2, tee: [32, 82], cup: [172, 82], edge: box(14, 14, 212, 136), water: [[116, 14, 110, 36], [116, 114, 110, 36], [204, 50, 22, 64], [116, 50, 18, 20], [116, 94, 18, 20]] },
  { name: 'Everything', par: 7, tee: [40, 40], cup: [346, 44], size: BIG, edge: box(14, 14, 372, 252),
    blocks: [box(90, 14, 8, 170), box(180, 90, 8, 176), box(280, 14, 8, 180), box(222, 132, 24, 24)], sand: [[98, 214, 82, 52]], water: [[188, 14, 92, 54]],
    slopes: [{ box: [288, 116, 98, 50], x: 0, y: 110 }], gates: [{ box: [22, 110, 20, 8], x: 40, y: 0, every: 2.8 }] }
];

/** The tide */
const BEACH: readonly Hole[] = [
  { name: 'Low tide', par: 2, tee: [36, 82], cup: [204, 82], edge: box(16, 40, 208, 84), tides: [{ box: [100, -44, 38, 88], x: 0, y: 54, every: 4.4 }] },
  { name: 'The sandcastle', par: 3, tee: [36, 82], cup: [206, 82], edge: box(16, 24, 208, 116), sand: [[92, 44, 58, 76]], blocks: [box(108, 60, 26, 44)] },
  { name: 'Rock pools', par: 4, tee: [32, 82], cup: [208, 82], edge: box(14, 14, 212, 138), water: [[64, 30, 24, 34], [64, 104, 24, 30], [116, 66, 26, 32], [170, 30, 24, 30], [170, 108, 24, 28]] },
  { name: 'The pier', par: 4, tee: [34, 32], cup: [206, 134], edge: box(14, 14, 212, 138), water: [[60, 14, 120, 52], [60, 98, 120, 54]], blocks: [box(116, 66, 6, 11)] },
  { name: 'Crab crossing', par: 3, tee: [32, 82], cup: [210, 82], edge: box(14, 44, 212, 76), gates: [{ box: [84, 52, 14, 9], x: 0, y: 51, every: 3.4 }, { box: [146, 52, 14, 9], x: 0, y: 51, every: 2.6 }] },
  { name: 'The dunes', par: 3, tee: [32, 82], cup: [210, 82], edge: box(14, 20, 212, 124), slopes: [{ box: [66, 20, 36, 124], x: 0, y: 90 }, { box: [124, 20, 36, 124], x: 0, y: -90 }], sand: [[178, 20, 14, 46], [178, 98, 14, 46]] },
  { name: 'The shipwreck', par: 3, tee: [32, 134], cup: [206, 34], edge: box(14, 14, 212, 138), blocks: [[[70, 60], [150, 40], [170, 56], [152, 78], [84, 92]]], water: [[96, 112, 60, 40], [40, 14, 40, 26]], ghosts: [[196, 104]] },
  { name: 'Spring tide', par: 4, tee: [44, 34], cup: [194, 132], edge: box(14, 14, 212, 138), blocks: [box(78, 14, 8, 88), box(154, 64, 8, 88)], tides: [{ box: [86, -76, 68, 84], x: 0, y: 58, every: 5 }, { box: [162, 60, 64, 26], x: 64, y: 0, every: 4 }] },
  { name: 'High water', par: 6, tee: [44, 236], cup: [354, 40], size: BIG, edge: box(14, 14, 372, 252),
    blocks: [box(108, 14, 8, 110), box(108, 186, 8, 80), box(208, 90, 8, 176), box(312, 66, 8, 120)], water: [[216, 14, 34, 40]], sand: [[320, 100, 66, 34]],
    tides: [{ box: [116, 268, 92, 140], x: 0, y: -108, every: 5 }, { box: [250, -140, 62, 150], x: 0, y: 116, every: 5.6 }], gates: [{ box: [223, 176, 14, 9], x: 66, y: 0, every: 3.4 }], ghosts: [[262, 240]] }
];

/** Ice */
const SNOW: readonly Hole[] = [
  { name: 'First frost', par: 2, tee: [36, 82], cup: [204, 82], edge: box(16, 50, 208, 64), ice: [[70, 50, 90, 64]] },
  { name: 'The frozen pond', par: 3, tee: [34, 82], cup: [206, 82], edge: box(16, 16, 208, 132), ice: [[74, 36, 92, 92]], water: [[108, 68, 24, 28]] },
  { name: 'Between the trees', par: 3, tee: [30, 114], cup: [210, 50], edge: box(14, 30, 212, 104), blocks: [round(70, 64, 9), round(112, 106, 9), round(150, 62, 9), round(184, 100, 9)], ice: [[88, 30, 44, 104]] },
  { name: 'The ski jump', par: 2, tee: [120, 24], cup: [120, 138], edge: box(70, 10, 100, 146), slopes: [{ box: [70, 44, 100, 50], x: 0, y: 120 }], blocks: [box(102, 112, 36, 7)] },
  { name: 'Round the lake', par: 3, tee: [46, 134], cup: [194, 134], edge: [[14, 14], [226, 14], [226, 152], [160, 152], [160, 70], [80, 70], [80, 152], [14, 152]], ice: [[80, 14, 80, 56]], blocks: [[[14, 14], [42, 14], [14, 42]], [[198, 14], [226, 14], [226, 42]]] },
  { name: 'Snowballs', par: 3, tee: [32, 82], cup: [210, 82], edge: box(14, 40, 212, 84), ice: [[60, 40, 120, 84]], gates: [{ box: [90, 48, 12, 12], x: 0, y: 56, every: 3.2 }, { box: [146, 48, 12, 12], x: 0, y: 56, every: 4.2 }] },
  { name: 'The cabin', par: 4, tee: [34, 132], cup: [120, 32], edge: box(14, 14, 212, 138), blocks: [box(90, 56, 60, 56), box(90, 14, 8, 42)], ice: [[14, 14, 76, 60]] },
  { name: 'Black ice', par: 3, tee: [42, 34], cup: [198, 132], edge: box(14, 14, 212, 138), blocks: [box(76, 14, 8, 82), box(152, 70, 8, 82)], ice: [[14, 14, 212, 138]] },
  { name: 'The summit', par: 6, tee: [40, 226], cup: [350, 50], size: BIG, edge: box(14, 14, 372, 252),
    blocks: [box(14, 176, 280, 8), box(106, 90, 280, 8), round(200, 137, 10), round(250, 42, 9)], ice: [[110, 184, 150, 82], [120, 98, 60, 78]], water: [[180, 14, 24, 36]],
    slopes: [{ box: [294, 150, 92, 34], x: 0, y: 90 }, { box: [14, 72, 92, 30], x: 0, y: 80 }], gates: [{ box: [250, 106, 12, 12], x: 0, y: 48, every: 3 }] }
];

/** Lava, and what shoots the ball off */
const VOLCANO: readonly Hole[] = [
  { name: 'Warming up', par: 2, tee: [34, 82], cup: [206, 82], edge: box(14, 52, 212, 60), boosts: [{ box: [80, 68, 20, 28], x: 1, y: 0 }], water: [[146, 52, 24, 16], [146, 96, 24, 16]] },
  { name: 'The lava river', par: 3, tee: [32, 122], cup: [208, 42], edge: box(14, 20, 212, 124), water: [[106, 20, 28, 48], [106, 96, 28, 48]], boosts: [{ box: [54, 100, 24, 20], x: 0, y: -1 }] },
  { name: 'Turbo', par: 2, tee: [34, 126], cup: [202, 34], edge: [[14, 100], [176, 100], [176, 14], [226, 14], [226, 152], [14, 152]], boosts: [{ box: [184, 106, 34, 24], x: 0, y: -1 }], water: [[84, 138, 44, 14]] },
  { name: 'The narrow way', par: 5, tee: [34, 34], cup: [208, 34], edge: box(14, 14, 212, 138), water: [[62, 14, 20, 78], [110, 72, 20, 80], [160, 14, 20, 78]] },
  { name: 'Against the flow', par: 3, tee: [32, 82], cup: [208, 82], edge: box(14, 40, 212, 84), boosts: [{ box: [84, 40, 20, 46], x: -1, y: 0 }, { box: [138, 78, 20, 46], x: -1, y: 0 }] },
  { name: 'The crater', par: 3, tee: [32, 82], cup: [122, 82], edge: box(14, 14, 212, 138), water: [[84, 46, 74, 14], [84, 104, 74, 14], [84, 60, 14, 44]], boosts: [{ box: [40, 14, 30, 22], x: 1, y: 0 }] },
  { name: 'Eruption', par: 4, tee: [44, 134], cup: [196, 32], edge: box(14, 14, 212, 138), blocks: [box(74, 60, 8, 92), box(158, 14, 8, 92)], water: [[82, 14, 76, 18]], gates: [{ box: [92, 78, 10, 10], x: 46, y: 0, every: 2.4 }] },
  { name: 'The slingshot', par: 3, tee: [34, 112], cup: [206, 112], edge: box(14, 14, 212, 138), blocks: [box(58, 56, 124, 54)], boosts: [{ box: [22, 60, 24, 20], x: 0, y: -1 }, { box: [62, 24, 20, 22], x: 1, y: 0 }], water: [[96, 110, 48, 42]] },
  { name: 'The magma chamber', par: 6, tee: [40, 226], cup: [214, 146], size: BIG, edge: box(14, 14, 372, 252),
    blocks: [box(84, 90, 8, 176)], water: [[134, 86, 20, 120], [154, 186, 120, 20], [274, 86, 20, 120], [154, 86, 34, 20], [240, 86, 34, 20], [320, 14, 66, 40]],
    boosts: [{ box: [28, 120, 40, 26], x: 0, y: -1 }, { box: [98, 30, 34, 30], x: 1, y: 0 }, { box: [316, 110, 40, 60], x: 0, y: 1 }, { box: [170, 226, 60, 26], x: -1, y: 0 }],
    gates: [{ box: [170, 62, 14, 9], x: 76, y: 0, every: 3 }] }
];

/** Ghosts, who throw a ball that lies about too long, and a swamp */
const HAUNTED: readonly Hole[] = [
  { name: 'Who is there?', par: 2, tee: [36, 82], cup: [204, 82], edge: box(16, 40, 208, 84), blocks: [box(116, 70, 9, 24)], ghosts: [[120, 52]] },
  { name: 'The graveyard', par: 3, tee: [32, 82], cup: [208, 82], edge: box(14, 20, 212, 124), blocks: [box(68, 40, 10, 16), box(68, 108, 10, 16), box(108, 74, 10, 16), box(148, 40, 10, 16), box(148, 108, 10, 16)], ghosts: [[113, 36]] },
  { name: 'Pumpkin patch', par: 3, tee: [32, 82], cup: [208, 82], edge: box(14, 30, 212, 104), gates: [{ box: [82, 38, 12, 12], x: 0, y: 76, every: 3.4 }, { box: [146, 38, 12, 12], x: 0, y: 76, every: 2.8 }], ghosts: [[120, 118]] },
  { name: 'The swamp', par: 4, tee: [36, 36], cup: [204, 128], edge: box(14, 14, 212, 138), water: [[68, 14, 22, 84], [130, 64, 22, 88]], ghosts: [[190, 40]] },
  { name: 'The haunted house', par: 4, tee: [34, 82], cup: [112, 82], edge: box(14, 14, 212, 138), blocks: [box(80, 42, 6, 80), box(86, 42, 70, 6), box(86, 116, 70, 6), box(150, 48, 6, 18), box(150, 98, 6, 18)], ghosts: [[204, 34]] },
  { name: 'Full moon', par: 3, tee: [36, 44], cup: [190, 134], edge: [[14, 14], [226, 14], [226, 152], [154, 152], [154, 76], [14, 76]], slopes: [{ box: [154, 80, 72, 30], x: 0, y: -80 }], ghosts: [[208, 30]] },
  { name: 'Two by two', par: 3, tee: [32, 82], cup: [208, 82], edge: box(14, 24, 212, 116), water: [[104, 58, 32, 48]], ghosts: [[76, 38], [164, 126]] },
  { name: 'The crypt', par: 4, tee: [44, 36], cup: [196, 130], edge: box(14, 14, 212, 138), blocks: [box(74, 14, 8, 88), box(150, 64, 8, 88)], gates: [{ box: [90, 30, 12, 10], x: 40, y: 0, every: 2.8 }], ghosts: [[116, 132], [192, 34]] },
  { name: 'The witching hour', par: 6, tee: [44, 44], cup: [350, 236], size: BIG, edge: box(14, 14, 372, 252),
    blocks: [box(100, 14, 8, 150), box(200, 100, 8, 166), box(298, 14, 8, 156), box(146, 120, 10, 18), box(244, 78, 10, 18), box(128, 200, 10, 18)], water: [[108, 14, 92, 40], [208, 214, 80, 52]],
    gates: [{ box: [314, 184, 12, 12], x: 46, y: 0, every: 2.6 }], ghosts: [[154, 176], [250, 140], [344, 50]] }
];

/** Buttons that knock it away, and windmills */
const TOYS: readonly Hole[] = [
  { name: 'Boing', par: 2, tee: [36, 82], cup: [204, 82], edge: box(16, 34, 208, 96), bumpers: [{ x: 120, y: 82, r: 10 }] },
  { name: 'Three buttons', par: 3, tee: [34, 82], cup: [206, 82], edge: box(16, 24, 208, 116), bumpers: [{ x: 90, y: 58, r: 9 }, { x: 122, y: 100, r: 9 }, { x: 154, y: 62, r: 9 }] },
  { name: 'The windmill', par: 3, tee: [32, 82], cup: [208, 82], edge: box(14, 30, 212, 104), blocks: [box(116, 30, 8, 24), box(116, 110, 8, 24)], mills: [{ x: 120, y: 82, long: 18, every: 3.4 }] },
  { name: 'Pinball', par: 3, tee: [164, 142], cup: [120, 26], edge: box(60, 10, 120, 146), bumpers: [{ x: 90, y: 56, r: 9 }, { x: 150, y: 56, r: 9 }, { x: 120, y: 92, r: 9 }], slopes: [{ box: [60, 36, 120, 80], x: 0, y: 50 }] },
  { name: 'Building blocks', par: 3, tee: [30, 82], cup: [210, 82], edge: box(14, 14, 212, 138), blocks: [box(58, 30, 22, 22), box(58, 112, 22, 22), box(98, 62, 24, 40), box(150, 24, 22, 32), box(150, 106, 22, 32)], bumpers: [{ x: 178, y: 82, r: 7 }] },
  { name: 'Two windmills', par: 3, tee: [32, 82], cup: [210, 82], edge: box(14, 36, 212, 92), mills: [{ x: 88, y: 82, long: 22, every: 3.2 }, { x: 154, y: 82, long: 22, every: -4 }] },
  { name: 'The marble run', par: 4, tee: [32, 34], cup: [208, 134], edge: box(14, 14, 212, 138), blocks: [box(14, 56, 164, 8), box(62, 106, 164, 8)], bumpers: [{ x: 120, y: 85, r: 6 }, { x: 212, y: 28, r: 6 }] },
  { name: 'Jack in the box', par: 3, tee: [32, 82], cup: [208, 82], edge: box(14, 20, 212, 124), gates: [{ box: [74, 29, 10, 22], x: 0, y: 84, every: 3 }], bumpers: [{ x: 124, y: 48, r: 9 }, { x: 124, y: 116, r: 9 }], blocks: [box(168, 58, 7, 48)], ghosts: [[206, 34]] },
  { name: 'Bedtime', par: 6, tee: [44, 44], cup: [352, 238], size: BIG, edge: box(14, 14, 372, 252),
    blocks: [box(110, 14, 8, 160), box(250, 100, 8, 166), box(286, 170, 60, 8)], mills: [{ x: 184, y: 90, long: 32, every: 3.4 }, { x: 330, y: 116, long: 28, every: -3.6 }],
    bumpers: [{ x: 62, y: 200, r: 10 }, { x: 152, y: 226, r: 9 }, { x: 214, y: 186, r: 9 }, { x: 290, y: 56, r: 9 }, { x: 352, y: 56, r: 9 }], slopes: [{ box: [258, 186, 60, 80], x: 90, y: 0 }], ghosts: [[184, 160], [352, 160]] }
];

/** Planets that draw it in, and wormholes */
const SPACE: readonly Hole[] = [
  { name: 'Lift off', par: 2, tee: [32, 104], cup: [208, 104], edge: box(14, 24, 212, 116), planets: [{ x: 120, y: 56, r: 11, pull: 115 }] },
  { name: 'The wormhole', par: 2, tee: [34, 110], cup: [206, 54], edge: box(14, 30, 212, 104), blocks: [box(112, 30, 16, 104)], portals: [[[90, 54], [150, 110]]] },
  { name: 'Twin planets', par: 3, tee: [30, 114], cup: [210, 50], edge: box(14, 24, 212, 116), planets: [{ x: 88, y: 58, r: 10, pull: 93 }, { x: 152, y: 106, r: 10, pull: 93 }] },
  { name: 'Asteroid belt', par: 3, tee: [30, 82], cup: [210, 82], edge: box(14, 14, 212, 138), blocks: [round(76, 50, 10), round(92, 112, 12), round(120, 76, 8), round(156, 40, 11), round(164, 116, 10)], gates: [{ box: [134, 24, 9, 9], x: 0, y: 110, every: 5 }], ghosts: [[196, 34]] },
  { name: 'The black hole', par: 3, tee: [30, 82], cup: [210, 82], edge: box(14, 14, 212, 138), planets: [{ x: 120, y: 82, r: 8, pull: 155, hole: true }] },
  { name: 'Two doors', par: 3, tee: [38, 82], cup: [202, 82], edge: box(14, 14, 212, 138), blocks: [box(82, 14, 8, 138), box(150, 14, 8, 138)], portals: [[[62, 34], [106, 130]], [[134, 34], [178, 130]]] },
  { name: 'In orbit', par: 3, tee: [120, 140], cup: [120, 28], edge: box(30, 12, 180, 142), planets: [{ x: 120, y: 84, r: 20, pull: 144 }] },
  { name: 'The space station', par: 5, tee: [36, 130], cup: [204, 34], edge: box(14, 14, 212, 138), blocks: [box(72, 14, 8, 138), box(80, 78, 76, 8), box(156, 14, 8, 92)], portals: [[[42, 34], [96, 34]], [[140, 62], [96, 130]]], mills: [{ x: 194, y: 84, long: 18, every: 3.2 }] },
  { name: 'The edge of space', par: 5, tee: [44, 44], cup: [350, 238], size: BIG, edge: box(14, 14, 372, 252),
    blocks: [box(110, 14, 8, 252), box(262, 84, 8, 182), round(196, 226, 10)], planets: [{ x: 190, y: 140, r: 15, pull: 105 }, { x: 330, y: 140, r: 9, pull: 95, hole: true }],
    portals: [[[62, 232], [150, 44]], [[236, 238], [362, 44]]], gates: [{ box: [284, 196, 10, 10], x: 80, y: 0, every: 3.2 }], ghosts: [[230, 60]] }
];

export const WORLDS: readonly World[] = [
  { name: 'The Park', holes: PARK, ground: 'green', fleck: 'lime', outside: 'brown', rim: 'orange', block: 'brown', wet: ['sky', 'white'], lost: 'Splash!', aim: 'white', ball: 'white', sand: ['yellow', 'orange'], slope: ['teal', 'white'], gate: 'red', about: 'Nine to learn it on', slows: 1 },
  { name: 'Treasure Beach', holes: BEACH, ground: 'yellow', fleck: 'orange', outside: 'blue', rim: 'white', block: 'brown', wet: ['sky', 'white'], lost: 'Splash!', aim: 'blue', ball: 'white', sand: ['orange', 'brown'], slope: ['orange', 'white'], gate: 'red', ghost: 'crab', caught: 'Snip!', about: 'Mind the tide', slows: 1.1 },
  { name: 'Snowy Peaks', holes: SNOW, ground: 'white', fleck: 'mist', outside: 'slate', rim: 'silver', block: 'green', wet: ['blue', 'sky'], lost: 'Brrr!', aim: 'blue', ball: 'red', sand: ['yellow', 'orange'], slope: ['silver', 'blue'], gate: 'white', about: 'Ice, and it is slippery', slows: 0.95 },
  { name: 'Volcano Island', holes: VOLCANO, ground: 'slate', fleck: 'black', outside: 'black', rim: 'red', block: 'brown', wet: ['red', 'yellow'], lost: 'Sizzle!', aim: 'white', ball: 'white', sand: ['yellow', 'orange'], slope: ['brown', 'yellow'], gate: 'sky', about: 'Lava and launch pads', slows: 1 },
  { name: 'Haunted Hollow', holes: HAUNTED, ground: 'purple', fleck: 'slate', outside: 'black', rim: 'orange', block: 'silver', wet: ['lime', 'green'], lost: 'Glug!', aim: 'white', ball: 'white', sand: ['yellow', 'orange'], slope: ['slate', 'white'], gate: 'orange', ghost: 'ghost', caught: 'Boo!', about: 'Ghosts grab a slow ball', slows: 1 },
  { name: 'The Toy Box', holes: TOYS, ground: 'pink', fleck: 'white', outside: 'purple', rim: 'yellow', block: 'blue', wet: ['sky', 'white'], lost: 'Splash!', aim: 'white', ball: 'white', sand: ['yellow', 'orange'], slope: ['purple', 'white'], gate: 'lime', ghost: 'robot', caught: 'Bzzt!', about: 'Bouncy, with windmills', slows: 0.95 },
  { name: 'Outer Space', holes: SPACE, ground: 'blue', fleck: 'white', outside: 'black', rim: 'purple', block: 'silver', wet: ['sky', 'white'], lost: 'Gone!', aim: 'white', ball: 'white', sand: ['yellow', 'orange'], slope: ['purple', 'white'], gate: 'red', ghost: 'alien', caught: 'Zap!', about: 'Planets and wormholes', slows: 0.8 }
];
/** Holes in a world, and in all of them. A level is a hole, counted through every world */
export const NINE = 9;
export const HOLES: readonly Hole[] = WORLDS.flatMap(world => world.holes);
export const worldAt = (level: number) => Math.min(WORLDS.length - 1, Math.floor((level - 1) / NINE));
export const sizeOf = (hole: Hole) => hole.size ?? GREEN;
export const holeOf = (level: number) => HOLES[Math.min(HOLES.length, level) - 1];
/** Its number in its own world */
export const numberOf = (level: number) => ((level - 1) % NINE) + 1;
