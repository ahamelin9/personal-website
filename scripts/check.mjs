// npm run check: the checks a change needs, quietly.
//
//   npm run check                   unit tests, types and lint, plus the browser checks for
//                                   everything that isn't on main yet, committed or not.
//                                   One that already passed with these same files is not run again
//   npm run check -- --why          only says which it would run, and which file asked for each
//   npm run check -- --again        runs those that already passed too
//   npm run check -- --all          every browser check, whatever changed
//   npm run check -- --fast         unit tests, types and lint only
//   npm run check -- nasa pokemon   the quick checks plus these browser checks (part of a name will do;
//                                   computer:games,swipes is those parts of Computer's)
//   npm run check -- --live         browser checks against the real APIs
//   npm run check -- --record nasa  the same, saving the replies as the new canned ones
//   npm run check -- --times        how long each took, slowest first (each step's time is in its log)
//   npm run check -- --shots        save screenshots too (printed folder)
//
// Which file needs which check is in check-map.mjs. Everything runs side by
// side. The output is one summary line, plus details for anything that failed;
// full logs are kept in a temp folder. Browser checks use canned API replies
// (know-how's cdp.mjs) and reuse a dev server on 5173 if one is running, or
// start a spare one on 5199 and stop it after.
// The know-how skill: picking-checks.md, and checking.md.
import { spawn, execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { tmpdir, availableParallelism } from 'node:os';
import { ALL, CHECKS, checksFor, importersOf, KNOW_HOW, PARTS, partsChanged } from './check-map.mjs';

const args = process.argv.slice(2);
const flag = (f) => args.includes(f);
const names = args.filter(a => !a.startsWith('--'));
const all = flag('--all'), fast = flag('--fast'), live = flag('--live'), record = flag('--record'), shots = flag('--shots');
/** `--share=2/6`: the second of six shares of everything, for the weekly run's six computers. The quick checks go with the first */
const share = args.find(a => a.startsWith('--share='))?.slice(8).split('/').map(Number);
const logDir = mkdtempSync(join(tmpdir(), 'check-'));
const started = Date.now();
const secs = (ms) => `${Math.round(ms / 1000)}s`;

/** Minutes one command may take before it is stopped as stuck: three times what the longest takes in a cloud session */
const STUCK = process.env.CI ? 20 : 10;
/** What is running now, each with all it started (its Chromes), to stop with it */
const going = new Set();
const stop = (p) => { try { process.kill(-p.pid, 'SIGKILL'); } catch { /* gone */ } };
process.on('exit', () => going.forEach(stop));
/** Run a command, capturing its output to a log; resolves { ok, out, ms } */
const run = (label, cmd, cmdArgs, env = {}) => new Promise(resolve => {
  const t0 = Date.now();
  const p = spawn(cmd, cmdArgs, { env: { ...process.env, FORCE_COLOR: '0', ...env }, detached: true });
  going.add(p);
  let out = '';
  const stuck = setTimeout(() => {
    out += `\nFAIL  it was still going after ${STUCK} minutes, so it was stopped\n`;
    stop(p);
  }, STUCK * 60000);
  p.stdout.on('data', d => { out += d; });
  p.stderr.on('data', d => { out += d; });
  p.on('close', code => {
    clearTimeout(stuck);
    going.delete(p);
    writeFileSync(join(logDir, `${label}.log`), out);
    resolve({ label, ok: code === 0, out, ms: Date.now() - t0 });
  });
});

// ---- Which browser checks
// A pick is a check, or a part of Computer's ("computer-check:games"), and the changed files that asked for it
const git = (...a) => execFileSync('git', a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
const lines = (text) => text.split('\n').filter(Boolean);
/** What is live: everything since then has yet to be checked, committed or not */
const base = (() => { try { return git('merge-base', 'origin/main', 'HEAD').trim(); } catch { return 'HEAD'; } })();
const read = (file) => (existsSync(file) ? readFileSync(file, 'utf8') : '');
const pick = () => {
  const picks = new Map(), changed = [...new Set([...lines(git('diff', '--name-only', '--no-renames', base)), ...lines(git('ls-files', '--others', '--exclude-standard'))])];
  const importers = importersOf(lines(git('ls-files', '--cached', '--others', '--exclude-standard', 'src')).filter(existsSync), read);
  const add = (check, file, via) => {
    if (!picks.has(check)) picks.set(check, new Map());
    picks.get(check).set(file, via);
  };
  for (const file of changed) {
    // A check's own script, or its canned replies
    const own = file.match(new RegExp(`^${KNOW_HOW}/(?:fixtures/)?([\\w-]+)\\.(?:mjs|json\\.gz)$`))?.[1];
    if (own === 'computer-check' && file.endsWith('.mjs')) {
      let before = '';
      try { before = git('show', `${base}:${file}`); } catch { /* new, so all of it is */ }
      for (const part of partsChanged(before, read(file))) add(`computer-check:${part}`, file);
    } else if (CHECKS.includes(own)) for (const check of ALL.filter(c => c.split(':')[0] === own)) add(check, file);
    else for (const [check, via] of checksFor(file, importers)) add(check, file, via === file ? undefined : via);
  }
  return picks;
};
let picks = new Map();
if (names.length) {
  for (const name of names) {
    const [check, parts] = name.split(':'), found = ALL.filter(c => c.split(':')[0].includes(check) && (!parts || parts.split(',').includes(c.split(':')[1])));
    if (!found.length || parts?.split(',').some(p => !PARTS.includes(p))) { console.error(`check: no browser check matches ${name} (have: ${CHECKS.join(', ')}; computer:${PARTS.join(',')})`); process.exit(2); }
    found.forEach(c => picks.set(c, new Map()));
  }
} else if (share) ALL.filter((_, i) => i % share[1] === share[0] - 1).forEach(c => picks.set(c, new Map()));
else if (all) ALL.forEach(c => picks.set(c, new Map()));
else if (!fast) picks = pick();

// What passed before, with the same files as now, needn't run again. Asked for by name, or with --all, it does
const PASSED = 'node_modules/.cache/check-passed.json';
/** Check to print, for those that passed; and for those that failed, to tell one that now and then does with nothing changed */
let passed = {}, failing = {};
try { ({ passed = {}, failing = {} } = JSON.parse(readFileSync(PASSED, 'utf8'))); } catch { /* nothing yet */ }
const printOf = (files) => {
  const hash = createHash('sha256').update(base);
  for (const file of [...files.keys()].sort()) hash.update(`\n${file}\n`).update(existsSync(file) ? readFileSync(file) : 'gone');
  return hash.digest('hex');
};
// Taken before anything runs: a file changed meanwhile hasn't been checked
const prints = new Map([...picks].filter(([, files]) => files.size).map(([check, files]) => [check, printOf(files)]));
const done = live || record || shots || flag('--again') ? [] : [...prints].filter(([check, print]) => passed[check] === print).map(([check]) => check);
if (flag('--why')) {
  if (!picks.size) console.log('check: no browser checks needed: nothing they look at has changed since main');
  for (const [check, files] of picks) {
    const asked = [...files].map(([file, via]) => (via ? `${file} (used by ${via})` : file));
    console.log(`${check.replace('-check', '')}${done.includes(check) ? ' (passed already with these files)' : ''}: ${asked.length ? asked.slice(0, 3).join(', ') + (asked.length > 3 ? ` and ${asked.length - 3} more` : '') : 'asked for'}`);
  }
  process.exit(0);
}
const wanted = [...picks.keys()].filter(check => !done.includes(check));
const partsOf = (check) => PARTS.filter(part => wanted.includes(`${check}:${part}`));
const browser = CHECKS.filter(c => wanted.some(w => w.split(':')[0] === c));
const short = (check) => { const parts = partsOf(check); return check.replace(/-check$/, '') + (parts.length && parts.length < PARTS.length ? ` [${parts.join(' ')}]` : ''); };

// ---- A dev server
const listening = async (url) => { try { return (await fetch(url)).ok; } catch { return false; } };
let appUrl = 'http://127.0.0.1:5173', spare;
if (browser.length && !(await listening(appUrl))) {
  appUrl = 'http://127.0.0.1:5199';
  spare = spawn('npx', ['vite', '--host', '127.0.0.1', '--port', '5199', '--strictPort'], { stdio: 'ignore', detached: true });
  const end = Date.now() + 30000;
  while (!(await listening(appUrl))) {
    if (Date.now() > end) { console.error('check: the spare dev server on 5199 never answered'); process.exit(2); }
    await new Promise(r => setTimeout(r, 200));
  }
}
const stopSpare = () => { if (spare) try { process.kill(-spare.pid); } catch { /* gone */ } };
process.on('exit', stopSpare);
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(signal, () => process.exit(130));

// ---- Run it all side by side
const fastJobs = live || record || (share && share[0] > 1) ? [] : [
  run('unit tests', 'npx', ['vitest', 'run']),
  run('types', 'npx', ['tsc', '-b']),
  run('lint', 'npm', ['run', 'lint', '--silent']),
];
const shotDir = join(logDir, 'shots');
const env = { CHECK_SHOTS: shots ? '1' : '0', CHECK_LIVE: live ? '1' : '0', CHECK_RECORD: record ? '1' : '0', CHECK_TIMES: flag('--times') ? '1' : '0' };
// Live and recording runs go one at a time, to be gentle with the free APIs
const limit = live || record ? 1 : Math.max(1, Math.min(4, Math.floor(availableParallelism() / 2)));
// The longest first, so none is left running alone at the end. Each run keeps how long its checks took, out of
// git; one never timed on this computer is guessed at by the length of its script
const TIMES = 'node_modules/.cache/check-times.json';
let times = {};
try { times = JSON.parse(readFileSync(TIMES, 'utf8')); } catch { /* the first run here */ }
const expected = (name) => times[name] ?? statSync(join(KNOW_HOW, `${name}.mjs`)).size;
const queue = [...browser].sort((a, b) => expected(b) - expected(a));
const browserResults = [];
// Computer's check runs four browsers of its own, drawing in 3D: as one of four places it slowed everything beside it
const places = (name) => Math.min(limit, name === 'computer-check' ? 2 : 1);
const runQueue = () => new Promise(resolve => {
  let free = limit, running = 0;
  const next = () => {
    for (let i = queue.findIndex(n => places(n) <= free); i >= 0; i = queue.findIndex(n => places(n) <= free)) {
      const [name] = queue.splice(i, 1);
      free -= places(name);
      running++;
      run(name, 'node', [join(KNOW_HOW, `${name}.mjs`), appUrl, join(shotDir, name), ...(partsOf(name).length ? ['--part', partsOf(name).join(',')] : [])], env).then(result => {
        browserResults.push(result);
        free += places(name);
        running--;
        next();
      });
    }
    if (!running && !queue.length) resolve();
  };
  next();
});
const [fastResults] = await Promise.all([Promise.all(fastJobs), runQueue()]);
stopSpare();
/** Seconds one check, or one part of Computer's, may take before the summary says so. In a cloud session the longest, the room, takes about 140 */
const SLOW = process.env.CI ? 400 : 180;
const slow = [], unsteady = [];
if (browserResults.length && !live && !record) {
  for (const r of browserResults) {
    if (r.ok && (!partsOf(r.label).length || partsOf(r.label).length === PARTS.length)) times[r.label] = r.ms;
    // Computer's check says how each of its parts did, so one that fails doesn't have the others run again
    const said = Object.fromEntries([...r.out.matchAll(/^PART (\w+) (ok|failed) (\d+)s$/gm)].map(([, part, how, took]) => [`${r.label}:${part}`, { ok: how === 'ok', took: Number(took) }]));
    for (const check of wanted.filter(w => w.split(':')[0] === r.label)) {
      const { ok, took } = check.includes(':') ? said[check] ?? { ok: false, took: 0 } : { ok: r.ok, took: r.ms / 1000 }, print = prints.get(check);
      if (took > SLOW) slow.push(`${check.replace('-check', '')} ${Math.round(took)}s`);
      if (ok && print) {
        if (failing[check] === print) unsteady.push(check.replace('-check', ''));
        passed[check] = print;
        delete failing[check];
      } else if (!ok) {
        // It has to run until it passes, even if the files go back to what they were
        delete passed[check];
        if (print) failing[check] = print;
      }
    }
  }
  try {
    mkdirSync(dirname(TIMES), { recursive: true });
    writeFileSync(TIMES, JSON.stringify(times));
    writeFileSync(PASSED, JSON.stringify({ passed, failing }));
  } catch { /* only the order is lost, and what needn't run again */ }
}

// ---- Report
const passCount = (out) => (out.match(/^PASS /gm) ?? []).length;
const failLines = (out) => out.split('\n').filter(l => /^FAIL /.test(l));
const results = [...fastResults, ...browserResults];
const failed = results.filter(r => !r.ok);
const passedChecks = browserResults.reduce((n, r) => n + passCount(r.out), 0);
const parts = [];
if (fastResults.length) parts.push(fastResults.filter(r => r.ok).length === fastResults.length ? 'tests, types, lint ok' : `${fastResults.filter(r => !r.ok).map(r => r.label).join(', ')} failed`);
if (browserResults.length) parts.push(`${browserResults.filter(r => r.ok).length}/${browserResults.length} browser checks ok (${browser.map(short).join(', ')}: ${passedChecks} steps${live ? ', live APIs' : record ? ', recorded' : ''})`);
else if (!fast && !live && !record && !done.length) parts.push('no browser checks needed');
if (done.length) parts.push(`${done.length} passed already with these same files`);
const filledIn = browserResults.filter(r => /^note: .*fetched (it )?live once/m.test(r.out)).map(r => r.label);
if (filledIn.length) parts.push(`some canned replies were missing, so ${filledIn.join(', ')} fetched them live once and saved them`);
console.log(`check: ${failed.length ? 'FAILED' : 'ok'}: ${parts.join('; ')} in ${secs(Date.now() - started)}`);
if (unsteady.length) console.log(`unsteady: ${unsteady.join(', ')} failed before with these very files, and passes now. Find out why before going on (know-how, picking-checks.md)`);
if (slow.length) console.log(`slow: ${slow.join(', ')}. Trim or split it (know-how, picking-checks.md)`);
for (const r of failed) {
  console.log(`\n✗ ${r.label} (${secs(r.ms)}), full log: ${join(logDir, `${r.label}.log`)}`);
  const fails = failLines(r.out);
  const lines = fails.length ? fails : r.out.trim().split('\n').slice(-25);
  console.log(lines.slice(0, 25).map(l => `  ${l}`).join('\n'));
}
if (flag('--times')) console.log([...fastResults, ...browserResults].sort((a, b) => b.ms - a.ms).map(r => `  ${secs(r.ms).padStart(5)}  ${r.label}`).join('\n'));
if (shots && browserResults.length) console.log(`screenshots: ${shotDir}`);
process.exitCode = failed.length ? 1 : 0;
