// Tunnel Hopper's music as a sound file, worked out with no browser, as nobody
// can hear it in the cloud: send Alex one. It also says how loud each part of it
// is on a laptop and on a phone, beside the game's own sounds.
//
//   node .claude/skills/know-how/computer-music.mjs                     how loud it is, no files
//   node .claude/skills/know-how/computer-music.mjs <outDir> run        a whole run: the first screen, further and further, somebody who shoots, a hit
//   node .claude/skills/know-how/computer-music.mjs <outDir> tour       a little of every theme, each with its hunt
//   node .claude/skills/know-how/computer-music.mjs <outDir> sea        one theme, twice through
//
// It is the notes that speaker.ts is given, mixed as simply as can be: good for
// the tunes and the balance, but a browser's own will be a little smoother.
import { execFileSync } from 'node:child_process';
import { rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createServer } from 'vite';

const RATE = 32000, [outDir, what = 'run'] = process.argv.slice(2);
const vite = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
const load = name => vite.ssrLoadModule(`/src/components/Apps/Computer/desktop/${name}.ts`);
const [{ AIRS, HOME }, { createBand }, { SOUNDS }, { THEMES }] = await Promise.all(['tunnel/airs', 'tunnel/band', 'sounds', 'tunnel/themes'].map(load));
await vite.close();

const quickOf = id => THEMES.find(t => t.id === id).twist?.quick;
/** Plays the parts of a script one after another: [seconds, mood]. A mood may be worked out from how far through it is */
const playAll = script => {
  let mood, at = 0;
  const notes = [], band = createBand(() => mood);
  for (const [seconds, is, sounds = []] of script) {
    for (const [name, after] of sounds) notes.push(...SOUNDS[name].map(n => ({ ...n, at: n.at + at + after, own: true })));
    const from = at;
    if (is.cheer) band.cheer();
    while (at < from + seconds) {
      mood = typeof is === 'function' ? is((at - from) / seconds) : is;
      const moment = band.next();
      if (!mood.silent) notes.push(...moment.notes.map(n => ({ ...n, at: n.at + at, dull: moment.dull })));
      at += moment.long;
    }
  }
  return { notes, long: at };
};
const mix = ({ notes, long }) => {
  const out = new Float32Array(Math.ceil((long + 1) * RATE));
  let seed = 9;
  const random = () => (seed = (seed * 16807) % 2147483647) / 1073741823.5 - 1;
  for (const { at, long, from, to = from, wave, loud, dull, plucked, sways } of notes) {
    const start = Math.round(at * RATE), many = Math.round((long + (plucked ? 0.03 : 0)) * RATE);
    // One pole each: a browser's are steeper
    const cut = 1 - Math.exp((-2 * Math.PI * (wave === 'noise' ? from || 700 : 520)) / RATE), wall = 1 - Math.exp((-2 * Math.PI * 520) / RATE);
    let phase = 0, slow = 0, far = 0;
    for (let i = 0; i < many; i++) {
      const t = i / RATE, left = long - t, up = Math.min(1, t / 0.004);
      const shape = loud * up * (plucked ? (0.3 + 0.7 * Math.exp(-t / 0.09)) * (left < 0.03 ? Math.exp((left - 0.03) / 0.012) : 1) : long > 0.3 ? (0.001 / loud) ** (t / long) : Math.min(1, left / 0.012));
      phase += (from * (to / from || 1) ** (t / long) * (sways && t > 0.16 ? 1 + 0.006 * Math.min(1, (t - 0.16) / 0.15) * Math.sin(34.6 * t) : 1)) / RATE;
      const p = phase % 1;
      let v = wave === 'square' ? (p < 0.5 ? 1 : -1) : wave === 'triangle' ? 1 - 4 * Math.abs(p - 0.5) : Math.sin(2 * Math.PI * p);
      if (wave === 'noise') {
        const n = random();
        slow += (n - slow) * cut;
        v = from ? n - slow : slow;
      }
      if (dull) v = far += (v - far) * wall;
      out[start + i] += v * shape;
    }
  }
  return out;
};
/** How much of a pitch an ear takes in, near enough, and how much of it a phone's speaker gives: under 450 it falls away */
const heard = (wave, phone) => {
  const poles = phone ? [450, 450, 450] : [120, 120], state = poles.map(() => 0);
  let sum = 0;
  for (let v of wave) {
    poles.forEach((f, i) => { state[i] += (v - state[i]) * (1 - Math.exp((-2 * Math.PI * f) / RATE)); v -= state[i]; });
    sum += v * v;
  }
  return Math.round(10 * Math.log10(sum / wave.length));
};
const say = (name, wave) => console.log(`${name.padEnd(26)} laptop ${heard(wave)} dB   phone ${heard(wave, true)} dB`);

if (!outDir) {
  const { MORE } = await (async () => ({ MORE: [0, 60, 130, 260, 420, 620] }))();
  for (const [id, air] of Object.entries(AIRS)) {
    const of = (mood, seconds = 16) => mix(playAll([[seconds, { air, quick: quickOf(id), ...mood }]]));
    say(`${id}, from the start`, of({ at: 0 }));
    say(`${id}, 5,200 feet`, of({ at: MORE[3] }));
    say(`${id}, 12,400 feet`, of({ at: MORE[5] }));
    say(`${id}, somebody shoots`, of({ at: 130, foe: 1.5 }, 6));
  }
  say('first screen', mix(playAll([[16, { air: HOME }]])));
  for (const name of ['coin', 'near', 'comes-yeti', 'comes-drone', 'elsewhere', 'miss', 'wham', 'relief', 'boing']) say(`the sound ${name}`, mix({ notes: SOUNDS[name], long: Math.max(...SOUNDS[name].map(n => n.at + n.long)) - 1 }));
  process.exit(0);
}
const theme = (id, at, more = {}) => ({ air: AIRS[id], quick: quickOf(id), at, ...more });
const hunt = (id, at) => [[1.5, theme(id, at, { foe: 0 }), [[`comes-${THEMES.find(t => t.id === id).foe.comes.slice(6)}`, 0]]], [4.5, part => theme(id, at, { foe: 1 + part })]];
const scripts = {
  run: [
    [10, { air: HOME }],
    [22, part => theme('candy', part * 110), [['rush', 0]]], ...hunt('candy', 120), [12, theme('candy', 135), [['relief', 0]]],
    [16, part => theme('neon', 250 + part * 110), [['rush', 0]]], [5, part => theme('neon', 365, { closing: part })], [9, { ...theme('neon', 370), cheer: true }], ...hunt('neon', 380), [3.5, theme('neon', 400, { dazed: true }), [['miss', 0]]], [10, theme('neon', 430), [['awake', 0]]],
    [16, part => theme('volcano', 600 + part * 130), [['rush', 0]]], ...hunt('volcano', 740), [8, theme('volcano', 760), [['relief', 0]]], [2, { air: { ...HOME, tune: Array(8).fill('........'), ripple: '........', chords: HOME.chords }, at: undefined, silent: true }, [['tumble', 0], ['tunnel-best', 0]]]
  ],
  tour: Object.keys(AIRS).flatMap(id => [[15, theme(id, 260), [['rush', 0]]], ...hunt(id, 300)])
};
const script = scripts[what] ?? (AIRS[what] ? [[34, theme(what, 260)]] : undefined);
if (!script) {
  console.log(`run, tour or one of: ${Object.keys(AIRS).join(', ')}`);
  process.exit(1);
}
const wave = mix(playAll(script)), top = wave.reduce((most, v) => Math.max(most, Math.abs(v)), 0), raw = join(outDir, `${what}.raw`), to = join(outDir, `tunnel-music-${what}.mp3`);
writeFileSync(raw, new Uint8Array(wave.map(v => (v / top) * 0.9).buffer));
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'f32le', '-ar', `${RATE}`, '-ac', '1', '-i', raw, '-b:a', '128k', to]);
rmSync(raw);
console.log(`${to}: ${Math.round(wave.length / RATE)} seconds`);
