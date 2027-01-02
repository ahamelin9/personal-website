// A year of Pool's challenges of the day, each tried out by a player who is a
// little off, as a person is, and kept only if it can be done and isn't done at
// once. Writes desktop/pool/days.ts. Run it again after any change to how balls
// roll (pool/table.ts) or to a challenge (pool/challenge.ts): pool.test.ts says when.
//
//   node .claude/skills/know-how/pool-days.mjs          all of it, in a few minutes
//   node .claude/skills/know-how/pool-days.mjs 4 8      only Thursday's first eight, and how often each is done: nothing is written
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { createServer } from 'vite';

const WEEKS = 53, DIR = 'src/components/Apps/Computer/desktop/pool/', HEAD = `// Every challenge of the day for a year: for each weekday from Sunday, the number
// its table is laid out from, then one way to do it, a shot at a time: the angle in
// thousandths, how hard out of 100, and the spin. Written by
// .claude/skills/know-how/pool-days.mjs, so not by hand.
`;
const [weekday, many = WEEKS, part] = process.argv.slice(2), PARTS = 4;
if (weekday === undefined) {
  // Every weekday in four parts, each with tables of its own, so that the slow ones don't end up alone
  const found = Array.from({ length: 7 }, () => []), waiting = [4, 5, 0, 1, 2, 3, 6].flatMap(day => [0, 1, 2, 3].map(nth => [day, nth]));
  await Promise.all(Array.from({ length: availableParallelism() }, async () => {
    for (let job; (job = waiting.shift());) {
      const [day, nth] = job, child = spawn(process.execPath, [process.argv[1], day, Math.ceil((WEEKS - nth) / PARTS), nth], { stdio: ['ignore', 'pipe', 'inherit'] });
      let text = '';
      child.stdout.on('data', more => { text += more; });
      const code = await new Promise(done => child.on('close', done));
      if (code) throw new Error(`weekday ${day} failed`);
      found[day][nth] = text.trim();
      console.log(`${day}, part ${nth + 1}: ${text.split('|').length} found`);
    }
  }));
  writeFileSync(`${DIR}days.ts`, `${HEAD}export const DAYS: readonly string[] = [\n${found.map(l => `  '${l.join('|')}'`).join(',\n')}\n];\n`);
  process.exit();
}
const quiet = part !== undefined;

const vite = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
const load = name => vite.ssrLoadModule(`/${DIR}${name}.ts`);
const [{ GOALS, SAYS, begin, judge, layOut }, { finish, R, roll }, { chances }] = await Promise.all(['challenge', 'table', 'brain'].map(load));
const goal = GOALS[weekday], ONE = SAYS[goal].shots === 1;
let seed = 1;
const random = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
/** A person: a degree off, and a tenth of how hard, give or take */
const gauss = () => (random() + random() + random() - 1.5) * 2;
const shaky = ({ angle, hard, spin }) => ({ angle: angle + gauss() * 0.9 * Math.PI / 180, hard: Math.min(1, hard * (1 + gauss() * 0.1)), spin });
const round = ({ angle, hard, spin }) => ({ angle: Math.round(angle * 1000) / 1000, hard: Math.round(hard * 100) / 100, spin: spin ?? 0 });
const shot = (table, now, way) => judge(table, now, finish(roll(now.balls, way)));
const HARDS = [0.2, 0.3, 0.42, 0.58, 0.8, 1];

/** The best single shot, and how often a person would do it */
const single = table => {
  const now = begin(table), [white] = now.balls, angles = [];
  if (goal === 'wall') for (let a = 0; a < 360; a += 0.6) angles.push(a * Math.PI / 180);
  else for (const b of now.balls) if (b.n && !b.in && (goal !== 'tiptoe' || b.n === 8)) {
    const at = Math.atan2(b.y - white.y, b.x - white.x), wide = Math.asin(Math.min(1, 2 * R / Math.hypot(b.x - white.x, b.y - white.y)));
    for (let i = -14; i <= 14; i++) angles.push(at + wide * i / 15);
  }
  const good = [];
  for (const angle of angles) for (const hard of HARDS) for (const spin of [0, 1, -1]) {
    const way = round({ angle, hard, spin });
    if (shot(table, now, way).won) good.push({ way, often: 0 });
  }
  const often = (way, times) => { let n = 0; for (let i = 0; i < times; i++) if (shot(table, now, shaky(way)).won) n++; return n / times; };
  for (const one of good) one.often = often(one.way, 6);
  const best = good.sort((a, b) => b.often - a.often).slice(0, 8).map(one => ({ way: [one.way], often: often(one.way, 60) })).sort((a, b) => b.often - a.often);
  return best[0];
};
/** Shot after shot, each the one that goes in oftenest and leaves something for the next */
const next = (table, now) => {
  const game = { balls: now.balls, turn: 0, gold: -1, powers: [[], []], ...(goal === 'order' && { nine: true }) };
  const easy = balls => chances({ ...game, balls }).filter(c => goal !== 'gold' || c.pocket === table.pocket)[0]?.good ?? 0;
  let best, most = -1;
  for (const c of chances(game).filter(c => goal !== 'gold' || c.pocket === table.pocket).slice(0, 4)) for (const spin of [0, 1, -1]) for (const more of [1, 1.3]) {
    const way = round({ angle: c.angle, hard: Math.min(1, c.hard * more), spin }), then = shot(table, now, way), went = then.now.balls[c.ball.n].in;
    if (then.won) return way;
    const worth = then.lost || !went ? 0 : 5 + easy(then.now.balls);
    if (worth > most) [best, most] = [way, worth];
  }
  return most > 0 ? best : undefined;
};
const several = table => {
  const play = person => {
    const way = [];
    for (let now = begin(table); ;) {
      const one = next(table, now);
      // Nothing to sink: a tap at the nearest
      if (!one) return { way };
      const then = shot(table, now, person ? shaky(one) : one);
      way.push(one);
      if (then.won || then.lost) return { way, won: then.won };
      now = then.now;
    }
  };
  const sure = play(false);
  if (!sure.won) return undefined;
  let n = 0;
  for (let i = 0; i < 30; i++) if (play(true).won) n++;
  return { way: sure.way, often: n / 30 };
};

/** How often is right: not at the first try, but soon enough */
const LEAST = { tiptoe: 0.25, sweep: 0.2, gold: 0.15, order: 0.15, two: 0.14, wall: 0.25, park: 0.16 }[goal], MOST = { tiptoe: 0.7, wall: 0.7 }[goal] ?? 0.6;
const found = [];
let tried = 0;
for (let n = 1 + Number(part ?? 0); found.length < Number(many); n += quiet ? PARTS : 1) {
  const table = layOut(goal, n), best = (ONE ? single : several)(table);
  tried++;
  if (!best || best.often < LEAST || best.often > MOST) continue;
  found.push({ n, ...best });
  if (!quiet) console.log(`${goal} ${n}: ${Math.round(best.often * 100)}% in ${best.way.length}`);
}
if (quiet) process.stdout.write(found.map(({ n, way }) => [n, ...way.flatMap(w => [Math.round(w.angle * 1000), Math.round(w.hard * 100), w.spin])].join(' ')).join('|'));
else console.log(`${tried} tables tried`);
await vite.close();
