// Who hops through Tunnel Hopper's tunnels, and what they wear (Alex,
// 2026-12-31). Each hops a little differently; an outfit is only for looks, and
// is drawn apart from who wears it, so that any of them fits anyone. All seen
// from behind. Prices never go up and an `id` never changes: the disk keeps
// what was bought by it. Pure but for the pen.
import type { Ink, Pen } from '../pen';
import { INKS } from '../pen';
import type { Disk } from '../program';
import { artOf, CLEAR, type Art } from './art';

/** What hops differently, each 1 or nothing unless it says so */
export interface Gift {
  high?: number;
  long?: number;
  /** Tiles past an edge that still hold, and how far off a coin comes along */
  holds?: number;
  reach?: number;
  /** Seconds dazed after a hit, in place of the usual */
  dazed?: number;
  pace?: number;
  /** Never slides; a cracked tile is like any other; back up from one fall */
  grips?: true;
  light?: true;
  again?: true;
}
type Key = Record<string, Ink>;
interface Person { id: string; name: string; says: string; price: number; gift: Gift; /** The colours of the body all of them share: o limbs, b body, y the patch on its back, r feet */ body: Key; head: readonly string[]; /** Rows of the head under a hat's brim */ brow: number; key: Key; back?: readonly string[] }
interface Outfit { id: string; name: string; says: string; price: number; key: Key; hat?: readonly string[]; /** How many rows further down than the top of the head */ low?: number; back?: readonly string[]; /** Rows its back begins over the shoulders */ over?: number }

export const PEOPLE: readonly Person[] = [
  {
    id: 'astronaut', name: 'Astronaut', says: 'Good at everything', price: 0, gift: {}, brow: 5, body: { o: 'orange', b: 'blue', y: 'yellow', r: 'red' }, key: { w: 'white', s: 'silver' },
    head: ['.....kkkkk.....', '....kwwwwwk....', '...kwwwwwwsk...', '...kwwwwwwsk...', '...kwwwwwwsk...', '....kwwwwsk....']
  },
  {
    id: 'penguin', name: 'Penguin', says: 'Never slips, and waddles a bit slower', price: 30, gift: { grips: true, pace: 0.92 }, brow: 5, body: { o: 'blue', b: 'blue', y: 'blue', r: 'orange' }, key: { s: 'blue', w: 'sky' },
    head: ['.....kkkkk.....', '....kssssssk...', '...kswsssssk...', '...kswsssssk...', '...ksssssssk...', '....kssssssk...']
  },
  {
    id: 'frog', name: 'Frog', says: 'So light that cracked tiles hold', price: 45, gift: { light: true }, brow: 4, body: { o: 'green', b: 'green', y: 'lime', r: 'yellow' }, key: { g: 'green', l: 'lime' },
    head: ['..kkkk...kkkk..', '..kglk...kglk..', '..kgggkkkgggk..', '..kgggggggggk..', '..kglgggggggk..', '..kgggggggggk..', '...kgggggggk...']
  },
  {
    id: 'turtle', name: 'Turtle', says: 'Its shell: a hit dazes for half as long', price: 60, gift: { dazed: 2 }, brow: 5, body: { o: 'lime', b: 'brown', y: 'brown', r: 'lime' }, key: { l: 'lime', y: 'yellow', b: 'brown', o: 'orange' },
    head: ['......kkk......', '.....klllk.....', '....klllllk....', '....klylllk....', '....klllllk....', '.....klllk.....'],
    back: ['....kkkkkkk....', '...kbobbbobk...', '..kbbobbbobbk..', '..koobooobook..', '..kbbobbbobbk..', '..koobooobook..', '...kbobbbobk...', '....kkkkkkk....']
  },
  {
    id: 'robot', name: 'Robot', says: 'A magnet: coins come from two tiles away', price: 80, gift: { reach: 2.3 }, brow: 6, body: { o: 'silver', b: 'slate', y: 'lime', r: 'slate' }, key: { r: 'red', m: 'mist', s: 'silver', d: 'slate' },
    head: ['......krk......', '.......k.......', '...kkkkkkkkk...', '...kmmmmmmsk...', '.kkkmdmdmdskkk.', '.krkmmmmmmskrk.', '.kkkmmmmmsskkk.', '...kkkkkkkkk...']
  },
  {
    id: 'bunny', name: 'Bunny', says: 'Hops higher and further', price: 100, gift: { high: 1.22, long: 1.16 }, brow: 4, body: { o: 'white', b: 'mist', y: 'white', r: 'pink' }, key: { w: 'white', m: 'mist' },
    head: ['..kk.......kk..', '.kwwk.....kwwk.', '.kwwk.....kwwk.', '.kwwmk...kmwwk.', '..kwwk...kwwk..', '...kwkkkkkwk...', '...kwwwwwwmk...', '..kwwwwwwwwmk..', '..kwwwwwwwmmk..', '...kwwwwwmmk...']
  },
  {
    id: 'cat', name: 'Cat', says: 'Holds on at the very edge of a tile', price: 140, gift: { holds: 0.46 }, brow: 5, body: { o: 'orange', b: 'orange', y: 'brown', r: 'white' }, key: { o: 'orange', b: 'brown', p: 'pink' },
    head: ['..k.........k..', '..kk.......kk..', '..kokkkkkkkok..', '..kobobobobok..', '..koobobobook..', '..koooooooook..', '...koooooook...']
  },
  {
    id: 'phoenix', name: 'Phoenix', says: 'Once a run, it flies back up from a fall', price: 180, gift: { again: true }, brow: 5, body: { o: 'orange', b: 'red', y: 'yellow', r: 'yellow' }, key: { r: 'red', o: 'orange', y: 'yellow' },
    head: ['.......ky......', '....yk.kyk.....', '....kyokok.....', '.....kooork....', '....krrrrrk....', '...krrrrrrok...', '...krrrrrrok...', '....krrrrok....'],
    back: ['kk.................kk', 'kyk...............kyk', 'kyokk...........kkoyk', '.kyoork.......kroyyk.', '.kyorrrkkkkkkkrrroyk.', '..kyorrrrrrrrrrroyk..', '...kkoorrrrrrrookk...', '.....kkorrrrrokk.....', '.......kyoooyk.......', '........kyoyk........', '.........kyk.........', '..........k..........']
  }
];

export const OUTFITS: readonly Outfit[] = [
  { id: 'party', name: 'Party Hat', says: 'Any day can be a birthday', price: 15, key: { p: 'pink', y: 'yellow', b: 'blue' }, hat: ['......yyy......', '......yyy......', '......kpk......', '.....kbppk.....', '.....kppbk.....', '....kpbpppk....', '....kpppbpk....', '...kkkkkkkkk...'] },
  { id: 'phones', name: 'Headphones', says: 'Lost in the music', price: 20, key: { r: 'red', p: 'pink', s: 'slate' }, low: 3, hat: ['....kkkkkkk....', '..kkssssssskk..', '..ksk.....ksk..', '.krrk.....krrk.', '.kprk.....krpk.', '.krrk.....krrk.', '..kk.......kk..'] },
  { id: 'cowboy', name: 'Cowboy Hat', says: 'This tunnel ain\'t big enough', price: 25, key: { b: 'brown', o: 'orange', y: 'yellow' }, hat: ['.....kk.kk.....', '....kbbkbbk....', '....kbbbbbk....', '....kbbbbbk....', 'kk..kyyyyyk..kk', 'kbkkbbbbbbbkkbk', '.kbbbbbbbbbbbk.', '..kkkkkkkkkkk..'] },
  { id: 'chef', name: 'Chef\'s Hat', says: 'Borrowed from Cooking Alex', price: 30, key: { w: 'white', m: 'mist' }, hat: ['....kkkkkkk....', '..kkwwkwwkwkk..', '.kwwwwwwwwwwwk.', '.kwwwwwwwwwwmk.', '..kwwwwwwwwmk..', '...kwmwwmwmk...', '...kwmwwmwmk...', '...kwwwwwwmk...', '...kkkkkkkkk...'] },
  { id: 'cape', name: 'Hero\'s Cape', says: 'It flaps by itself', price: 40, key: { r: 'red', p: 'pink', y: 'yellow' }, over: 0, back: ['....kyyyyyk....', '...krrrrrrrk...', '..krrrrrrrrrk..', '..krrprrrrrrk..', '..krrprrrprrk..', '.krrrprrrprrrk.', '.krrprrrrprrrk.', '.krrprrrrrprrk.', 'krrrkrrrkrrrrrk', 'kkkk.kkk.kkkkk.'] },
  { id: 'top', name: 'Top Hat', says: 'For smart occasions', price: 45, key: { s: 'slate', r: 'red' }, hat: ['...kkkkkkkkk...', '...kskkkkkkk...', '...kskkkkkkk...', '...kskkkkkkk...', '...kskkkkkkk...', '...krrrrrrrk...', '...krrrrrrrk...', '.kkkkkkkkkkkkk.', '.kkkkkkkkkkkkk.'] },
  { id: 'wizard', name: 'Wizard Hat', says: 'Full of stars', price: 55, key: { p: 'purple', y: 'yellow', w: 'white' }, hat: ['........kkk....', '.......kppk....', '......kppk.....', '......kppk.....', '.....kpyppk....', '.....kppppk....', '....kppppwpk...', '....kpyppppk...', '.kkkkppppppkkk.', '.kppppppppppkk.', '..kkkkkkkkkkk..'] },
  { id: 'wings', name: 'Butterfly Wings', says: 'Not for flying, sadly', price: 70, key: { p: 'purple', q: 'pink', y: 'yellow', s: 'sky' }, over: 4, back: ['.kkk...............kkk.', 'kpppkk...........kkpppk', 'kpqqppk.........kppqqpk', 'kpqyqqpk.......kpqqyqpk', 'kpqyyqqpk.....kpqqyyqpk', '.kpqqqqqpk.k.kpqqqqqpk.', '.kpppqqqqpkpkpqqqqpppk.', '..kkkpppppkpkpppppkkk..', '....kpssspkpkpssspk....', '...kpssyspkpkpsysspk...', '...kpsssspkpkpsssspk...', '...kppsspk.k.kpssppk...', '....kkppk.....kppkk....', '......kk.......kk......'] },
  { id: 'jetpack', name: 'Jetpack', says: 'All flame and no lift', price: 85, key: { s: 'silver', m: 'mist', r: 'red', y: 'yellow', o: 'orange', d: 'slate' }, over: 1, back: ['...kkkk.kkkk...', '..kmssskmssdk..', '..kmssdkmssdk..', '..krrrrkrrrrk..', '..kmssdkmssdk..', '..kmssdkmssdk..', '..kkddkkkddkk..', '...kyyk.kyyk...', '...kyok.kyok...', '...koo...koo...', '....o.....o....'] },
  { id: 'crown', name: 'Golden Crown', says: 'Ruler of all tunnels', price: 120, key: { y: 'yellow', o: 'orange', r: 'red', b: 'blue', w: 'white' }, hat: ['..k....k....k..', '.kyk..kyk..kyk.', '.kyyk.kyk.kyyk.', '.kywykyyykywyk.', '..kyyyyyyyyyk..', '..kyryybyyryk..', '..koooooooook..', '..kkkkkkkkkkk..'] }
];

// ---- The body they all share, without a head: going up, coming down and just landed
const POSES = {
  up: { rows: ['..kkkkkkkkkkk..', '.kookbbbbbkook.', 'kookkbyybbkkook', 'kok.kbbbbbk.kok', '.k.kkbbbbbkk.k.', '...kookkkook...', '...koookoook...', '....kook.kook..', '....krrk.krrk..', '.....kk...kk...'], shoulders: 0 },
  down: { rows: ['.k...........k.', 'kok.........kok', 'kook.......kook', '.kook.....kook.', '..kookkkkkook..', '...kkbbbbbkk...', '....kbyybbk....', '....kbbbbbk....', '...kkbbbbbkk...', '...kookkkook...', '..kook...kook..', '..kook...kook..', '.krrk.....krrk.', '..kk.......kk..'], shoulders: 4 },
  low: { rows: ['.kkkk.....kkkk.', 'kookkkkkkkkkook', 'kokkbbyybbbkkok', '.k.kbbbbbbbk.k.', '..kookkkkkook..', '.kookk...kkook.', '.krrk.....krrk.', '..kk.......kk..'], shoulders: 1 }
} as const;
export type Pose = keyof typeof POSES;
/** The picture they are put together in: wide enough for wings and high enough for any hat over any ears */
const W = 23, H = 34;
const figures = new Map<string, Art>();
export const personOf = (id: string) => PEOPLE.find(p => p.id === id) ?? PEOPLE[0];
export const outfitOf = (id: string | undefined) => OUTFITS.find(o => o.id === id);
/** Somebody in something, or in nothing special, by their feet */
export const figureOf = (who: string, wears: string | undefined, pose: Pose): Art => {
  const name = `${who} ${wears} ${pose}`, had = figures.get(name);
  if (had) return had;
  const dots = new Uint8Array(W * H).fill(CLEAR), person = personOf(who), outfit = outfitOf(wears), { rows, shoulders } = POSES[pose];
  const lay = (art: readonly string[], top: number, key: Key) => {
    const { w, h, dots: from } = artOf(art, { k: 'black', ...key }), left = Math.floor((W - w) / 2);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (from[y * w + x] !== CLEAR && top + y >= 0 && top + y < H) dots[(top + y) * W + left + x] = from[y * w + x];
  };
  const neck = H - rows.length + shoulders;
  lay(rows, H - rows.length, person.body);
  const back = outfit?.back ? { art: outfit.back, key: outfit.key, over: outfit.over ?? 0 } : person.back && { art: person.back, key: person.key, over: person.back.length > 9 ? 4 : 0 };
  if (back) lay(back.art, neck - back.over, back.key);
  lay(person.head, neck - person.head.length, person.key);
  if (outfit?.hat) lay(outfit.hat, neck - person.brow - outfit.hat.length + 1 + (outfit.low ?? 0), outfit.key);
  const art = { w: W, h: H, dots };
  figures.set(name, art);
  return art;
};
/** On the small desktop, by the middle of its feet; in greys if it isn't theirs yet */
export const drawFigure = (pen: Pen, art: Art, x: number, y: number, size: number, grey = false, rows = art.h) => {
  for (let row = 0; row < rows; row++) for (let col = 0; col < art.w; col++) {
    const ink = art.dots[row * art.w + col];
    if (ink === CLEAR) continue;
    let end = col + 1;
    while (end < art.w && art.dots[row * art.w + end] === ink) end++;
    const named = INKS[ink];
    pen.rect(Math.round(x + (col - art.w / 2) * size), y + (row - art.h) * size, (end - col) * size, size, !grey ? named : named === 'black' ? 'slate' : 'silver');
    col = end - 1;
  }
};

/** As large as goes in a box, from the top down: in a tall hat the feet may be out of it. `foot`: rows kept free below */
export const drawPortrait = (pen: Pen, art: Art, box: { x: number; y: number; w: number; h: number }, foot = 0, grey = false) => {
  const top = Math.floor(art.dots.findIndex(ink => ink !== CLEAR) / art.w), size = 2, room = Math.floor((box.h - foot - 5) / size), tall = art.h - top, rows = Math.min(tall, room);
  drawFigure(pen, art, box.x + box.w / 2, box.y + box.h - foot - (rows === tall ? 3 : 1) + (tall - rows) * size, size, grey, top + rows);
};

// ---- What is theirs
type Kept = Disk['tunnel'];
export type Ware = Person | Outfit;
export const WARES: readonly Ware[] = [...PEOPLE.filter(p => p.price), ...OUTFITS];
/** What is left of all that was ever found, as in Frogger's Market */
export const coinsOf = ({ earned, bought }: Pick<Kept, 'earned' | 'bought'>) => Math.max(0, earned - WARES.reduce((sum, w) => sum + (bought.includes(w.id) ? w.price : 0), 0));
export const isTheirs = ({ bought }: Pick<Kept, 'bought'>, ware: Ware) => !ware.price || bought.includes(ware.id);
export const canAfford = (kept: Kept) => WARES.some(w => !isTheirs(kept, w) && w.price <= coinsOf(kept));
export const buy = (kept: Kept, ware: Ware) => {
  if (isTheirs(kept, ware) || ware.price > coinsOf(kept)) return false;
  kept.bought = [...kept.bought, ware.id];
  return true;
};
