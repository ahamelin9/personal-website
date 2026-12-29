// npm run live: is what was pushed on the live site yet?
//
// Builds this copy and waits, five minutes at most, until the live site serves
// the same main script: its name is made from its contents, so the same name is the same site.
// A push that changed only notes is live at once, as the site is the same.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const SITE = 'https://old-macos-2vr.pages.dev/';
const git = (...a) => execFileSync('git', a, { encoding: 'utf8' }).trim();
const script = (html) => html.match(/assets\/index-[\w-]+\.js/)?.[0];

git('fetch', '-q', 'origin', 'main');
if (git('rev-parse', 'HEAD') !== git('rev-parse', 'origin/main')) console.log('live: note: this copy is not the same as main on GitHub');
if (git('status', '--porcelain', '--', 'src', 'public', 'index.html', 'package.json', 'vite.config.ts')) console.log('live: note: there are changes here that are not committed');

try {
  execFileSync('npm', ['run', 'build', '--silent'], { stdio: 'pipe' });
} catch (e) {
  console.log(`live: this copy doesn't build, so the live site can't either:\n${e.stdout}${e.stderr}`);
  process.exit(1);
}
const want = script(readFileSync('dist/index.html', 'utf8'));
const started = Date.now();
let have;
while (Date.now() - started < 5 * 60_000) {
  // curl, because it goes through a cloud session's proxy without being told to
  try { have = script(execFileSync('curl', ['-fsS', '--max-time', '15', SITE], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })); } catch { have = 'no answer'; }
  if (have === want) { console.log(`live: yes: ${SITE} serves this version (${want})`); process.exit(0); }
  await new Promise(r => setTimeout(r, 10_000));
}
console.log(`live: NOT after five minutes: it serves ${have}, this copy is ${want}. Look at the deploy in Cloudflare.`);
process.exit(1);
