// Plays the small desktop's sounds (desktop/sounds.ts) with the browser's own
// synthesiser, so there is nothing to download. A browser lets a page make a
// sound only once the visitor has pressed something, so nothing is set up
// until `wake`, which the scene calls after every press.
import { SOUNDS, type Note, type SoundName } from './desktop/sounds';

export interface Speaker {
  /** Call from a press or a key: before the first one a browser allows no sound */
  wake: () => void;
  play: (name: SoundName) => void;
  /** Silent while the window or the browser tab is hidden */
  rest: (on: boolean) => void;
  dispose: () => void;
}

const VOLUME = 0.16;

export const createSpeaker = (): Speaker => {
  let context: AudioContext | undefined, out: GainNode | undefined, hiss: AudioBuffer | undefined;
  let resting = false, closed = false;
  /** Asked for by the very press that wakes it */
  let waiting: { name: SoundName; asked: number } | undefined;

  const sound = (c: AudioContext, to: GainNode, note: Note) => {
    const start = c.currentTime + 0.005 + note.at, end = start + note.long;
    const gain = c.createGain();
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(note.loud, start + 0.004);
    // A long note dies away; a short one holds and stops without a click
    if (note.long > 0.3) gain.gain.exponentialRampToValueAtTime(0.001, end);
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
      const noise = c.createBufferSource(), low = c.createBiquadFilter();
      noise.buffer = hiss;
      low.type = 'lowpass';
      low.frequency.value = 700;
      noise.connect(low).connect(gain);
      source = noise;
    } else {
      const tone = c.createOscillator();
      tone.type = note.wave;
      tone.frequency.setValueAtTime(note.from, start);
      if (note.to) tone.frequency.exponentialRampToValueAtTime(note.to, end);
      tone.connect(gain);
      source = tone;
    }
    source.onended = () => gain.disconnect();
    source.start(start);
    source.stop(end + 0.01);
  };
  const play = (name: SoundName) => {
    if (closed || resting) return;
    if (!context || !out || context.state !== 'running') {
      waiting = { name, asked: performance.now() };
      return;
    }
    for (const note of SOUNDS[name]) sound(context, out, note);
  };
  const catchUp = () => {
    const late = waiting;
    waiting = undefined;
    if (late && performance.now() - late.asked < 600) play(late.name);
  };

  return {
    play,
    wake: () => {
      if (closed || resting || context?.state === 'running') return;
      try {
        if (!context) {
          context = new AudioContext();
          out = context.createGain();
          out.gain.value = VOLUME;
          // Two at once never crackle
          out.connect(context.createDynamicsCompressor()).connect(context.destination);
        }
        void context.resume().then(catchUp, () => {});
      } catch {
        // No sound here: the games play on without
        closed = true;
      }
    },
    rest: on => {
      resting = on;
      waiting = undefined;
      if (!context || closed) return;
      void (on ? context.suspend() : context.resume()).catch(() => {});
    },
    dispose: () => {
      closed = true;
      void context?.close().catch(() => {});
    }
  };
};
