// React
import React, { useEffect, useMemo, useRef, useState } from 'react';
// Context
import { deleteSheet, loadSheet, pictureProblem, saveSheet, shrinkPicture } from '../../../contexts/desktopPicture';
import { readStored, writeStored } from '../../../contexts/storage';
// The music
import { drawRow, fitScore, rowOf } from './score';
import { PIECES, follow, stepsOf } from './pieces';
import { KNOWN } from './songs';
import { readTune } from './abc';
import { keepTune, keptTunes, type KeptTune } from './folkTunes';
import TuneSearch from './TuneSearch';
import type { ComputerScene } from './scene';

const CHOICE = 'computer-music-v1', LETTERS = 'computer-letters-v1', OWN = 'own';
const idOf = (tune: KeptTune) => `tune-${tune.id}`;
/** What is on the stand, and what the visitor's own is called */
interface Choice { id: string; name: string }
const readChoice = (): Choice => {
  try {
    const kept: unknown = JSON.parse(readStored(CHOICE) ?? '');
    if (kept && typeof kept === 'object' && 'id' in kept && typeof kept.id === 'string') return { id: kept.id, name: 'name' in kept && typeof kept.name === 'string' ? kept.name.slice(0, 80) : '' };
  } catch {
    // Nothing kept yet, or not by this
  }
  return { id: PIECES[0].id, name: '' };
};

/**
 * The sheet music over the piano's keys. It follows along as the piece is
 * played. A visitor can find a song for it, or put up a picture of their
 * own, which stays in their browser. Loaded when someone first goes over to the piano.
 */
const SheetMusic: React.FC<{ scene: ComputerScene; sideways: boolean }> = ({ scene, sideways }) => {
  const [choice, setChoice] = useState(readChoice);
  const [own, setOwn] = useState<string>();
  const [tunes, setTunes] = useState(keptTunes);
  /** Looking for a tune, and whether to turn sideways again after: a phone's keyboard only comes up upright */
  const [search, setSearch] = useState<{ sideways: boolean }>();
  const [problem, setProblem] = useState('');
  /** Each note's letter under it, for anyone who doesn't read music */
  const [letters, setLetters] = useState(() => readStored(LETTERS) !== 'off');
  const [size, setSize] = useState({ width: 0, height: 0 });
  const rootRef = useRef<HTMLDivElement>(null);
  const paperRef = useRef<HTMLDivElement>(null), canvasRef = useRef<HTMLCanvasElement>(null), fileRef = useRef<HTMLInputElement>(null);
  const showsOwn = choice.id === OWN && !!own, ownName = choice.name || 'My picture';
  const piece = useMemo(() => {
    const tune = tunes.find(t => idOf(t) === choice.id);
    return (tune ? readTune(choice.id, tune) : KNOWN.find(p => p.id === choice.id)) ?? PIECES[0];
  }, [choice.id, tunes]);
  const steps = useMemo(() => stepsOf(piece), [piece]);
  /** What to play next, and the first bar in view */
  const [place, setPlace] = useState({ next: 0, from: 0 });

  const choose = (next: Choice) => {
    setChoice(next);
    setPlace({ next: 0, from: 0 });
    writeStored(CHOICE, JSON.stringify(next));
  };

  // Their own picture, from last time
  useEffect(() => {
    let gone = false;
    loadSheet().then(blob => { if (blob && !gone) setOwn(URL.createObjectURL(blob)); }, () => {});
    return () => { gone = true; };
  }, []);
  useEffect(() => () => { if (own) URL.revokeObjectURL(own); }, [own]);

  useEffect(() => scene.setPiece(piece), [scene, piece]);

  // Its size before it is turned sideways, which is the one to draw at
  useEffect(() => {
    const paper = paperRef.current;
    if (!paper) return;
    const measure = () => setSize({ width: paper.clientWidth, height: paper.clientHeight });
    const watcher = new ResizeObserver(measure);
    watcher.observe(paper);
    measure();
    return () => watcher.disconnect();
  }, []);

  const fit = fitScore(piece, size.width || 300, size.height || 150, letters), shown = fit.rows * fit.bars;

  // ---- Following along
  const pageOf = (bar: number) => Math.floor(bar / shown) * shown;
  const heard = useRef<(note: number) => void>(() => {});
  useEffect(() => {
    heard.current = note => {
      if (showsOwn) return;
      const next = follow(steps, place.next, note);
      if (next === place.next) return;
      // Played to the end: back to the start, with a little something
      if (next === steps.length) scene.celebrate();
      const now = next % steps.length;
      setPlace({ next: now, from: pageOf(steps[now].bar) });
    };
  });
  useEffect(() => scene.onNote(note => heard.current(note)), [scene]);

  const from = pageOf(Math.min(place.from, piece.bars - 1));
  useEffect(() => {
    const canvas = canvasRef.current, c = canvas?.getContext('2d');
    if (!canvas || !c || !size.width) return;
    const ratio = Math.min(3, window.devicePixelRatio || 1), style = getComputedStyle(canvas);
    canvas.width = size.width * ratio;
    canvas.height = size.height * ratio;
    c.scale(ratio, ratio);
    const inks = { ink: style.color, mark: style.getPropertyValue('--computer-music-mark') };
    const { high } = rowOf(piece, letters);
    // In the middle of whatever is left over
    c.translate(0, (size.height - Math.min(fit.rows, Math.ceil(piece.bars / fit.bars)) * high * fit.space) / 2);
    for (let row = 0; row < fit.rows; row++) {
      const first = from + row * fit.bars, bars = Math.min(fit.bars, piece.bars - first);
      if (bars <= 0) break;
      drawRow(c, piece, { from: first, bars, width: size.width, space: fit.space, step: steps[place.next], letters }, inks);
      c.translate(0, high * fit.space);
    }
  }, [piece, steps, size, from, place.next, fit.bars, fit.rows, fit.space, showsOwn, letters]);

  const add = async (file?: File) => {
    if (!file) return;
    const wrong = pictureProblem(file);
    if (wrong) return setProblem(wrong);
    try {
      const blob = await shrinkPicture(file, 'white');
      setOwn(URL.createObjectURL(blob));
      choose({ id: OWN, name: file.name.replace(/\.[^.]*$/, '').slice(0, 80) });
      setProblem('');
      if (search) stopSearch();
      await saveSheet(blob).catch(() => setProblem('This browser can’t keep it, so it is here only until you leave.'));
    } catch {
      setProblem('That picture couldn’t be opened. Try a JPEG or PNG.');
    }
  };
  const remove = () => {
    setOwn(undefined);
    choose({ id: showsOwn ? PIECES[0].id : choice.id, name: '' });
    void deleteSheet().catch(() => {});
  };
  const startSearch = () => {
    setProblem('');
    setSearch({ sideways });
    scene.sideways(false);
  };
  const stopSearch = () => {
    if (search?.sideways) scene.sideways(true);
    setSearch(undefined);
    // Back to the keys, so the letters play again
    rootRef.current?.closest('.computer-view')?.querySelector<HTMLElement>('.computer-stage')?.focus({ preventScroll: true });
  };
  const putUp = (id: string) => {
    setProblem('');
    choose({ ...choice, id });
    stopSearch();
  };
  const putUpTune = (tune: KeptTune) => {
    setTunes(keepTune(tune));
    putUp(idOf(tune));
  };
  const toggleLetters = () => {
    writeStored(LETTERS, letters ? 'off' : 'on');
    setLetters(!letters);
  };
  const turn = (by: number) => setPlace(p => ({ ...p, from: Math.max(0, Math.min(pageOf(piece.bars - 1), from + by * shown)) }));

  return (
    <div ref={rootRef} className={`computer-music${search ? ' computer-music-searching' : ''}`} role="region" aria-label="Sheet music">
      {search && (
        <TuneSearch
          current={showsOwn ? OWN : piece.id} kept={tunes.map(tune => ({ id: idOf(tune), tune }))} own={own ? { id: OWN, name: ownName } : undefined} problem={problem}
          onPick={putUp} onPickTune={putUpTune} onAdd={() => fileRef.current?.click()} onRemove={remove} onClose={stopSearch}
        />
      )}
      <div className="computer-music-inside">
        <div className="computer-music-bar" onMouseDown={e => e.preventDefault()}>
          <button className="computer-find" aria-label="Find a Song" title="Find a song" onClick={startSearch}>
            <svg className="computer-icon" viewBox="0 0 16 16" aria-hidden="true"><path d="M6.5 1a5.5 5.5 0 0 1 4.4 8.8l4 4-1.4 1.4-4-4A5.5 5.5 0 1 1 6.5 1zm0 2a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z" /></svg>
            <span>Find<span className="computer-find-more"> a Song</span></span>
          </button>
          {!showsOwn && <button className="computer-tool" aria-label="Note letters" title="Each note’s letter, under it" aria-pressed={letters} onClick={toggleLetters}>ABC</button>}
          {!showsOwn && shown < piece.bars && (
            <>
              <button className="computer-tool" aria-label="Page back" title="Page back" disabled={from === 0} onClick={() => turn(-1)}>‹</button>
              <button className="computer-tool" aria-label="Next page" title="Next page" disabled={from + shown >= piece.bars} onClick={() => turn(1)}>›</button>
            </>
          )}
          {/* What is up, and whose it is */}
          <p className="computer-music-title"><b>{showsOwn ? ownName : piece.title}</b>{!showsOwn && <span>, {piece.by}</span>}</p>
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={e => { void add(e.target.files?.[0]); e.target.value = ''; }} />
        </div>
        {problem && <p className="computer-music-problem" role="alert">{problem}</p>}
        <div ref={paperRef} className={`computer-music-paper${showsOwn ? ' computer-music-own' : ''}`}>
          {showsOwn
            ? <img src={own} alt={choice.name || 'Your sheet music'} draggable={false} />
            : <canvas ref={canvasRef} role="img" aria-label={`${piece.title}, by ${piece.by}. Bars ${from + 1} to ${Math.min(piece.bars, from + shown)} of ${piece.bars}.`} />}
        </div>
      </div>
    </div>
  );
};

export default SheetMusic;
