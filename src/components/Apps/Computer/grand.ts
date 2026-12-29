// The real piano: thirty notes of a Steinway grand, recorded by the University
// of Iowa's Electronic Music Studios, whose recordings "may be downloaded and
// used for any projects, without restrictions" (theremin.music.uiowa.edu).
// The notes between them are the nearest one, played a little faster or
// slower. The files are made by piano-samples.py (the system-map skill), and
// come down only once someone is at the piano.
import { RATE } from './music';

const FILES = new Map(Object.entries(import.meta.glob<string>('./grand/*.m4a', { eager: true, query: '?url', import: 'default' }))
  .map(([path, address]) => [Number(/(\d+)\.m4a$/.exec(path)![1]), address]));
const NOTES = [...FILES.keys()].sort((a, b) => a - b);
/** The recorded note nearest to one */
export const nearest = (note: number, notes = NOTES) => notes.reduce((best, n) => (Math.abs(n - note) < Math.abs(best - note) ? n : best), notes[0]);

export interface Grand {
  /** The recording to play a note from and how fast, once it is here */
  get: (note: number) => { sound: AudioBuffer; speed: number } | undefined;
  /** Brings what these notes need, the first of them first, and then the rest */
  load: (notes: number[]) => void;
}

export const createGrand = (): Grand => {
  const here = new Map<number, AudioBuffer>(), asked = new Set<number>();
  let line: number[] = [], busy = 0;

  /** A coder puts a little silence first, which some browsers leave in: a key would sound late */
  const fromItsStart = (sound: AudioBuffer) => {
    const sides = Array.from({ length: sound.numberOfChannels }, (_, i) => sound.getChannelData(i));
    const start = Math.max(0, sides[0].findIndex((_, i) => sides.some(s => Math.abs(s[i]) > 0.004)) - 32);
    if (!start) return sound;
    const cut = new AudioBuffer({ length: sound.length - start, numberOfChannels: sides.length, sampleRate: sound.sampleRate });
    sides.forEach((side, i) => cut.copyToChannel(side.subarray(start), i));
    return cut;
  };
  const bring = async (note: number) => {
    const res = await fetch(FILES.get(note)!);
    if (!res.ok) throw new Error(`${res.status}`);
    const sound = await new OfflineAudioContext(2, 1, RATE).decodeAudioData(await res.arrayBuffer());
    here.set(note, fromItsStart(sound));
  };
  const next = () => {
    while (busy < 4 && line.length) {
      const note = line.shift()!;
      busy++;
      // One that doesn't come is asked for again the next time its keys are under the hand
      bring(note).catch(() => asked.delete(note)).finally(() => {
        busy--;
        next();
      });
    }
  };

  return {
    get: note => {
      const from = nearest(note), sound = here.get(from);
      return sound && { sound, speed: 2 ** ((note - from) / 12) };
    },
    load: notes => {
      const wanted = [...new Set([...notes.map(n => nearest(n)), ...line, ...NOTES])].filter(n => !asked.has(n) || line.includes(n));
      wanted.forEach(n => asked.add(n));
      line = wanted;
      next();
    }
  };
};
