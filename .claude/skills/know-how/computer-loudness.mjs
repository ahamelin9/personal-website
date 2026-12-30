// How loud Computer's sounds are beside one another, on a laptop and on a phone,
// as nobody can hear them in the cloud. Worked out from their notes, with no
// browser, so it is an estimate: good for comparing, not for how nice they are.
//
//   node .claude/skills/know-how/computer-loudness.mjs            all but the tunes and voices, quietest on a phone first
//   node .claude/skills/know-how/computer-loudness.mjs set disc   those whose names begin so, beside a few old ones
//
// Most of what Alex likes is -15 to -20 dB on a phone. Below -30 it can hardly be heard there.
import { createServer } from 'vite';

const asked = process.argv.slice(2), BESIDE = ['click', 'turn', 'putt', 'bite'];
const vite = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
const { SOUNDS } = await vite.ssrLoadModule('/src/components/Apps/Computer/desktop/sounds.ts');

/** How much of a pitch an ear takes in (A-weighting), and how much of it a phone's speaker gives */
const ear = f => { const s = f * f; return (1.2589 * 12194 ** 2 * s * s) / ((s + 20.6 ** 2) * Math.sqrt((s + 107.7 ** 2) * (s + 737.9 ** 2)) * (s + 12194 ** 2)); };
const phone = f => 1 / (1 + (450 / f) ** 4);
/** What pitches each wave is made of, and how much of each */
const partials = (wave, f) => wave === 'noise' ? [500, 1000, 2000, 4000, 8000].map(p => [p, 0.26])
  : wave === 'sine' ? [[f, 1]] : [1, 3, 5, 7, 9].map(k => [f * k, wave === 'square' ? 1.27 / k : 0.81 / k ** 2]);
const TICK = 0.0116, EAR = 5;
const decibels = notes => {
  const laptop = [], small = [];
  for (const { at, long, from, to = from, wave, loud } of notes) for (let t = 0; t < long; t += TICK) {
    const i = Math.floor((at + t) / TICK);
    for (const [f, much] of partials(wave, from * (to / from) ** (t / long))) {
      const power = (much * loud * ear(f)) ** 2 / 2;
      laptop[i] = (laptop[i] ?? 0) + power;
      small[i] = (small[i] ?? 0) + power * phone(f) ** 2;
    }
  }
  // Over the 60 ms that are loudest: an ear hears less of what is shorter
  return [laptop, small].map(list => Math.round(10 * Math.log10(Math.max(...Array.from(list, (_, i) => list.slice(i, i + EAR).reduce((sum, p) => sum + p, 0) / EAR)))));
};
const isShort = notes => Math.max(...notes.map(n => n.at + n.long)) < 0.25;
const names = Object.keys(SOUNDS).filter(name => (asked.length ? asked.some(a => name.startsWith(a)) || BESIDE.includes(name) : isShort(SOUNDS[name])));
for (const [name, [laptop, small]] of names.map(name => [name, decibels(SOUNDS[name])]).sort((a, b) => a[1][1] - b[1][1])) console.log(`${name.padEnd(14)} laptop ${laptop} dB   phone ${small} dB`);
await vite.close();
