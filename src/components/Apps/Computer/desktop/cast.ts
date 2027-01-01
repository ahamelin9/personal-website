// Everyone there is to play against, drawn dot by dot, sixteen by fourteen:
// each game has five of its own (Alex), the easiest to beat first. Who they are
// says something of the game: at Connect 4 the last has eight arms, and at Pong
// each is quicker than the one before. How well they play is with each game's
// rules (`*_SKILLS`, Pong's `RIVALS`). Pure.
import type { Ink } from './pen';

export interface Character { name: string; key: Record<string, Ink>; rows: readonly string[] }
export type Versus = 'checkers' | 'chess' | 'connect' | 'pong' | 'chain' | 'pool' | 'cups';

const FIRST: readonly Character[] = [
  { name: 'Snail', key: { k: 'black', o: 'orange', b: 'brown', l: 'yellow', w: 'white' }, rows: [
    '................', '.....kkkk....k.k', '....koooook..k.k', '...kobbbbook.k.k', '..kobboooobokkkk', '..koboobboboklwk', '..kobobbobobklkk', '..koboboobobklll', '..kobbobbbookllk', '...kobbboooklllk', '...kkoooookllllk', '..kllkkkkkllllk.', '.kllllllllllllk.', 'kkkkkkkkkkkkkk..'] },
  { name: 'Duck', key: { k: 'black', y: 'yellow', o: 'orange', w: 'white' }, rows: [
    '......kkkkk.....', '.....kyyyyyk....', '....kyyyyyyyk...', '....kyykyykyk...', '....kyykyykyk...', '....kyooooyyk...', '...kkoooooook...', '..kyyykkkkkyk...', '.kyyyyyyyyyyyk..', 'kyykyyyyyyykyyk.', 'kykkyyyyyyykkyk.', '.k.kyyyyyyyk.k..', '....kyyyyyk.....', '.....ookoo......'] },
  { name: 'Cat', key: { k: 'black', g: 'slate', p: 'pink', y: 'lime', w: 'white' }, rows: [
    'kk..........kk..', 'kgk........kgk..', 'kpgk......kgpk..', 'kpggkkkkkkggpk..', 'kggggggggggggk..', 'kggggggggggggk..', 'kgyykggggyykgk..', 'kgyykggggyykgk..', 'kggggggggggggk..', 'kgwwwwppwwwwgk..', '.kwwwwkkwwwwk...', '.kgwwkwwkwwgk...', '..kkgwwwwgkk....', '....kkkkkk......'] },
  { name: 'Owl', key: { k: 'black', b: 'brown', m: 'mist', y: 'yellow', o: 'orange' }, rows: [
    'kk..........kk..', 'kbkkkkkkkkkkbk..', 'kbbbbbbbbbbbbk..', 'kbyyyybbyyyybk..', 'kyyyyyyyyyyyyk..', 'kyykkyyyykkyyk..', 'kyykkyooykkyyk..', 'kbyyyyooyyyybk..', 'kbbyyboobyybbk..', 'kbbbmmmmmmbbbk..', 'kbbmbmmbmmbbbk..', '.kbbmmbmmbbbk...', '..kkbbbbbbkk....', '....oo..oo......'] },
  { name: 'Robot', key: { k: 'black', s: 'silver', r: 'red', w: 'white', b: 'sky' }, rows: [
    '......rr........', '......kk........', '..kkkkkkkkkk....', '.kssssssssssk...', '.kskkkkkkkksk...', 'kkskbbkkbbkskk..', 'kskkbbkkbbkksk..', 'kskkkkkkkkkksk..', 'kksssssssssskk..', '.kswkwkwkwksk...', '.kskwkwkwkwsk...', '.kssssssssssk...', '..kkkkkkkkkk....', '....kk..kk......'] }
];

/** A royal court */
const COURT: readonly Character[] = [
  { name: 'Jester', key: { k: 'black', r: 'red', b: 'blue', y: 'yellow', w: 'white', p: 'pink' }, rows: [
    '.kkk......kkk...', 'krrrkkkkkkbbbk..', 'krrrrrkkbbbbbk..', 'yykrrrrbbbbkyy..', 'yykrrrrbbbbkyy..', '..kyyyyyyyyk....', '..kwwwwwwwwk....', '..kwkwwwwkwk....', '..kpwwwwwwpk....', '..kwrwwwwrwk....', '..kwwrrrrwwk....', '...kwwwwwwk.....', '..krrkkkkbbk....', '..kkkk..kkkk....'] },
  { name: 'Knight', key: { k: 'black', r: 'red', s: 'silver', w: 'white' }, rows: [
    '.......rrr......', '.....rrrrr......', '...kkkkrkkkk....', '..kssssrssssk...', '.ksssssrsssssk..', '.ksssssssssssk..', '.kkkkkkkkkkkkk..', '.kkwwkkkkkwwkk..', '.kkkkkkkkkkkkk..', '.ksssssksssssk..', '.ksskskskskssk..', '..ksssskssssk...', '...kkssksskk....', '.....kkkkk......'] },
  { name: 'Queen', key: { k: 'black', y: 'yellow', r: 'red', b: 'brown', w: 'white', p: 'pink', u: 'blue' }, rows: [
    '..y....y....y...', '..yy..yyy..yy...', '..yyyyyryyyyy...', '..yuyyyyyyyuy...', '.kkkkkkkkkkkkk..', 'kbbbbbbbbbbbbk..', 'kbbwwwwwwwwbbk..', 'kbbwkwwwwkwbbk..', 'kbbwkwwwwkwbbk..', 'kbbppwwwwppbbk..', 'kbbwwwrrwwwbbk..', 'kbbkwwwwwwkbbk..', 'kbbk.kkkk.kbbk..', '.kk........kk...'] },
  { name: 'Wizard', key: { k: 'black', u: 'purple', y: 'yellow', w: 'white', s: 'silver', p: 'pink' }, rows: [
    '.......kk.......', '......kuuk......', '.....kuuuuk.....', '....kuyuuuk.....', '....kuuuuuuk....', '...kuuuuyuuuk...', '.kkkkkkkkkkkkkk.', '...kwwwwwwwwk...', '...kwkwwwwkwk...', '...kwwwppwwwk...', '...kssssssssk...', '...kssskksssk...', '....kssssssk....', '.....kksskk.....'] },
  { name: 'Dragon', key: { k: 'black', g: 'green', l: 'lime', r: 'red', y: 'yellow', w: 'white', o: 'orange' }, rows: [
    '.kk........kk...', '.kyk......kyk...', '.kyykkkkkkyyk...', '..kggggggggk....', '.kggggggggggk...', '.kgrrggggrrgk...', '.kgrkggggkrgk...', '.kggggggggggk...', 'kgggllllllgggk..', 'kgglkllllklggk..', 'kggllllllllggk..', '.kkwkwkkwkwkk...', '....koyyok......', '.....kook.......'] }
];

/** Under the sea */
const SEA: readonly Character[] = [
  { name: 'Starfish', key: { k: 'black', o: 'orange', y: 'yellow', w: 'white' }, rows: [
    '.......kk.......', '......kook......', '......kook......', '.....koyyok.....', 'kkkkkkooookkkkkk', 'koyooooooooooyok', '.kooowkookwoook.', '..koookookoook..', '...koookkoook...', '...kooooooook...', '..kooookkooook..', '..kooyk..kyook..', '.kooyk....kyook.', '.kkkk......kkkk.'] },
  { name: 'Crab', key: { k: 'black', r: 'red', o: 'orange', w: 'white' }, rows: [
    '.kk..........kk.', 'krrk.k....k.krrk', 'krkkkwk..kwkkkrk', 'krrkkwk..kwkkrrk', '.krk.k....k.krk.', '..krkkkkkkkkrk..', '..krrrrrrrrrrk..', '.krroorrrroorrk.', '.krrrrkrrkrrrrk.', '.krrrrrkkrrrrrk.', '..krrrrrrrrrrk..', '.krkkkkkkkkkkrk.', 'krk.krk..krk.krk', 'kk..kk....kk..kk'] },
  { name: 'Pufferfish', key: { k: 'black', y: 'yellow', o: 'orange', w: 'white' }, rows: [
    '...k..k..k..k...', '....kkkkkkkk....', '..kkyyyyyyyykk..', 'k.kyyyyyyyyyyk.k', '.kyyyyyyyyyyyyk.', 'kkywwkyyyykwwykk', '.kywwkyyyykwwyk.', '.kyyyyykkyyyyyk.', 'kkoyyyykkyyyyokk', '.kwwwwwwwwwwwwk.', 'k.kwwwwwwwwwwk.k', '..kkwwwwwwwwkk..', '....kkkkkkkk....', '...k..k..k..k...'] },
  { name: 'Shark', key: { k: 'black', s: 'silver', w: 'white' }, rows: [
    '.......kk.......', '......kssk......', '.....ksssk......', 'kk..kkssssskkk..', 'ksk.kssssssssskk', 'kssksssssssswksk', '.ksssssssssssssk', '.ksssskskssssssk', 'kssssskskswkwkwk', 'ksskwwwwwwwkkkk.', 'ksk.kkwwwwwwwk..', 'kk....kksskkk...', '........kssk....', '.........kk.....'] },
  { name: 'Octopus', key: { k: 'black', u: 'purple', w: 'white' }, rows: [
    '.....kkkkkk.....', '...kkuuuuuukk...', '..kuuuuuuuuuuk..', '..kuuuuuuuuuuk..', '.kuuuuuuuuuuuuk.', '.kuuwwuuuuwwuuk.', '.kuuwkuuuukwuuk.', '.kuuuuuuuuuuuuk.', '..kuuuukkuuuuk..', '.kukuuuuuuuukuk.', 'kuukuukuukuukuuk', 'kukkuk.kk.kukkuk', 'kukkuk....kukkuk', '.k..k......k..k.'] }
];

/** Slow to fast */
const RACE: readonly Character[] = [
  { name: 'Turtle', key: { k: 'black', g: 'brown', l: 'orange', y: 'lime', o: 'yellow' }, rows: [
    '................', '...kkkkkkk......', '..kgglggglk.....', '.kgglggglggk....', '.klgggglgggkkkk.', 'kgggglgggglkyyyk', 'kglgggglgggkykyk', 'kkkkkkkkkkkkyyyk', 'kooooooooookyykk', '.kkkkkkkkkkyyk..', '.kyyk...kyyk....', '.kyyk...kyyk....', '.kkkk...kkkk....', '................'] },
  { name: 'Penguin', key: { k: 'black', s: 'slate', w: 'white', o: 'orange' }, rows: [
    '.....kkkkkk.....', '....kssssssk....', '...kssssssssk...', '...kwwwsswwwk...', '...kwkwwwwkwk...', '...kwkwoowkwk...', '...kwwoooowwk...', '..kkkwwoowwkkk..', '.ksskwwwwwwkssk.', 'ksskwwwwwwwwkssk', 'kkkkwwwwwwwwkkkk', '...kwwwwwwwwk...', '....kwwwwwwk....', '...oookkkkooo...'] },
  { name: 'Frog', key: { k: 'black', l: 'lime', w: 'white', r: 'red', y: 'yellow' }, rows: [
    '..kkkk....kkkk..', '.klwwlk..klwwlk.', '.kwkkwk..kwkkwk.', '.klwwlkkkklwwlk.', '.kllllllllllllk.', 'kllllllllllllllk', 'kllllkllllkllllk', 'kllllllllllllllk', 'klkllllllllllklk', 'kllkkkkkkkkkkllk', '.klllrrrrrrlllk.', '.kyyyyyyyyyyyyk.', '..kkyyyyyyyykk..', '....kkkkkkkk....'] },
  { name: 'Rabbit', key: { k: 'black', w: 'white', p: 'pink' }, rows: [
    '...kkk..kkk.....', '..kwwwkkwwwk....', '..kwpwkkwpwk....', '..kwpwkkwpwk....', '..kwpwkkwpwk....', '..kwwwwwwwwk....', '.kwwwwwwwwwwk...', '.kwwkwwwwkwwk...', '.kwwkwwwwkwwk...', '.kwwwwppwwwwk...', '.kpwwwkkwwwpk...', '.kwwwkwwkwwwk...', '..kkkwwwwkkk....', '....kkkkkk......'] },
  { name: 'Cheetah', key: { k: 'black', y: 'yellow', o: 'brown', g: 'green', w: 'white' }, rows: [
    '.kk........kk...', 'kyyk......kyyk..', 'kyoykkkkkkyoyk..', 'kyyyyoyyoyyyyk..', '.kyoyyyyyyoyk...', '.kyyyyyyyyyyk...', '.kygkyyyykgyk...', '.kyykyyyykyyk...', '.koykwwwwkyok...', '.kyykwkkwkyyk...', '.koywwkkwwyok...', '..kwwkwwkwwk....', '...kkwwwwkk.....', '.....kkkk.......'] }
];

/** Round a card table */
const CARDS: readonly Character[] = [
  { name: 'Hamster', key: { k: 'black', o: 'orange', w: 'white', p: 'pink' }, rows: [
    '..kkk......kkk..', '.koppk....kppok.', '.kopokkkkkkopok.', '..kooooooooook..', '.kooooooooooook.', '.kookkooookkook.', '.kookwoooowkook.', 'kooooowppwoooook', 'koowwwwkkwwwwook', 'kowwwwwkkwwwwwok', 'kowwwwkwwkwwwwok', '.kowwwkwwkwwwok.', '..kooooooooook..', '...kkkkkkkkkk...'] },
  { name: 'Parrot', key: { k: 'black', r: 'red', w: 'white', y: 'yellow', o: 'orange', u: 'blue', g: 'green' }, rows: [
    '.....kkkkkk.....', '...kkrrrrrrkk...', '..krrrrrrrrrrk..', '..krwwrrrrwwrk..', '.krwwkwrrwkwwrk.', '.krwwkkyykkwwrk.', '.krrwkyyyykwrrk.', '..krrkoyyokrrk..', '.kyrrrkookrrryk.', 'kuyyrrrkkrrryyuk', 'kuugrrrrrrrrguuk', 'kuugkrrrrrrkguuk', '.kkkkkrrrrkkkkk.', '....ookkkkoo....'] },
  { name: 'Raccoon', key: { k: 'black', s: 'slate', i: 'silver', w: 'white', p: 'pink' }, rows: [
    '.kk..........kk.', 'kiik........kiik', 'kipikkkkkkkkipik', '.kiiiiikkiiiiik.', '.kiiiiikkiiiiik.', 'kiwwwwiiiiwwwwik', 'kwkkkkwiiwkkkkwk', 'kkkwkkkwwkkkwkkk', 'kkkkkkkwwkkkkkkk', '.kwkkkwwwwkkkwk.', '.kiwwwwkkwwwwik.', '..kiwwwwwwwwik..', '...kiwwkkwwik...', '....kkkkkkkk....'] },
  { name: 'Vampire', key: { k: 'black', m: 'mist', w: 'white', r: 'red', u: 'purple' }, rows: [
    '....kkkkkkkk....', '..kkkkkkkkkkkk..', '.kkkkkkkkkkkkkk.', '.kmmkkkkkkkkmmk.', '.kmmmmkkkkmmmmk.', 'kmkkmmmmmmmmkkmk', 'kmmrkmmmmmmkrmmk', '.kmmmmmkkmmmmmk.', '.kmmkkkkkkkkmmk.', '..kmmwmmmmwmmk..', '.kkkmmmmmmmmkkk.', 'kurrkkkmmkkkrruk', 'kurrrkwrrwkrrruk', 'kuurrkrrrrkrruuk'] },
  { name: 'Genie', key: { k: 'black', b: 'sky', u: 'purple', y: 'yellow', w: 'white' }, rows: [
    '......kkkk......', '....kkukkukk....', '...kuukyykuuk...', '..kuuukyykuuuk..', '..kyyyykkyyyyk..', '.ykbbbbbbbbbbky.', '.kbkkbbbbbbkkbk.', '.kbwkbbbbbbkwbk.', '.kbbbbbbbbbbbbk.', '..kbbkkkkkkbbk..', '..kkbwwwwwwbkk..', '...kbbkkkkbbk...', '..kbkkkkkkkkbk..', '.kbbbbbbbbbbbbk.'] }
];

/** In a pool hall, and better dressed each time */
const POOL: readonly Character[] = [
  { name: 'Mole', key: { k: 'black', s: 'slate', w: 'white', p: 'pink' }, rows: [
    '................', '.....kkkkkk.....', '...kksssssskk...', '..kssssssssssk..', '..kkkksssskkkk..', '..kwwwksskwwwk..', '..kwkwkkkkwkwk..', '..kwwwkppkwwwk..', '..kkkkppppkkkk..', '.ksssssppsssssk.', '.ksssskkkkssssk.', 'kkkksssssssskkkk', 'kwwkkkkkkkkkkwwk', 'kkkk........kkkk'] },
  { name: 'Bulldog', key: { k: 'black', b: 'brown', w: 'white', r: 'red', y: 'yellow', p: 'pink' }, rows: [
    '................', '.kkk.kkkkkk.kkk.', 'kbbbkwwwwwwkbbbk', 'kbbbbbwwwwbbbbbk', '.kbbbbwwwwbbbbk.', '.kbkkbwwwwbkkbk.', '.kbkwbwwwwbwkbk.', 'kwbbbwkkkkwbbbwk', 'kwwwwwkkkkwwwwwk', 'kwwwwwwkkwwwwwwk', 'kwwkkkkkkkkkkwwk', '.kwkwkppppkwkwk.', '.krrrrryyrrrrrk.', '..kkkkkkkkkkkk..'] },
  { name: 'Pirate', key: { k: 'black', w: 'white', y: 'yellow', b: 'brown', p: 'pink', r: 'red' }, rows: [
    '....kkkkkkkk....', '..kkkkwwwwkkkk..', '.kkkkkwkkwkkkkk.', 'kkkkkkkwwkkkkkkk', 'kyyyyyyyyyyyyyyk', '.kppppppppkkkkk.', '.kppkkpppkkkkpk.', '.kppkkpppkkkkpk.', '.kpppppppppkppk.', '.kbbbbbppbbbbbk.', '.kbbbbwwwwbbbbk.', '..kbbbbbbbbbbk..', '...kbbbbbbbbk...', '....kkkkkkkk....'] },
  { name: 'Moose', key: { k: 'black', b: 'brown', o: 'yellow', m: 'silver', w: 'white' }, rows: [
    'kk.kk......kk.kk', 'kokkok....kokkok', 'kookook..kookook', 'kooooookkooooook', '.kkkkookkookkkk.', '...kkkbbbbkkk...', 'kkkkbbbbbbbbkkkk', '.kbbbbbbbbbbbbk.', '..kbkkbbbbkkbk..', '..kbkwbbbbwkbk..', '.kmmmmmmmmmmmmk.', '.kmkkmmmmmmkkmk.', '.kmmmmkkkkmmmmk.', '..kkkkkkkkkkkk..'] },
  { name: 'Lion', key: { k: 'black', b: 'brown', y: 'yellow', w: 'white', r: 'red', o: 'orange' }, rows: [
    '...kkkkkkkkkk...', '.kkbbobbbbobbkk.', 'kbobbbbbbbbbbobk', '.kbbyyyyyyyybbk.', 'kbbyyyyyyyyyybbk', 'kokkkkkkkkkkkkok', '.kbkwkkkkkkwkbk.', 'kbbykkyyyykkybbk', 'kobyyykkkkyyybok', '.kbywwkwwkwwybk.', 'kbbywwwkkwwwybbk', '.kobbyrrrrybbok.', '..kkbbobbobbkk..', '....kkkkkkkk....'] }
];

/** On a day out, and steadier each time */
const FAIR: readonly Character[] = [
  { name: 'Gnome', key: { k: 'black', r: 'red', w: 'white', p: 'pink', o: 'orange' }, rows: [
    '......kkkk......', '.....krrrrk.....', '....krrrrrrk....', '...krrrrrrrrk...', '...krrrrrrrrk...', '..krrrrrrrrrrk..', '.kkkkkkkkkkkkkk.', '..kppppppppppk..', '..kpkkppppkkpk..', '.kwwpppoopppwwk.', '.kwwwwwoowwwwwk.', '..kwwwwwwwwwwk..', '...kwwwwwwwwk...', '....kkkkkkkk....'] },
  { name: 'Pelican', key: { k: 'black', w: 'white', o: 'orange', y: 'yellow', s: 'silver' }, rows: [
    '...kkkkk........', '..kwwwwwk.......', '..kwwkkwkkkkkkk.', '..kwwkkwooooooyk', '..kwwwwwkkkkkkk.', '...kwwwkyyyyyyk.', '...kwwwkyyyyyyk.', '..kwwwwkyyyyyk..', '.kwwwwwwkkkkk...', 'kwssswwwwwk.....', 'kssssswwwwk.....', '.kssswwwwk......', '..kkkkkkk.......', '...ko.ko........'] },
  { name: 'Bear', key: { k: 'black', b: 'brown', o: 'orange', w: 'white', y: 'yellow' }, rows: [
    '.kkk........kkk.', 'kbbbkkkkkkkkbbbk', 'kbobbbbbbbbbbobk', 'kbbbbbbbbbbbbbbk', '.kbbbbbbbbbbbbk.', '.kbbkkbbbbkkbbk.', 'kbbbkwbbbbwkbbbk', 'kbbbbboooobbbbbk', 'kbbbbookkoobbbbk', 'kbbbbookkoobbbbk', 'kbbbboooooobbbbk', '.kbbbbokkobbbbk.', '..kbbbbbbbbbbk..', '...kkkkkkkkkk...'] },
  { name: 'Seal', key: { k: 'black', s: 'slate', m: 'mist', r: 'red', y: 'yellow', w: 'white' }, rows: [
    '.....kkkkkk.....', '....krrwwyyk....', '....krrwwyyk....', '....krrwwyyk....', '.....kkkkkk.....', '....ksskkssk....', '...kssssssssk...', '..ksskkssskssk..', '..kskwksskwksk..', '..ksssskkssssk..', '.k.kmmmkkmmmk.k.', '..kkmmmmmmmmkk..', '.ksskkkkkkkkssk.', 'kkkkkssssssskkkk'] },
  { name: 'Ninja', key: { k: 'black', s: 'slate', r: 'red', p: 'pink', w: 'white' }, rows: [
    '....kkkkkkkk....', '..kkssssssssk...', '.kssssssssssssk.', '.krrrrrrrrrrrrkk', '.krrrrrrrrrrrrrk', '.ksssssssssssskr', '.kppppppppppppkk', '.kpkkppppppkkpk.', '.kpkkppppppkkpk.', '.kssssssssssssk.', '.kssssssssssssk.', '..kssssssssssk..', '.kkssssrrsssskk.', 'kkkkkkkkkkkkkkkk'] }
];

export const CASTS: Record<Versus, readonly Character[]> = { checkers: FIRST, chess: COURT, connect: SEA, pong: RACE, chain: CARDS, pool: POOL, cups: FAIR };
/** How many there are in each */
export const RUNGS = 5;
/** One from each game, and the Robot: Mini Golf has nobody to beat, but a tie there has its parade too */
export const PARTY: readonly Character[] = [FIRST[0], RACE[2], SEA[4], COURT[4], FIRST[4]];
