// The songs most people know, for the piano's stand, the best known first.
// Each was written long enough ago to be everyone's, and every melody was
// checked against a published score (the system-map skill, computer-room.md).
// They are in ABC, which abc.ts reads, in keys the letters can reach.
import { readTune, type Tune } from './abc';
import { PIECES, type Piece } from './pieces';

interface Song extends Tune {
  id: string;
  by: string;
  /** Other names it might be looked for by */
  also?: string;
}

const SONGS: Song[] = [
  { id: 'birthday', name: 'Happy Birthday', by: 'Patty and Mildred Hill, 1893', type: 'waltz', key: 'G',
    abc: 'D>D|E2D2G2|F4D>D|E2D2A2|G4D>D|d2B2G2|F2E2c>c|B2G2A2|G4|]' },
  { id: 'elise', name: 'Für Elise (opening)', by: 'Ludwig van Beethoven, 1810', type: '', key: 'Am', also: 'fur elise bagatelle',
    abc: '[M:3/8][L:1/16]e^d|e^deB=dc|A2zCEA|B2zE^GB|c2zEe^d|e^deB=dc|A2zCEA|B2zEcB|A4|]' },
  { id: 'jingle', name: 'Jingle Bells', by: 'James Lord Pierpont, 1857', type: 'reel', key: 'G', also: 'christmas',
    abc: 'B2B2B4|B2B2B4|B2d2G3A|B6z2|c2c2c3c|c2B2B2BB|B2A2A2B2|A4d4|B2B2B4|B2B2B4|B2d2G3A|B6z2|c2c2c3c|c2B2B2BB|d2d2c2A2|G6z2|]' },
  { id: 'korobeiniki', name: 'Korobeiniki (the Tetris Song)', by: 'Russian folk song, 1861', type: 'reel', key: 'Am', also: 'theme korobushka',
    abc: 'E3^GB2^GE|A3ce2dc|B3cd2e2|c2A2A4|:f3ga2gf|e3fe2dc|B3cd2e2|c2A2A4:|' },
  { id: 'greensleeves', name: 'Greensleeves', by: 'English, 1580', type: 'jig', key: 'Am', also: 'what child is this christmas',
    abc: 'A|c2de>fe|d2BG>AB|c2AA>^GA|B2^GE2A|c2de>fe|d2BG>AB|c>BA^G>^F^G|A2AA3||g3g>^fe|d2BG>AB|c2AA>^GA|B2^GE3|g3g>^fe|d2BG>AB|c2A^G>^F^G|A3A3|]' },
  { id: 'canon', name: 'Canon in D (opening)', by: 'Johann Pachelbel, about 1690', type: 'reel', key: 'D', also: 'wedding',
    abc: 'f2e2d2c2|B2A2B2c2|d2c2B2A2|G2F2G2E2|DFAGFDFE|DB,DAGBAG|F8|]' },
  { id: 'amazing', name: 'Amazing Grace', by: 'American hymn, 1829', type: 'waltz', key: 'G',
    abc: 'D2|G4BG|B4A2|G4E2|D4D2|G4BG|B4A2|d4B2|d3BdB|G4D2|E3GGE|D4D2|G4BG|B4A2|G6|]' },
  { id: 'swan', name: 'Swan Lake (theme)', by: 'Pyotr Tchaikovsky, 1876', type: 'reel', key: 'Am',
    abc: 'e4ABcd|e3ce3c|e3AcAFc|A4-AdcB|e4ABcd|e3ce3c|e3AcAFc|A6z2|]' },
  { id: 'entertainer', name: 'The Entertainer (first tune)', by: 'Scott Joplin, 1902', type: 'polka', key: 'C', also: 'ragtime the sting',
    abc: '[L:1/16]D^D|Ec2Ec2Ec-|c4-ccd^d|ecde-eBd2|c4-c2D^D|Ec2Ec2Ec-|c4-c2AG|^FAce-edcA|d4-d2D^D|Ec2Ec2Ec-|c4-ccd^d|ecde-eBd2|c4-c2cd|ecde-ecdc|ecde-ecdc|ecde-eBd2|c4-c2z2|]' },
  { id: 'syne', name: 'Auld Lang Syne', by: 'Scottish, 1799', type: 'reel', key: 'F', also: 'new year',
    abc: 'C2|F3FF2A2|G3FG2A2|F3FA2c2|d6d2|c3AA2F2|G3FG2A2|F3DD2C2|F6d2|c3AA2F2|G3FG2d2|c3AA2c2|d6d2|c3AA2F2|G3FG2A2|F3DD2C2|F6|]' },
  { id: 'king', name: 'In the Hall of the Mountain King', by: 'Edvard Grieg, 1875', type: 'reel', key: 'Am', also: 'peer gynt',
    abc: 'A,B,CDECE2|^DB,D2=D^A,D2|A,B,CDECEA|GECEG4||E^F^GAB^GB2|c^Gc2B^GB2|E^F^GAB^GB2|c^Gc2B2z2|]' },
  { id: 'silent', name: 'Silent Night', by: 'Franz Xaver Gruber, 1818', type: 'jig', key: 'C', also: 'christmas stille nacht',
    abc: 'G>AGE2z|G>AGE2z|d>^cdB2z|c>BcG2z|A2Ac>BA|G>AGE2z|A2Ac>BA|G>AGE2z|B>BBd>cB|c3e2z|c>GEG>FD|C3-C2z|]' },
  { id: 'lullaby', name: 'Brahms’s Lullaby', by: 'Johannes Brahms, 1868', type: 'waltz', key: 'C', also: 'brahms lullaby cradle song wiegenlied',
    abc: 'EE|G3EE2|G2z2EG|c2B3A|A2G2DE|F2D2DE|F2z2DF|BAG2B2|c2z2CC|c4AF|G4EC|F2G2A2|G4CC|c4AF|G4EC|F2E2D2|C4|]' },
  { id: 'saints', name: 'When the Saints Go Marching In', by: 'American hymn', type: 'polka', key: 'C',
    abc: 'zCEF|G4|zCEF|G4|zCEF|G2E2|C2E2|D4|zEED|C4|E2G2|GF3|z2EF|G2E2|C2D2|C4|]' },
  { id: 'danny', name: 'Danny Boy (Londonderry Air)', by: 'Irish, 1855', type: 'reel', key: 'C',
    abc: 'B,CD|E3DEAGE|DCA,2zCEF|G3AGECE|D4zB,CD|E3DEAGE|DCA,^G,A,B,CD|E3FEDCD|C4zGAB|c3BBAGE|GEC2zGAB|c3BBAGE|D4zGGG|e3ddcAc|GEC2zB,CD|EAGEDCA,B,|C6|]' },
  { id: 'minuet', name: 'Minuet in G (first half)', by: 'Christian Petzold, 1725', type: 'waltz', key: 'G', also: 'bach',
    abc: 'd2GABc|d2G2G2|e2cdef|g2G2G2|c2dcBA|B2cBAG|F2GABG|A6|]' },
  { id: 'sailor', name: 'Drunken Sailor', by: 'Sea shanty', type: 'polka', key: 'Ddor', also: 'what shall we do with the',
    abc: '[L:1/16]A2AAA2AA|A2D2F2A2|G2GGG2GG|G2C2E2G2|A2AAA2AA|A2B2c2d2|c2A2G2E2|D4D4|A4A3A|A2D2F2A2|G4G3G|G2C2E2G2|A4A3A|A2B2c2d2|c2A2G2E2|D4D4|]' },
  { id: 'jacques', name: 'Frère Jacques', by: 'French nursery rhyme', type: 'reel', key: 'F', also: 'frere brother john are you sleeping',
    abc: 'F2G2A2F2|F2G2A2F2|A2B2c4|A2B2c4|cdcBA2F2|cdcBA2F2|F2C2F4|F2C2F4|]' },
  { id: 'world', name: 'Joy to the World', by: 'Lowell Mason, 1839', type: 'polka', key: 'C', also: 'christmas',
    abc: 'c2B>A|G3F|E2D2|C3G|A3A|B3B|c4-|c3c|cBAG|G>FEc|cBAG|G>FEE|EEEE/F/|G3F/E/|DDDD/E/|F3E/D/|Ec2A|G>FEF|E2D2|C4|]' }
];

/** Everything built in, ready to put up */
const BOTH_HANDS = Object.fromEntries(PIECES.map(p => [p.id, p])), READ = SONGS.map(song => readTune(song.id, song)!);
export const KNOWN: Piece[] = [READ[0], BOTH_HANDS.joy, READ[1], BOTH_HANDS.twinkle, ...READ.slice(2, 8), BOTH_HANDS.gymnopedie, ...READ.slice(8)];

const plain = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f’']/g, '').toLowerCase();
/** Whether every one of these words is somewhere in a text, accents or not */
export const hasWords = (words: string, text: string) => {
  const all = plain(text);
  return plain(words).split(/\s+/).every(word => all.includes(word));
};
/** Those with the words in their name, or whose it is, or another name they go by */
export const knownFor = (words: string): Piece[] => KNOWN.filter(({ id, title, by }) => hasWords(words, `${title} ${by} ${SONGS.find(s => s.id === id)?.also ?? ''}`));
