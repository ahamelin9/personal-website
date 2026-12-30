// What there is to watch while the 3D part loads and the room is built: a
// small computer whose screen draws the room, and someone from its games on top
// of the progress bar, up to something of their own (antics.ts), who does a
// trick when poked (Alex, 2026-12-30). Building the room holds the page up at
// times, so everything moves by `transform` and `opacity`, in Opening.css or
// handed to the browser once at the start, which it goes on with by itself.
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { ANTICS, INKS, type Antic, type Frame, type Rows } from './antics';
import { CASTS, type Character } from './desktop/cast';
import { DISK_KEY } from './desktop/program';
import type { Note } from './desktop/sounds';
import type { Ink } from './desktop/pen';
import { SCREEN_COLOURS, type CaseColourId } from './palette';
import type { Speaker } from './speaker';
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
const JOBS: { said: string; rows: Rows }[] = [
  { said: 'Plugging in the mouse…', rows: ['....k....', '....k....', '..kkkkk..', '.kwwkwwk.', '.kwwkwwk.', '.ktttttk.', '.ktttttk.', '.ktttttk.', '..kkkkk..'] },
  { said: 'Watering the plants…', rows: ['.kk...kk.', 'kllk.kggk', 'klllkgggk', '.kllkggk.', '..kkgkk..', '.kkkkkkk.', '.koooook.', '..koook..', '..kkkkk..'] },
  { said: 'Tuning the piano…', rows: ['kkkkkkkkk', 'kwkkwkkwk', 'kwkkwkkwk', 'kwkkwkkwk', 'kwkkwkkwk', 'kwwkwkwwk', 'kwwkwkwwk', 'kwwkwkwwk', 'kkkkkkkkk'] },
  { said: 'Setting out the chess pieces…', rows: ['...kkk...', '..kwwwk..', '..kwwwk..', '...kwk...', '..kwwwk..', '...kwk...', '..kwwwk..', '.kwwwwwk.', '.kkkkkkk.'] },
  { said: 'Shelving the books…', rows: ['.........', 'kkk..kkk.', 'krkkkkuk.', 'krkgkkuk.', 'kykgkkuk.', 'krkgkkyk.', 'krkgkkuk.', 'krkgkkuk.', 'kkkkkkkk.'] },
  { said: 'Lighting the lamp…', rows: ['..kkkkk..', '.kyyyyyk.', '.kyywyyk.', 'kyyyyyyyk', 'kkkkkkkkk', '....k....', '....k....', '..kkkkk..', '..kkkkk..'] },
  { said: 'Finding the floppy disks…', rows: ['kkkkkkkkk', 'kukiiikuk', 'kukikikuk', 'kukiiikuk', 'kuuuuuuuk', 'kuwwwwwuk', 'kuwmmmwuk', 'kuwwwwwuk', 'kkkkkkkkk'] }
];
const HAND: Rows = ['...kk....', '..kwwk...', '..kwwk...', '..kwwkkk.', 'kkkwwkwwk', 'kwkwwwwwk', 'kwwwwwwwk', '.kwwwwwk.', '..kkkkk..'];

const paint = (ink: Fill, colour: CaseColourId) => (ink === 'case' ? `var(--computer-${colour})` : SCREEN_COLOURS[ink]);
/** Dots as shapes, a square of the page to each */
const Dots = ({ w, h, children }: { w: number; h: number; children: ReactNode }) => (
  <svg className="computer-opening-dots" style={{ '--w': w, '--h': h } as CSSProperties} viewBox={`0 0 ${w} ${h}`} shapeRendering="crispEdges">{children}</svg>
);
const Dabs = ({ dabs, colour = 'teal' }: { dabs: readonly Dab[]; colour?: CaseColourId }) => dabs.map(([ink, x, y, width, height], i) => <rect key={i} {...{ x, y, width, height }} fill={paint(ink, colour)} />);
const Sprite = ({ rows, inks = INKS }: { rows: Rows; inks?: Record<string, Ink> }) => (
  <Dots w={rows[0].length} h={rows.length}>
    <Dabs dabs={rows.flatMap((row, y) => [...row.matchAll(/([^.])\1*/g)].map((run): Dab => [inks[run[1]], run.index, y, run[0].length, 1]))} />
  </Dots>
);
/** Lets its picture in from the left, at its turn */
const Wipe = ({ turn, children }: { turn: number; children: ReactNode }) => (
  <div className="computer-opening-wipe" style={{ '--turn': turn } as CSSProperties}><div>{children}</div></div>
);

const shuffled = <T,>(list: readonly T[]) => list.map(item => ({ item, at: Math.random() })).sort((a, b) => a.at - b.at).map(({ item }) => item);
const SEEN = 'computer-opening-v1', JOBS_SHOWN = 3;
/** Who has been on the bar since everyone last had a turn */
const seen = (): string[] => {
  try {
    const list: unknown = JSON.parse(localStorage.getItem(SEEN) ?? '[]');
    return Array.isArray(list) ? list.filter(name => typeof name === 'string') : [];
  } catch {
    return [];
  }
};
/** Nobody comes round again until everyone has been, and the jobs are others too */
const cast = () => {
  const everyone: Character[] = Object.values(CASTS).flat(), been = seen(), left = everyone.filter(one => !been.includes(one.name));
  const who = shuffled(left.length ? left : everyone.filter(one => one.name !== been.at(-1)))[0], act = ANTICS[who.name];
  const [first, ...jobs] = shuffled(JOBS).slice(0, JOBS_SHOWN);
  return { who, act, been: left.length ? [...been, who.name] : [who.name], jobs: [{ said: act.said, rows: act.icon }, first, { said: `Psst… poke the ${who.name}!`, rows: HAND }, ...jobs] };
};

/** `dot`: how many pixels one is */
const keyframes = (frames: readonly Frame[], dot: number, even = false): Keyframe[] => frames.map(([offset, x = 0, y = 0, turn = 0, wide = 1, tall = 1, shown = 1]) => ({
  offset, opacity: shown, transform: `translate(${x * dot}px, ${y * dot}px) rotate(${turn}deg) scale(${wide}, ${tall})`, easing: even ? 'linear' : 'ease-in-out'
}));
const REST = 'translate(0px, 0px) rotate(0deg) scale(1, 1)', BURST = 6;
/** Out in a fan, some further than others, and down */
const flung = (i: number): Frame[] => {
  const angle = ((i + 0.5) / BURST) * Math.PI, far = i % 2 ? 30 : 21, x = Math.cos(angle) * far, y = -Math.sin(angle) * far;
  return [[0, 0, 0, 0, 0.4, 0.4, 0], [0.1, x * 0.2, y * 0.3, 0, 1, 1, 1], [0.5, x * 0.8, y, x * 5], [0.8, x * 1.1, y * 0.6, x * 9, 1, 1, 1], [1, x * 1.2, y * 0.1, x * 11, 0.8, 0.8, 0]];
};
const LESS_MOTION = '(prefers-reduced-motion: reduce)';

/** Whether the computer's sound was turned off, last time: its disk isn't read yet */
const isMuted = () => {
  try {
    return (JSON.parse(localStorage.getItem(DISK_KEY) ?? '{}') as { muted?: unknown } | null)?.muted === true;
  } catch {
    return false;
  }
};
/** A speaker of its own, as the room's isn't there yet. `wake` it once the finger has lifted: a browser allows no sound before */
const useSpeaker = () => {
  const speaker = useRef<Speaker>(undefined);
  useEffect(() => {
    let closed = false;
    if (!isMuted()) import('./speaker').then(({ createSpeaker }) => { if (!closed) speaker.current = createSpeaker(); }, () => {});
    return () => {
      closed = true;
      const made = speaker.current;
      speaker.current = undefined;
      // The end of a trick may still be sounding
      if (made) setTimeout(made.dispose, 1500);
    };
  }, []);
  return speaker;
};

/** Whoever is on the bar, and what they brought. `pokes`: how many times they have been */
const Performer = ({ who, act, pokes, play }: { who: Character; act: Antic; pokes: number; play: (notes: readonly Note[]) => void }) => {
  const stage = useRef<HTMLDivElement>(null), trick = useRef<Animation[]>([]);
  /** What moves all the time is on `data-part`, inside what a trick moves */
  const find = (name: string) => stage.current!.querySelector<HTMLElement>(name);
  const size = () => parseFloat(getComputedStyle(stage.current!).getPropertyValue('--computer-dot')) || 2;

  useLayoutEffect(() => {
    if (window.matchMedia(LESS_MOTION).matches) return;
    const dot = size(), going = [find('[data-arrives]')!.animate(keyframes(act.arrives.frames, dot, act.arrives.even), act.arrives.ms)];
    for (const { name, move } of act.parts) {
      if (move) going.push(find(`[data-part="${name}"]`)!.animate(keyframes(move.frames, dot, move.even), { duration: move.ms, iterations: Infinity, iterationStart: move.from ?? 0 }));
    }
    return () => going.forEach(one => one.cancel());
  }, [act]);

  useEffect(() => {
    // One at a time: a poke in the middle of a trick is part of the fun, not another trick
    if (!pokes || trick.current.some(one => one.playState === 'running') || window.matchMedia(LESS_MOTION).matches) return;
    const dot = size(), { ms, moves, sound } = act.trick;
    play(sound);
    trick.current = [
      ...Object.entries(moves).map(([name, frames]) => find(name === 'all' ? '[data-all]' : `[data-trick="${name}"]`)!.animate(keyframes(frames, dot), ms)),
      // What it was doing gives way, from wherever that had got to, and is come back to: a trick is written from where things are at rest
      ...Object.keys(moves).filter(name => name !== 'all').map(name => find(`[data-part="${name}"]`)!.animate([0.12, 0.88].map(offset => ({ offset, transform: REST })), ms)),
      ...[...stage.current!.querySelectorAll('[data-flung]')].map((one, i) => one.animate(keyframes(flung(i), dot), { duration: ms * 0.8, easing: 'ease-out' }))
    ];
  }, [pokes, act, play]);

  return (
    <div ref={stage} className="computer-opening-who">
      <div data-all>
        <div data-arrives>
          {act.parts.map(({ name, art, x, y, window: wide, dips, flip, hidden, about }) => (
            <div key={name} className="computer-opening-part" data-window={wide && true} data-dips={dips} data-flip={flip} style={{ '--x': x, '--y': y, '--wide': wide } as CSSProperties}>
              <div data-trick={name} style={{ transformOrigin: about }} data-hidden={hidden}>
                <div data-part={name} style={{ transformOrigin: about }}>
                  {art ? <Sprite rows={art} /> : <Sprite rows={who.rows} inks={who.key} />}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
      {act.trick.burst && Array.from({ length: BURST }, (_, i) => <div key={i} className="computer-opening-flung" data-flung><Sprite rows={act.trick.burst!} /></div>)}
    </div>
  );
};

/** `closing`: the room is ready behind it, and it goes like the picture on an old television */
const Opening = ({ colour, closing }: { colour: CaseColourId; closing: boolean }) => {
  const [{ who, act, been, jobs }] = useState(cast), [pokes, setPokes] = useState(0);
  const speaker = useSpeaker(), play = useCallback((notes: readonly Note[]) => speaker.current?.play(notes), [speaker]);
  useEffect(() => {
    try {
      localStorage.setItem(SEEN, JSON.stringify(been));
    } catch { /* Then it is anybody's turn */ }
  }, [been]);
  return (
    // Anywhere will do: they are small, and don't keep still
    <div className="computer-opening" data-closing={closing || undefined} onPointerDown={() => setPokes(pokes + 1)} onClick={() => speaker.current?.wake()}>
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
            <Performer who={who} act={act} pokes={pokes} play={play} />
          </div>
          <div className="computer-opening-bar"><div className="computer-opening-fill"><div className="computer-opening-rest" /></div></div>
        </div>
        <div className="computer-opening-lines">
          {jobs.map(({ said }, i) => <p key={said} style={{ '--turn': i } as CSSProperties}>{said}</p>)}
        </div>
        <div className="computer-opening-jobs">
          {jobs.map(({ said, rows }, i) => <div key={said} style={{ '--turn': i } as CSSProperties}><Sprite rows={rows} /></div>)}
        </div>
      </div>
      <div className="computer-opening-beam" />
    </div>
  );
};

export default Opening;
