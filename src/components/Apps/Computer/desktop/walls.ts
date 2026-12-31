// Bricks' walls, one to a level, then round again. A plain one is of big
// bricks. A maze is of small ones, among steel that never breaks: the ball has
// to be got in through a gap, and then clears it from the inside by itself
// (Alex, 2026-12-31). Pure.
import type { Ink } from './pen';

/** A letter is a brick's colour, # one of silver that takes two hits, = steel, * a brick with another ball in it, . a gap */
export const BRICK_INKS: Record<string, Ink> = { r: 'red', o: 'orange', y: 'yellow', l: 'lime', s: 'sky', p: 'pink', v: 'purple', '#': 'silver', '=': 'slate', '*': 'white' };
/** How its bricks lie, how big a ball is there, and how many of the bricks drop a prize */
export interface Grid { columns: number; top: number; w: number; h: number; ball: number; luck: number }
export const WALL: Grid = { columns: 10, top: 16, w: 20, h: 9, ball: 5, luck: 0.14 };
export const MAZE: Grid = { columns: 25, top: 12, w: 8, h: 6, ball: 4, luck: 0.03 };

/** The writing goes under them, so seven rows of big bricks at most, and twelve of small ones */
export const WALLS = [
  ['rrrrrrrrrr', 'oooooooooo', 'yyyyyyyyyy', 'llllllllll', 'ssssssssss'],
  // A pyramid
  ['....rr....', '...oooo...', '..yyyyyy..', '.llllllll.', 'ssssssssss'],
  // A checkerboard
  ['r.r.r.r.r.', '.o.o.o.o.o', 'y.y.y.y.y.', '.l.l.l.l.l', 's.s.s.s.s.', '.p.p.p.p.p'],
  // Maze: a shelf, with a way up at either end
  [
    '.........................',
    '.........................',
    '.........................',
    '....rrrrrrrrrrrrrrrrr....',
    '....rrrr*rrrrrrr*rrrr....',
    '....ooooooooooooooooo....',
    '....yy*yyyyyyyyyyy*yy....',
    '....yyyyyyyyyyyyyyyyy....',
    '....lllll*lllll*lllll....',
    '....lllllllllllllllll....',
    '....=================....',
    '.........................'
  ],
  // Stripes, with a way in
  ['rrrrrrrrrr', '..........', 'yyyy..yyyy', '..........', 'ssssssssss', '..........', '####..####'],
  // Maze: a vault, with its door in the floor
  [
    '=========================',
    '=.......................=',
    '=.......................=',
    '=.pppppppp.....pppppppp.=',
    '=.p*pppppp.....pppppp*p.=',
    '=.vvv*vvvv.....vvvv*vvv.=',
    '=.vvvvvvvv.....vvvvvvvv.=',
    '=.ssssssss.....ssssssss.=',
    '=.sssssss*.....*sssssss.=',
    '=.ssssssss.....ssssssss.=',
    '==========.....==========',
    '.........................'
  ],
  // A heart
  ['.rr....rr.', 'rppr..rppr', 'rppprrpppr', 'rppppppppr', '.rppppppr.', '..rppppr..', '....rr....'],
  // Maze: round the bottom shelf, and up through the floor over it
  [
    '.........................',
    '.........................',
    '..rrrrrrrr*rrrrrr*rrrrr..',
    '..rrrrrrrrrrrrrrrrrrrrr..',
    '..oo*ooooooo*ooooooo*oo..',
    '========.........========',
    '.........................',
    '.sssssssss.....sssssssss.',
    '.ssss*ssss.....ssss*ssss.',
    '.vvvvvvvvv.....vvvvvvvvv.',
    '.........................',
    '......=============......'
  ],
  // A castle
  ['#.##..##.#', '##########', 'oooooooooo', 'oo.oooo.oo', 'yyyy..yyyy', 'yyyy..yyyy'],
  // Maze: four rooms, each with a door
  [
    '.=====================...',
    '.=.........=.........=...',
    '.=.lllllll...lllllll.=...',
    '.=.lll*lll...lll*lll.=...',
    '.=.lllllll.=.lllllll.=...',
    '.=.........=.........=...',
    '.====...=======...====...',
    '.=.........=.........=...',
    '.=.ooooooo...ooooooo.=...',
    '.=.ooo*ooo...ooo*ooo.=...',
    '.=.........=.........=...',
    '.====...=======...====...'
  ],
  // Something from space
  ['..l....l..', '...l..l...', '..llllll..', '.ll#ll#ll.', 'llllllllll', 'l.llllll.l', '..ll..ll..'],
  // Maze: steel pegs to bounce about between
  [
    '.........................',
    'rr=rrr=rrr=rrr=rrr=rrr=rr',
    'ooo*ooooooooooooooooo*ooo',
    'oooo=ooo=ooo=ooo=ooo=oooo',
    'yyyyyy*yyyyyyyyyyy*yyyyyy',
    'yy=yyy=yyy=yyy=yyy=yyy=yy',
    'llll*lllllll*lllllll*llll',
    'llll=lll=lll=lll=lll=llll',
    'sssssssssssssssssssssssss',
    'ss=sss=sss=sss=sss=sss=ss',
    '.........................',
    '.........................'
  ]
];
export const wallOf = (level: number) => WALLS[(level - 1) % WALLS.length];
export const isMaze = (level: number) => wallOf(level)[0].length === MAZE.columns;
export const gridOf = (level: number) => (isMaze(level) ? MAZE : WALL);
/** The hits each brick takes, row by row from the top: 0 for a gap, and no end of them for steel */
export const freshWall = (level: number) => [...wallOf(level).join('')].map(c => (c === '.' ? 0 : c === '#' ? 2 : c === '=' ? Infinity : 1));
