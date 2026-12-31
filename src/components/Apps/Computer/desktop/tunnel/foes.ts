// Who shoots in Tunnel Hopper's tunnels, and what: no two do it the same way
// (Alex, 2026-12-31: "varied in how many times they shoot at you and what they
// shoot"). All data, so another is an entry here. Whatever comes, the lane it
// will hit is marked in red from the moment it is aimed. play.ts makes it
// happen and draw.ts shows it.
import type { Ink } from '../pen';
import type { SoundName } from '../sounds';
import { artOf, type Art } from './art';

export interface Shooter {
  /** Both said as it comes in, and what is said when it hits */
  name: string;
  says: string;
  hits: string;
  /** As it comes in, and as it shoots */
  comes: SoundName;
  sound: SoundName;
  art: Art;
  /** Each shot: the lanes it goes down at once, counted from the one you are in */
  shots: readonly (readonly number[])[];
  /** Seconds from one shot to the next, and from the mark to the shot */
  every: number;
  aims: number;
  /** Half of what a lane of it is wide, in tiles */
  half?: number;
  /** A beam, from its edge to its middle, is there all at once. Anything else is thrown, takes so many seconds to get to you, is so large and turns so quickly */
  beam?: readonly [Ink, Ink, Ink, Ink];
  throws?: readonly Art[];
  flies?: number;
  size?: number;
  spins?: number;
  /** Tiles to the side that it sets out, that it sways, and that it comes after you in a second, until just before the end */
  curves?: number;
  sways?: number;
  hunts?: number;
}
const twice = (lanes: readonly number[]) => [lanes, lanes];

const SNOWBALL = artOf(['...kkkkk...', '..kwwwwwk..', '.kwwwwwwsk.', 'kwwwwwwwssk', 'kwwwwwwwwsk', 'kwwswwwwssk', 'kwwwwwwwssk', 'kswwwwwsssk', '.kswwwsssk.', '..ksssssk..', '...kkkkk...'], { k: 'blue', w: 'white', s: 'sky' });
const BANANA = artOf(['.......kk..', '......kbk..', '......kyk..', '.....kyyk..', '....kyyyk..', '...kyyyk...', '.kkyyyyk...', 'kbyyyyk....', '.kkyykk....', '...kk......'], { k: 'black', y: 'yellow', b: 'brown' });
const BUBBLE = artOf(['....kkkkk....', '..kksssssskk.', '.kswwsssssssk', '.kwwssssssssk', 'kswssssssssmk', 'ksssssssssmmk', 'ksssssssssmmk', 'ksssssssssmsk', '.ksssssssmmk.', '.ksssssmmmsk.', '..kksssmskk..', '....kkkkk....'], { k: 'blue', s: 'sky', w: 'white', m: 'mist' });
const SPIRIT = artOf(['....kkkkk....', '..kkwwwwwkk..', '.kwwwwwwwwwk.', '.kwwkkwwkkwk.', 'kwwkrkwkrkwwk', 'kwwkkkwkkkwwk', 'kwwwwwwwwwwwk', '.kwwwkkkwwwk.', '.kwwwkkkwwsk.', '..kwwwwwwsk..', '...kwwwwsk...', '....kwwsk....', '.....kwsk....', '......kk.....'], { k: 'black', w: 'white', s: 'silver', r: 'red' });
const FIREBALL = artOf(['.....r.....', '...r.rr.r..', '..rr.rorr..', '..rrororr..', '.rroooorrr.', '.rooyyoorr.', 'rrooyyyoorr', 'rooyywyyoor', 'rooywwwyoor', '.rooywyyor.', '..rroooorr.', '....rrrr...'], { r: 'red', o: 'orange', y: 'yellow', w: 'white' });
const COG = artOf(['....kkkk....', '.kk.kssk.kk.', 'kssksssskssk', 'kssssssssssk', '.kssskksssk.', 'kksskkkksskk', 'kksskkkksskk', '.kssskksssk.', 'kssssssssssk', 'kssksssskssk', '.kk.kssk.kk.', '....kkkk....'], { k: 'black', s: 'silver' });
const ONE = artOf(['..kkkk..', '.kkwwk..', 'kkwwwk..', 'kwwwwk..', 'kkkwwk..', '..kwwk..', '..kwwk..', '.kkwwkk.', 'kkwwwwkk', 'kwwwwwwk', 'kkkkkkkk'], { k: 'black', w: 'white' });
const NOUGHT = artOf(['.kkkkkk.', 'kkwwwwkk', 'kwwwwwwk', 'kwwkkwwk', 'kwwkkwwk', 'kwwkkwwk', 'kwwkkwwk', 'kwwkkwwk', 'kwwwwwwk', 'kkwwwwkk', '.kkkkkk.'], { k: 'black', w: 'white' });
/** Three lanes wide, in stripes */
const GUMBALL = artOf(Array.from({ length: 32 }, (_, y) => Array.from({ length: 32 }, (_, x) => {
  const dx = (x - 15.5) / 16, dy = (y - 15.5) / 16, far = Math.hypot(dx, dy);
  return far > 1 ? '.' : far > 0.9 ? 'k' : Math.hypot(dx + 0.4, dy + 0.45) < 0.16 ? 'w' : (Math.atan2(dy, dx) / Math.PI + 1 + far * 0.5) * 4 % 1 < 0.5 ? 'y' : 'r';
}).join('')), { k: 'black', w: 'white', y: 'yellow', r: 'red' });

export const SAUCER: Shooter = {
  name: 'Flying Saucer', says: 'Two laser beams', shots: twice([0]), every: 2.1, aims: 1.05, beam: ['red', 'orange', 'yellow', 'white'], hits: 'Zapped!', comes: 'comes-saucer', sound: 'zap',
  art: artOf([
  '......kkkkkk......', '.....kssssssk.....', '....kswsssssbk....', '....kswsssssbk....', '..kkkkkkkkkkkkkk..', '.kmmmmmmmmmmmmmsk.',
  'kmmymmmymmmymmmysk', 'kssssssssssssssssk', '.kkllllkrrklllllk.', '...kkkkkrrkkkkk...', '.......krrk.......', '........kk........'
], { k: 'black', s: 'sky', w: 'white', b: 'blue', m: 'mist', y: 'yellow', l: 'slate', r: 'red' })
};
export const FROST: Shooter = {
  name: 'Frost Yeti', says: 'A volley of snowballs', shots: [[0], [0], [0], [0]], every: 0.85, aims: 0.4, flies: 0.8, throws: [SNOWBALL], hits: 'Splat!', comes: 'comes-yeti', sound: 'plop',
  art: artOf([
  '..kk..........kk..', '.kwwk........kwwk.', '.kwswkkkkkkkkwswk.', '..kwwwwwwwwwwwwk..', '.kwwkkwwwwwwkkwwk.', '.kwkrrkwwwwkrrkwk.', '.kwwkkwwwwwwkkwwk.',
  '.kwwwwwkkkkwwwwwk.', '.kswwwwkrrkwwwwsk.', '..kswwwwkkwwwwsk..', '...kksswwwwsskk...', '.....kkkkkkkk.....'
], { k: 'black', w: 'white', s: 'sky', r: 'red' })
};
export const GUMMY: Shooter = {
  name: 'Gummy Bear', says: 'Two giant gumballs', shots: twice([0]), every: 2, aims: 0.7, flies: 1, half: 1.55, throws: [GUMBALL], size: 0.92, spins: 5, hits: 'Bonk!', comes: 'comes-gummy', sound: 'launch',
  art: artOf([
  '..kkk........kkk..', '.kgllk......kllgk.', '.kglgkkkkkkkkglgk.', '..kggllllllllggk..', '..kgkklllllkklgk..', '..kgkwklllkwklgk..', '..kggkkllllkkggk..',
  '..kggllkkkkllggk..', '.kkgglkrrrrklggkk.', 'kglkggkrrrrkggklgk', 'kggkgggkkkkgggkggk', '.kk.kkkkkkkkkk.kk.'
], { k: 'black', g: 'green', l: 'lime', w: 'white', r: 'red' })
};
export const MONKEY: Shooter = {
  name: 'Cheeky Monkey', says: 'Bananas that curve in', shots: [[0], [0], [0]], every: 1.25, aims: 0.4, flies: 1, curves: 5, throws: [BANANA], spins: 12, hits: 'Bonk!', comes: 'comes-monkey', sound: 'flip',
  art: artOf([
  '.....kkkkkkkk.....', '....kbbbbbbbbk....', '.kkkbbbbbbbbbbkkk.', 'kookbooobbooobkook', 'kopkoookooookookpo', 'kookoowkooowkookoo', '.kkkoookooookookkk',
  '...koooooooooook..', '...kookkkkkkook...', '....korrrrrrok....', '....kookkkkook....', '.....kkkkkkkk.....'
], { k: 'black', b: 'brown', o: 'orange', p: 'pink', w: 'white', r: 'red' })
};
export const ANGLER: Shooter = {
  name: 'Deep Sea Angler', says: 'Slow, wobbly bubbles', shots: [[0], [0], [0]], every: 1.2, aims: 0.4, flies: 1.7, sways: 1.8, throws: [BUBBLE], hits: 'Pop!', comes: 'comes-angler', sound: 'bubble',
  art: artOf([
  '.......kkk........', '.....kkyyyk.......', '....k..kyk........', '...kk...k....kk...', '..kttkkkkkk.kttk..', '.kttttttttbkttk...', 'kttwwktttttbttk...', 'kttwrkttttttttk...',
  'ktttttttttbkttk...', '.kwkwkwktttbkttk..', '..kkkkktttbk.kk...', '......kkkkk.......'
], { k: 'black', t: 'purple', b: 'blue', y: 'yellow', w: 'white', r: 'red' })
};
export const GHOST: Shooter = {
  name: 'Restless Ghost', says: 'One spirit, and it follows you', shots: [[0]], every: 1, aims: 0.5, flies: 3, hunts: 3.4, throws: [SPIRIT], hits: 'Boo!', comes: 'comes-spook', sound: 'ghost',
  art: artOf([
  '.....kkkkkkkk.....', '...kkwwwwwwwwkk...', '..kwwwwwwwwwwwwk..', '.kwwwkkwwwwkkwwwk.', '.kwwkrrkwwkrrkwwk.', '.kwwwkkwwwwkkwwwk.', '.kwwwwwwkkwwwwwwk.', '.kwwwwwkkkkwwwwsk.',
  '.kwwwwwkkkkwwwssk.', '.kwwwwwwkkwwwwssk.', '.kwkkwwkkkwwkkwsk.', '..k..kk...kk..kk..'
], { k: 'black', w: 'white', s: 'silver', r: 'red' })
};
export const DRONE: Shooter = {
  name: 'Sky Drone', says: 'Lasers: one, two, one', shots: [[0], [-1.1, 1.1], [0]], every: 1.35, aims: 0.95, half: 0.5, beam: ['pink', 'purple', 'sky', 'white'], hits: 'Zapped!', comes: 'comes-drone', sound: 'shot',
  art: artOf([
  'pppppp......pppppp', '..kk..........kk..', '..kskkkkkkkkkksk..', '..ksssssssssssmk..', '...kmkkkkkkkkmk...', '...kmkpprrppkmk...', '...kmkkkkkkkkmk...', '....kssssssssk....',
  '.....kkkkkkkk.....', '....k..krrk..k....', '...kk...kk...kk...', '..................'
], { k: 'black', s: 'slate', m: 'silver', p: 'pink', r: 'red' })
};
export const IMP: Shooter = {
  name: 'Fire Imp', says: 'Three fireballs at once', shots: twice([-2, 0, 2]), every: 1.7, aims: 0.5, flies: 0.95, half: 0.55, throws: [FIREBALL], hits: 'Toasty!', comes: 'comes-imp', sound: 'blast',
  art: artOf([
  '.kk............kk.', 'kyk............kyk', 'kyyk..kkkkkk..kyyk', '.kyykkrrrrrrkkyyk.', '..kkrrrrrrrrrrkk..', '..krkkrrrrrrkkrk..', '..kryykkrrkkyyrk..', '..krykyrrrrykyrk..',
  '..krrrrrrrrrrrrk..', '..kokwkwkkwkwkok..', '...kookkkkkkook...', '....kkkkkkkkkk....'
], { k: 'black', r: 'red', o: 'orange', y: 'yellow', w: 'white' })
};
export const CUCKOO: Shooter = {
  name: 'Cross Cuckoo', says: 'A row of cogs, then another', shots: [[0, 1, 2], [-2, -1, 0]], every: 1.9, aims: 0.7, flies: 1, half: 0.55, throws: [COG], spins: 6, hits: 'Clonk!', comes: 'comes-cuckoo', sound: 'clack',
  art: artOf([
  '.......kkk........', '......kbbbk.......', '.....kbbbbbk......', '....kbkbbkbbk.....', '....kwkbbwkbk.....', '....kbboobbbk.....', '..kkkboooobbkkk...', '.kbbkkbrrbbkkbbk..',
  'kbbbbkbwwwbkbbbbk.', '.kbbk.kbwbk.kbbk..', '..kk..kkkkk..kk...', '.......o.o........'
], { k: 'black', b: 'sky', w: 'white', o: 'orange', r: 'red' })
};
export const BUG: Shooter = {
  name: 'Computer Bug', says: 'A stream of bits', shots: [[0], [0], [0], [0], [0], [0]], every: 0.5, aims: 0.35, flies: 0.8, throws: [ONE, NOUGHT], size: 0.85, hits: 'Glitch!', comes: 'comes-bug', sound: 'blorp',
  art: artOf([
  '...k..........k...', '....k........k....', '.....kkkkkkkk.....', '....krrkkkkrrk....', '.k..kwrkkkkwrk..k.', '..kkkkkkkkkkkkkk..', '...klllkkkklllk...', 'kkkllkllkkllkllkkk',
  '...kllllkkllllk...', '.kkklkllkkllklkkk.', 'k...kllllllllk...k', '.....kkkkkkkk.....'
], { k: 'black', l: 'lime', r: 'red', w: 'white' })
};
