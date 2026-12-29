// React
import React, { useEffect, useRef, useState } from 'react';
// The tunes
import { readTune } from './abc';
import { NotFree, fetchTune, findTunes, type Found, type KeptTune } from './folkTunes';
import { hasWords, knownFor } from './songs';

interface Props {
  /** What is on the stand now */
  current: string;
  /** Folk tunes found before, and what each goes by on the stand */
  kept: { id: string; tune: KeptTune }[];
  /** The visitor's own picture, if there is one: what it goes by, and its name */
  own?: { id: string; name: string };
  /** What went wrong with a picture, if anything */
  problem: string;
  onPick: (id: string) => void;
  onPickTune: (tune: KeptTune) => void;
  onAdd: () => void;
  onRemove: () => void;
  onClose: () => void;
}

/**
 * Everything that can go on the piano's stand: the visitor's own picture, the
 * songs most people know, the folk tunes found before, and then those of The
 * Session, which are asked for. It covers the piano until one is chosen.
 */
const TuneSearch: React.FC<Props> = ({ current, kept, own, problem, onPick, onPickTune, onAdd, onRemove, onClose }) => {
  const [words, setWords] = useState('');
  /** What the folk tunes are of, which the box may have moved on from. Nothing until they are asked for */
  const [asked, setAsked] = useState<string>();
  const [found, setFound] = useState<Found[]>([]);
  const [page, setPage] = useState(0);
  const [more, setMore] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<React.ReactNode>();
  /** Counts the questions, so a late answer to an old one is dropped */
  const turn = useRef(0);

  const show = (promise: ReturnType<typeof findTunes>, query: string, next: number, before: Found[]) => {
    const mine = ++turn.current;
    promise.then(({ tunes, more: another }) => {
      if (mine !== turn.current) return;
      setFound([...before, ...tunes.filter(t => !before.some(b => b.id === t.id))]);
      setPage(next);
      setMore(another);
      setNote(tunes.length || before.length ? undefined : `No folk tunes called “${query}”. Try one word of the name.`);
      setBusy(false);
    }, () => {
      if (mine !== turn.current) return;
      setNote('The Session, where these come from, didn’t answer. Try again in a moment.');
      setBusy(false);
    });
  };
  const ask = (query: string, next: number) => {
    setBusy(true);
    setNote(undefined);
    setAsked(query);
    if (next === 1) setFound([]);
    show(findTunes(query, next), query, next, next > 1 ? found : []);
  };
  useEffect(() => {
    const questions = turn;
    return () => { questions.current++; };
  }, []);

  const pick = async ({ id, name }: Found) => {
    const mine = ++turn.current;
    setBusy(true);
    setNote(undefined);
    try {
      const ways = await fetchTune(id);
      if (mine !== turn.current) return;
      const good = ways.find(way => readTune('', way));
      if (good) return onPickTune(good);
      setNote(`“${name}” is written in a way this can’t read. Try another.`);
    } catch (err) {
      if (mine !== turn.current) return;
      setNote(err instanceof NotFree
        ? <>{err.composer} wrote “{name}”, so it may not be free to show here. <a href={`https://thesession.org/tunes/${id}`} target="_blank" rel="noreferrer">See it on The Session</a></>
        : `“${name}” didn’t load. Try again in a moment.`);
    }
    setBusy(false);
  };

  // The ones here need no asking for, so they keep up with the typing
  const known = knownFor(words), before = kept.filter(({ tune }) => hasWords(words, tune.name));
  /** One that is ready to go up at a press */
  const ready = (id: string, name: string, about: string) => (
    <li key={id}>
      <button type="button" aria-current={id === current || undefined} onClick={() => onPick(id)}><span>{name}</span><small>{about}</small></button>
    </li>
  );

  return (
    <div className="computer-tunes" role="search" aria-label="Songs" onKeyDown={e => { if (e.key === 'Escape') onClose(); }}>
      <form className="computer-tunes-bar" onSubmit={e => { e.preventDefault(); ask(words.trim(), 1); }}>
        <input type="search" aria-label="Name of a song" placeholder="Name of a song" value={words} maxLength={80} autoFocus onChange={e => setWords(e.target.value)} />
        <button type="submit" className="kit-button-primary">Search</button>
        <button type="button" onClick={onClose}>Cancel</button>
      </form>
      <div className="computer-tunes-list">
        {!words.trim() && (
          <div className="computer-tunes-own">
            {own && <button type="button" aria-current={own.id === current || undefined} onClick={() => onPick(own.id)}>{own.name}</button>}
            <button type="button" onClick={onAdd}>{own ? 'Change My Picture…' : 'Add My Own Sheet Music…'}</button>
            {own && <button type="button" onClick={onRemove}>Remove My Picture</button>}
          </div>
        )}
        {problem && <p className="computer-tunes-note" role="alert">{problem}</p>}
        {known.length > 0 && (
          <>
            <h3>Songs You May Know</h3>
            <ul className="computer-tunes-known">{known.map(song => ready(song.id, song.title, song.by))}</ul>
          </>
        )}
        {before.length > 0 && (
          <>
            <h3>Folk Tunes You Found</h3>
            <ul className="computer-tunes-kept">{before.map(({ id, tune }) => ready(id, tune.name, tune.type))}</ul>
          </>
        )}
        {asked === undefined ? <button type="button" className="computer-tunes-more" onClick={() => ask('', 1)}>Browse folk tunes too</button> : <h3>{asked ? `Folk Tunes Called “${asked}”` : 'Folk Musicians’ Favorites'}</h3>}
        {(note || busy) && <p className="computer-tunes-note" role="status">{note ?? 'Looking…'}</p>}
        <ul className="computer-tunes-folk" aria-busy={busy}>
          {found.map(tune => (
            <li key={tune.id}>
              <button type="button" onClick={() => void pick(tune)}><span>{tune.name}</span><small>{tune.type}</small></button>
            </li>
          ))}
          {more && <li><button type="button" className="computer-tunes-more" disabled={busy} onClick={() => ask(asked ?? '', page + 1)}>More tunes</button></li>}
        </ul>
        {asked !== undefined && <p className="computer-tunes-credit">Folk tunes from <a href="https://thesession.org" target="_blank" rel="noreferrer">The Session</a>{!asked && ', most popular there first'}</p>}
      </div>
    </div>
  );
};

export default TuneSearch;
