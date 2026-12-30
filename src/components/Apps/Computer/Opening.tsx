// What there is to look at while the 3D part loads and the room is built: a
// small computer whose screen draws the room, and someone from its games on top
// of the progress bar (Alex, 2026-12-30). Building the room holds the page up
// for a moment, so everything moves by `transform` and `opacity` in
// Opening.css, which the browser goes on with by itself: nothing here is timed
// by JavaScript.
import { useState, type CSSProperties, type ReactNode } from 'react';
import { CASTS, type Character } from './desktop/cast';
import type { Ink } from './desktop/pen';
import { SCREEN_COLOURS, type CaseColourId } from './palette';
import './Opening.css';

type Fill = Ink | 'case';
/** An ink, and where it goes, in dots */
type Dab = readonly [Fill, number, number, number, number];

/** A box with a black edge */
const box = (x: number, y: number, w: number, h: number, ink: Fill): Dab[] => [['black', x, y, w, h], [ink, x + 1, y + 1, w - 2, h - 2]];
/** One with its corners cut */
const round = (x: number, y: number, w: number, h: number, ink: Fill): Dab[] => [
  ['black', x + 2, y, w - 4, h], ['black', x + 1, y + 1, w - 2, h - 2], ['black', x, y + 2, w, h - 4],
  [ink, x + 2, y + 1, w - 4, h - 2], [ink, x + 1, y + 2, w - 2, h - 4]
];

const MACHINE = { w: 84, h: 70 }, PICTURE = { x: 14, y: 10, w: 56, h: 40 };
const CASE: Dab[] = [
  ...round(18, 63, 48, 7, 'case'), ...round(0, 0, 84, 66, 'case'), ...round(4, 3, 76, 61, 'white'),
  ['mist', 6, 53, 72, 1], ['silver', 11, 7, 62, 46], ['black', 12, 8, 60, 44],
  ...round(8, 55, 13, 7, 'case'), ...round(63, 55, 13, 7, 'case'),
  ['black', 30, 57, 24, 1], ['silver', 30, 58, 24, 2], ['lime', 57, 57, 2, 2]
];
/** The room as it is from the desk, roughly, in the order it is drawn */
const ROOM: Dab[][] = [
  [['mist', 0, 0, 56, 27], ['orange', 0, 28, 56, 12], ['brown', 0, 34, 56, 1], ['black', 0, 27, 56, 1]],
  [...box(13, 1, 30, 21, 'white'), ...box(15, 3, 26, 17, 'sky'), ['yellow', 34, 5, 4, 4], ['lime', 16, 14, 24, 5], ['green', 16, 16, 11, 3], ['green', 19, 14, 6, 2], ['black', 27, 4, 2, 15]],
  [...box(45, 1, 3, 7, 'red'), ...box(47, 2, 4, 6, 'purple'), ...box(50, 1, 3, 7, 'teal'), ...box(44, 7, 12, 3, 'brown')],
  [...box(2, 13, 4, 11, 'green'), ...box(9, 11, 4, 13, 'green'), ...box(5, 7, 5, 17, 'lime'), ...box(3, 22, 9, 8, 'orange')],
  [['black', 49, 18, 1, 10], ...box(45, 13, 9, 6, 'yellow'), ...box(46, 27, 7, 3, 'yellow')],
  [...box(24, 26, 9, 4, 'teal'), ...round(18, 11, 21, 17, 'teal'), ...box(21, 13, 15, 11, 'white'), ...box(22, 14, 13, 9, 'blue'), ['sky', 24, 16, 4, 1], ...box(17, 31, 20, 5, 'white'), ['slate', 19, 33, 16, 1], ...box(40, 31, 5, 4, 'white')]
];

/** What it says it is doing, each with a small picture that turns up as it does */
const JOBS: { said: string; rows: readonly string[]; key: Record<string, Ink> }[] = [
  { said: 'Plugging in the mouse…', key: { k: 'black', w: 'white', t: 'teal' }, rows: ['....k....', '....k....', '..kkkkk..', '.kwwkwwk.', '.kwwkwwk.', '.ktttttk.', '.ktttttk.', '.ktttttk.', '..kkkkk..'] },
  { said: 'Watering the plants…', key: { k: 'black', g: 'green', l: 'lime', o: 'orange' }, rows: ['.kk...kk.', 'kllk.kggk', 'klllkgggk', '.kllkggk.', '..kkgkk..', '.kkkkkkk.', '.koooook.', '..koook..', '..kkkkk..'] },
  { said: 'Tuning the piano…', key: { k: 'black', w: 'white' }, rows: ['kkkkkkkkk', 'kwkkwkkwk', 'kwkkwkkwk', 'kwkkwkkwk', 'kwkkwkkwk', 'kwwkwkwwk', 'kwwkwkwwk', 'kwwkwkwwk', 'kkkkkkkkk'] },
  { said: 'Setting out the chess pieces…', key: { k: 'black', w: 'white' }, rows: ['...kkk...', '..kwwwk..', '..kwwwk..', '...kwk...', '..kwwwk..', '...kwk...', '..kwwwk..', '.kwwwwwk.', '.kkkkkkk.'] }
];
const CLOCK = { key: { k: 'black', r: 'red', w: 'white' } as Record<string, Ink>, rows: ['.kk...kk.', 'krrkkkrrk', 'kkwwkwwkk', '.kwwkwwk.', '.kwwkkwk.', '.kwwwwwk.', '.kkwwwkk.', '.kkkkkkk.', '.k.....k.'] };
/** What whoever is on the bar gets up to: Opening.css has each one's moves */
const ACTS = ['hop', 'sway', 'spin', 'flip', 'shuffle', 'boogie'] as const;

const paint = (ink: Fill, colour: CaseColourId) => (ink === 'case' ? `var(--computer-${colour})` : SCREEN_COLOURS[ink]);
/** Dots as shapes, a square of the page to each */
const Dots = ({ w, h, children }: { w: number; h: number; children: ReactNode }) => (
  <svg className="computer-opening-dots" style={{ '--w': w, '--h': h } as CSSProperties} viewBox={`0 0 ${w} ${h}`} shapeRendering="crispEdges">{children}</svg>
);
const Dabs = ({ dabs, colour = 'teal' }: { dabs: readonly Dab[]; colour?: CaseColourId }) => dabs.map(([ink, x, y, width, height], i) => <rect key={i} {...{ x, y, width, height }} fill={paint(ink, colour)} />);
const Sprite = ({ rows, inks }: { rows: readonly string[]; inks: Record<string, Ink> }) => (
  <Dots w={rows[0].length} h={rows.length}>
    <Dabs dabs={rows.flatMap((row, y) => [...row.matchAll(/([^.])\1*/g)].map((run): Dab => [inks[run[1]], run.index, y, run[0].length, 1]))} />
  </Dots>
);
/** Lets its picture in from the left, at its turn */
const Wipe = ({ turn, children }: { turn: number; children: ReactNode }) => (
  <div className="computer-opening-wipe" style={{ '--turn': turn } as CSSProperties}><div>{children}</div></div>
);

const shuffled = <T,>(list: readonly T[]) => list.map(item => ({ item, at: Math.random() })).sort((a, b) => a.at - b.at).map(({ item }) => item);
/** Somebody else each time, up to something else, with the jobs in another order: a quick visit sees only the first */
const cast = () => {
  const everyone: Character[] = Object.values(CASTS).flat(), who = everyone[Math.floor(Math.random() * everyone.length)];
  return { who, act: ACTS[Math.floor(Math.random() * ACTS.length)], jobs: shuffled([...JOBS, { said: `Waking up the ${who.name}…`, ...CLOCK }]) };
};

/** `closing`: the room is ready behind it, and it goes like the picture on an old television */
const Opening = ({ colour, closing }: { colour: CaseColourId; closing: boolean }) => {
  const [{ who, act, jobs }] = useState(cast);
  return (
    <div className="computer-opening" data-closing={closing || undefined}>
      <span className="computer-opening-status" role="status">{closing ? '' : 'Loading the computer'}</span>
      <div className="computer-opening-art" aria-hidden="true">
        <div className="computer-opening-machine">
          <Dots w={MACHINE.w} h={MACHINE.h}><Dabs dabs={CASE} colour={colour} /></Dots>
          <div className="computer-opening-picture" style={{ '--x': PICTURE.x, '--y': PICTURE.y, '--w': PICTURE.w, '--h': PICTURE.h } as CSSProperties}>
            {/* Its lines first, as on a blueprint, and then its colours */}
            {ROOM.map((dabs, i) => (
              <Wipe key={`line${i}`} turn={i}>
                <Dots w={PICTURE.w} h={PICTURE.h}><Dabs dabs={dabs.map(([ink, ...at]): Dab => [ink === 'black' ? 'white' : 'blue', ...at])} /></Dots>
              </Wipe>
            ))}
            {ROOM.map((dabs, i) => (
              <Wipe key={`ink${i}`} turn={ROOM.length + 1 + i}>
                <Dots w={PICTURE.w} h={PICTURE.h}><Dabs dabs={dabs} /></Dots>
              </Wipe>
            ))}
          </div>
        </div>
        <div className="computer-opening-stage">
          <div className="computer-opening-walk">
            <div className={`computer-opening-who computer-opening-${act}`}><Sprite rows={who.rows} inks={who.key} /></div>
          </div>
          <div className="computer-opening-bar"><div className="computer-opening-fill"><div className="computer-opening-rest" /></div></div>
        </div>
        <div className="computer-opening-lines">
          {jobs.map(({ said }, i) => <p key={said} style={{ '--turn': i } as CSSProperties}>{said}</p>)}
        </div>
        <div className="computer-opening-jobs">
          {jobs.map(({ said, rows, key }, i) => <div key={said} style={{ '--turn': i } as CSSProperties}><Sprite rows={rows} inks={key} /></div>)}
        </div>
      </div>
      <div className="computer-opening-beam" />
    </div>
  );
};

export default Opening;
