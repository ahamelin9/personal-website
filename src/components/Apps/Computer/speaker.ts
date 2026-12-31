// Plays the small desktop's sounds (desktop/sounds.ts), the piano and the
// record. All but the piano's recordings (grand.ts) are made up as they are
// needed (music.ts), and the piano is too until those have come. A browser lets
// a page make a sound only once the visitor has pressed something, so nothing
// is set up until `wake`, which the scene calls after every press.
import type { Band } from './desktop/notes';
import { SOUNDS, type Note, type SoundName } from './desktop/sounds';
import { createGrand } from './grand';
import { RATE, RECORD, TEMPO, room, strike } from './music';

export interface Speaker {
  /** Call from a press or a key: before the first one a browser allows no sound */
  wake: () => void;
  /** One of the desktop's, or any other notes */
  play: (sound: SoundName | readonly Note[]) => void;
  /** A piano key goes down; call what it returns when the string is to stop */
  strike: (note: number, loud: number) => () => void;
  /** Works out these strings now, while nothing else is happening, so the first press of each is on time */
  tune: (notes: number[]) => void;
  /** The recorded piano, or the made-up one. It brings the recordings, those for these notes first */
  grand: (on: boolean, notes: number[]) => void;
  /** The record, round and round until it is stopped */
  record: (on: boolean) => void;
  /** The music under a game, or none. The record is quiet meanwhile */
  band: (band: Band | undefined) => void;
  /** At the piano, or not. An iPhone's silent switch mutes the beeps, but music someone has sat down to play is meant to be heard */
  atPiano: (on: boolean) => void;
  /** The record, silent or not. Never the piano: nobody goes over to one to hear nothing (Alex) */
  hush: (on: boolean) => void;
  /** Silent while the window or the browser tab is hidden */
  rest: (on: boolean) => void;
  /** How the sound is doing, in a line, for a phone that can't be looked into any other way: open the site with ?sound */
  report: () => string;
  dispose: () => void;
}

/** `KEPT`: how many worked-out strings to hold on to, at up to 0.9 MB each */
const VOLUME = 0.16, MUSIC = 0.5, ECHO = 0.34, GRAND_ECHO = 0.2, KEPT = 48;
/** Seconds: how far ahead a game's music is put on the browser's clock, so that a slow frame can't be heard, how often that is seen to, and how quickly it goes quiet */
const AHEAD = 0.18, LOOKS = 40, HALTS = 0.03;
/** What a plucked note falls to and how quickly, and how far one that sways goes, how often in a second, and seconds until it does */
const PLUCK = { rests: 0.3, falls: 0.09 }, SWAY = { much: 0.006, quick: 5.5, after: 0.16 };
/** Where a game's music is cut off, open and dull */
const OPEN = 16000, DULL = 520;

/** Safari's say in how a page's sound is treated: `auto` obeys the silent switch, `playback` is music, and stops anyone else's */
const session = () => (navigator as Navigator & { audioSession?: { type: 'auto' | 'playback' } }).audioSession;

/** The same sound at another number of samples a second */
const atRate = (sound: AudioBuffer, rate: number) => {
  const c = new OfflineAudioContext(sound.numberOfChannels, Math.ceil(sound.duration * rate), rate), source = c.createBufferSource();
  source.buffer = sound;
  source.connect(c.destination);
  source.start();
  return c.startRendering();
};

export const createSpeaker = (): Speaker => {
  let context: AudioContext | undefined, out: GainNode | undefined, hiss: AudioBuffer | undefined;
  let music: GainNode | undefined, disc: GainNode | undefined, wet: GainNode | undefined, hushed = false;
  const grand = createGrand();
  let recorded = false;
  let resting = false, closed = false, seated = false;
  /** The last thing before the speakers, and what listens to it for `report` */
  let end: DynamicsCompressorNode | undefined, meter: AnalyserNode | undefined;
  let looked: { at: number; clock: number } | undefined, restarts = 0, trouble = '';
  /** The phone took the sound away for a while. It can come back silent and say that all is well, so the next press starts a new one */
  let stale = false;
  /** Asked for by the very press that wakes it */
  let waiting: { name: SoundName | readonly Note[]; asked: number } | undefined;

  const sound = (c: AudioContext, to: AudioNode, note: Note, from = c.currentTime + 0.005) => {
    const start = from + note.at, end = start + note.long;
    const gain = c.createGain();
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(note.loud, start + 0.004);
    // A long note dies away; a short one holds and stops without a click
    if (note.long > 0.3 && !note.plucked) gain.gain.exponentialRampToValueAtTime(0.001, end);
    else if (note.plucked) {
      // Away quickly at first, then slowly, and let go of softly
      gain.gain.setTargetAtTime(note.loud * PLUCK.rests, start + 0.004, PLUCK.falls);
      gain.gain.setTargetAtTime(0, Math.max(start + 0.02, end - 0.03), 0.012);
    }
    else {
      gain.gain.setValueAtTime(note.loud, Math.max(start + 0.004, end - 0.012));
      gain.gain.linearRampToValueAtTime(0, end);
    }
    gain.connect(to);
    let source: AudioScheduledSourceNode;
    if (note.wave === 'noise') {
      if (!hiss) {
        hiss = c.createBuffer(1, c.sampleRate, c.sampleRate);
        const data = hiss.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      }
      const noise = c.createBufferSource(), part = c.createBiquadFilter();
      noise.buffer = hiss;
      part.type = note.from ? 'highpass' : 'lowpass';
      part.frequency.value = note.from || 700;
      noise.connect(part).connect(gain);
      source = noise;
    } else {
      const tone = c.createOscillator();
      tone.type = note.wave;
      tone.frequency.setValueAtTime(note.from, start);
      if (note.to) tone.frequency.exponentialRampToValueAtTime(note.to, end);
      if (note.sways) {
        const sway = c.createOscillator(), much = c.createGain();
        sway.frequency.value = SWAY.quick;
        much.gain.setValueAtTime(0, start + SWAY.after);
        much.gain.linearRampToValueAtTime(note.from * SWAY.much, start + SWAY.after + 0.15);
        sway.connect(much).connect(tone.frequency);
        sway.start(start);
        sway.stop(end + 0.05);
      }
      tone.connect(gain);
      source = tone;
    }
    source.onended = () => gain.disconnect();
    source.start(start);
    source.stop(end + (note.plucked ? 0.05 : 0.01));
  };
  // ---- The music under a game
  let band: Band | undefined, minding = 0, due = 0;
  /** What it is heard through: a new one each time it begins, so what was still to come goes with the old */
  let stand: { c: AudioContext; gain: GainNode; wall: BiquadFilterNode } | undefined;
  const halt = () => {
    if (!stand) return;
    const { c, gain, wall } = stand;
    stand = undefined;
    if (c.state === 'closed') return;
    gain.gain.setTargetAtTime(0, c.currentTime, HALTS);
    window.setTimeout(() => wall.disconnect(), HALTS * 8000);
  };
  const mind = () => {
    if (!band || !context || !out || stale || resting || context.state !== 'running') return;
    const c = context, now = c.currentTime;
    if (stand?.c !== c) {
      const gain = c.createGain(), wall = c.createBiquadFilter();
      wall.type = 'lowpass';
      wall.frequency.value = OPEN;
      gain.connect(wall).connect(out);
      stand = { c, gain, wall };
      due = now + 0.05;
    }
    // Left behind by a stop of any kind, it goes on from now and doesn't hurry to catch up
    if (due < now) due = now + 0.02;
    while (due < now + AHEAD) {
      const { long, notes, dull } = band.next();
      stand.wall.frequency.setTargetAtTime(dull ? DULL : OPEN, due, 0.05);
      for (const note of notes) sound(c, stand.gain, note, due);
      due += long;
    }
  };
  const discLevel = () => (hushed || band ? 0 : 1);
  const setDisc = () => { if (context && disc) disc.gain.setTargetAtTime(discLevel(), context.currentTime, 0.02); };

  // ---- The piano and the record
  const strings = new Map<number, AudioBuffer>();
  const stringFor = (note: number) => {
    let string = strings.get(note);
    if (!string) {
      const wave = strike(note);
      string = new AudioBuffer({ length: wave.length, sampleRate: RATE });
      string.copyToChannel(wave, 0);
    }
    // The latest used last, so the first is the one to forget
    strings.delete(note);
    strings.set(note, string);
    if (strings.size > KEPT) strings.delete(strings.keys().next().value!);
    return string;
  };
  /** Sounds a string at a time on the browser's own clock; hands back what damps it */
  const pluck = (c: AudioContext, to: AudioNode, note: number, loud: number, at: number) => {
    const source = c.createBufferSource(), gain = c.createGain(), felt = c.createBiquadFilter(), place = c.createStereoPanner();
    const real = recorded ? grand.get(note) : undefined;
    source.buffer = real?.sound ?? stringFor(note);
    source.playbackRate.value = real?.speed ?? 1;
    // No two presses are quite alike
    const touch = loud * (0.92 + Math.random() * 0.16);
    gain.gain.value = touch;
    // Played softly, a piano is duller as well as quieter
    felt.type = 'lowpass';
    felt.frequency.value = real ? 2500 + touch * 17000 : 900 + touch * 9000;
    felt.Q.value = 0.3;
    // The low strings to the left, as whoever plays hears them
    place.pan.value = ((note - 64) / 44) * (real ? 0.3 : 0.45);
    source.connect(felt).connect(gain).connect(place).connect(to);
    source.onended = () => place.disconnect();
    source.start(at);
    return (when = c.currentTime) => {
      // The top strings have no dampers: they ring on
      if (note > 88) return;
      gain.gain.setTargetAtTime(0, when, note < 45 ? 0.13 : 0.08);
      source.stop(when + 0.9);
    };
  };
  let spinning = 0, playing: { stop: (when?: number) => void; at: number }[] = [];
  const stopRecord = () => {
    window.clearInterval(spinning);
    spinning = 0;
    for (const { stop } of playing) stop();
    playing = [];
  };
  const startRecord = () => {
    const beat = 60 / TEMPO;
    let next = 0, on = context;
    // A round is put on the browser's clock just before it is due, so it never slips
    const look = () => {
      if (!context || !disc || context.state !== 'running') return;
      // A new sound's clock starts at nought again
      if (on !== context) {
        on = context;
        next = 0;
        playing = [];
      }
      const now = context.currentTime;
      if (next > now + 1.5) return;
      const start = Math.max(next, now + 0.25);
      playing = playing.filter(p => p.at > now - 6);
      for (const { at, note, long, loud } of RECORD.notes) {
        const when = start + at * beat, stop = pluck(context, disc, note, loud * 0.7, when);
        stop(when + long * beat);
        playing.push({ stop, at: when });
      }
      next = start + RECORD.beats * beat;
    };
    spinning = window.setInterval(look, 300);
    look();
  };

  const build = () => {
    const c = new AudioContext();
    let ran = false;
    // A call, or Siri: only Safari has this state
    c.onstatechange = () => {
      if (c.state === 'running') ran = true;
      else if (ran && c === context && (c.state as string) === 'interrupted') stale = true;
    };
    stale = false;
    out = c.createGain();
    out.gain.value = VOLUME;
    // Two at once never crackle
    end = c.createDynamicsCompressor();
    meter = undefined;
    out.connect(end).connect(c.destination);
    music = c.createGain();
    music.gain.value = MUSIC;
    music.connect(end);
    disc = c.createGain();
    disc.gain.value = discLevel();
    disc.connect(music);
    const echo = c.createConvolver(), sides = room();
    wet = c.createGain();
    const heard = new AudioBuffer({ length: sides[0].length, sampleRate: RATE, numberOfChannels: 2 });
    sides.forEach((side, i) => heard.copyToChannel(side, i));
    // The convolver wants its echoes at the speed the sound card runs at, which RATE may not be
    void atRate(heard, c.sampleRate).then(fit => { echo.buffer = fit; }, () => {});
    wet.gain.value = recorded ? GRAND_ECHO : ECHO;
    music.connect(echo).connect(wet).connect(end);
    looked = { at: performance.now(), clock: 0 };
    return c;
  };
  /** An iPhone can say a context is running, or going to, when its clock has stopped (WebKit bug 263627): asked at each press, against the one before */
  const stuck = (c: AudioContext) => {
    const now = performance.now(), before = looked;
    if (before && now - before.at < 700) return false;
    looked = { at: now, clock: c.currentTime };
    return !!before && c.currentTime === before.clock;
  };

  let claimed = false;
  const claim = () => {
    const s = session(), type = !closed && (seated || spinning) ? 'playback' : 'auto';
    // Another speaker's is not this one's to let go of: Opening has its own
    if (type === 'auto' && !claimed) return;
    claimed = type === 'playback';
    if (s && s.type !== type) s.type = type;
  };

  const play = (name: SoundName | readonly Note[]) => {
    if (closed || resting) return;
    if (!context || !out || stale || context.state !== 'running') {
      waiting = { name, asked: performance.now() };
      return;
    }
    for (const note of typeof name === 'string' ? SOUNDS[name] : name) sound(context, out, note);
  };
  const catchUp = () => {
    const late = waiting;
    waiting = undefined;
    if (late && performance.now() - late.asked < 600) play(late.name);
  };

  return {
    play,
    strike: (note, loud) => {
      if (closed || resting || !context || !music) return () => {};
      const stop = pluck(context, music, note, loud, context.currentTime);
      return () => stop();
    },
    // With the recordings on their way there is nothing to work out
    tune: notes => { if (!closed && !recorded) notes.forEach(stringFor); },
    grand: (on, notes) => {
      recorded = on;
      if (on && !closed) grand.load(notes);
      if (context && wet) wet.gain.setTargetAtTime(on ? GRAND_ECHO : ECHO, context.currentTime, 0.05);
    },
    record: on => {
      if (on === !!spinning || closed) return;
      if (on) startRecord();
      else stopRecord();
      claim();
    },
    band: next => {
      if (next === band || closed) return;
      band = next;
      halt();
      setDisc();
      window.clearInterval(minding);
      if (!band) return;
      minding = window.setInterval(mind, LOOKS);
      mind();
    },
    atPiano: on => {
      seated = on;
      claim();
    },
    hush: on => {
      hushed = on;
      setDisc();
    },
    wake: () => {
      if (closed || resting) return;
      // A finger that lands gives no leave yet, only one that lifts. A context made too soon may never sound on an iPhone
      if (navigator.userActivation && !navigator.userActivation.isActive) return;
      try {
        if (context && (stale || stuck(context))) {
          void context.close().catch(() => {});
          context = undefined;
          restarts++;
        }
        if (context?.state === 'running') return;
        const c = (context ??= build());
        void c.resume().then(catchUp, () => {});
        // One silent sample from the press itself, which is what opens an iPhone's sound
        const nudge = c.createBufferSource();
        nudge.buffer = new AudioBuffer({ length: 1, sampleRate: RATE });
        nudge.connect(c.destination);
        nudge.start();
      } catch (e) {
        // No sound here: the games play on without
        closed = true;
        trouble = String(e);
      }
    },
    report: () => {
      if (!context || !end) return `not started${trouble && `, ${trouble}`}`;
      if (!meter) end.connect((meter = context.createAnalyser()));
      const wave = new Float32Array(meter.fftSize);
      meter.getFloatTimeDomainData(wave);
      return [
        context.state, `${context.sampleRate} Hz`, `clock ${context.currentTime.toFixed(1)}`, `level ${wave.reduce((top, v) => Math.max(top, Math.abs(v)), 0).toFixed(3)}`,
        hushed ? 'muted' : 'not muted', `as ${session()?.type ?? 'unknown'}`, `restarts ${restarts}`, trouble
      ].filter(Boolean).join(' · ');
    },
    rest: on => {
      resting = on;
      looked = undefined;
      waiting = undefined;
      if (!context || closed) return;
      // A computer's sound does come back, and a record goes on by itself there
      if (on && matchMedia('(pointer: coarse)').matches) stale = true;
      void (on ? context.suspend() : context.resume()).catch(() => {});
    },
    dispose: () => {
      window.clearInterval(minding);
      stopRecord();
      closed = true;
      claim();
      void context?.close().catch(() => {});
    }
  };
};
