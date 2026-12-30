import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ALL, CHECKS, checksFor, fileFor, importersOf, importsIn, KNOW_HOW, LOADERS, OWN_LOADERS, PARTS, partsChanged, RULES, rulesFor } from './check-map.mjs';

// New ones too, before git knows them
const files = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { encoding: 'utf8' }).split('\n').filter(f => f && existsSync(f));
const read = (file) => readFileSync(file, 'utf8');
const importers = importersOf(files.filter(f => f.startsWith('src/')), read);
const picked = (file) => [...checksFor(file, importers).keys()];
const APPS = 'src/components/Apps/';

describe('which checks a change needs', () => {
  it('is something for every file of the site that isn’t a test', () => {
    expect(files.filter(f => /^(src|public)\//.test(f) && !/\.test\.|\.d\.ts$|\.md$/.test(f) && !picked(f).length)).toEqual([]);
  });
  it('is everything for what the whole site shares, and for a file nobody has thought of', () => {
    for (const file of ['package.json', 'package-lock.json', 'index.html', 'vite.config.ts', 'src/styles/tokens.css', `${KNOW_HOW}/cdp.mjs`, 'src/somethingNew/thing.ts']) expect(rulesFor(file), file).toEqual(ALL);
  });
  it('is nothing for notes, tests and scripts', () => {
    for (const file of ['CLAUDE.md', 'scripts/live.mjs', '.claude/skills/know-how/apps.md', `${APPS}Computer/desktop/arcade.test.ts`]) expect(picked(file), file).toEqual([]);
  });
  it('is only Computer’s small desktop for one of its games: not its room or piano, nor another app', () => {
    expect(picked(`${APPS}Computer/desktop/frogger.ts`).sort()).toEqual(['deskMouse', 'games', 'inside', 'phone', 'swipes'].map(p => `computer-check:${p}`));
    // A new sound for it is no different, though the piano has the same speaker
    expect(picked(`${APPS}Computer/desktop/sounds.ts`)).toHaveLength(5);
    expect(picked(`${APPS}Computer/furniture.ts`).sort()).toEqual(PARTS.map(p => `computer-check:${p}`).sort());
  });
  it('is also that of every app that borrows it', () => {
    // Planes' search and maps are Field Guide's; the Wii's channels show NASA's picture and a Pokémon
    expect(picked(`${APPS}FieldGuide/osm.ts`)).toContain('planes-check');
    expect(picked(`${APPS}NasaNews/apod.ts`)).toContain('wii-check');
    expect(picked(`${APPS}PokemonSearch/pokeapi.ts`)).toContain('wii-check');
    // The small desktop is kept with the same few lines as everybody's settings
    expect(picked('src/contexts/storage.ts')).toContain('computer-check:inside');
    // …but nothing passes through what loads every app
    expect(picked(`${APPS}NasaNews/NasaNews.tsx`)).toEqual(['nasa-check']);
  });
  it('follows imports of every kind but a type’s', () => {
    const src = { 'src/a.ts': "import type { T } from './t';\nimport {\n  b,\n  type B\n} from './b';\nimport './c.css';\nconst d = () => import('./d');\nexport { e } from './e';", 'src/t.ts': '', 'src/b.ts': '', 'src/c.css': "@import './f.css';", 'src/d.tsx': '', 'src/e/index.ts': '', 'src/f.css': '' };
    const by = importersOf(Object.keys(src), f => src[f]);
    expect([...by.keys()].sort()).toEqual(['src/b.ts', 'src/c.css', 'src/d.tsx', 'src/e/index.ts', 'src/f.css']);
  });
});

// What would quietly undo the picking: it would run too much, or miss something. When one of these fails, mend
// check-map.mjs, or the new code, and not the test (the know-how skill, picking-checks.md)
describe('the picking stays right as the site grows', () => {
  const site = files.filter(f => f.startsWith('src/') && !/\.test\.|\.d\.ts$/.test(f)), code = site.filter(f => /\.(tsx?|css)$/.test(f));
  it('has a row for every app and folder, so only what the whole site shares runs everything', () => {
    // A file here that belongs to one app or part of the site needs a row in RULES
    expect(site.filter(f => rulesFor(f) === ALL)).toEqual(['src/App.tsx', 'src/main.tsx', 'src/styles/base.css', 'src/styles/kit.css', 'src/styles/tokens.css']);
  });
  it('has no row, and no loader, for something that has been moved or renamed', () => {
    const paths = [...files, 'thing.d.ts'];
    expect(RULES.map(([re]) => re).filter(re => !paths.some(f => re.test(f))).map(String)).toEqual([]);
    expect([...LOADERS, ...OWN_LOADERS].filter(f => !existsSync(f))).toEqual([]);
  });
  it('can follow every import: relative ones to a file, and anything else a package', () => {
    const packages = Object.keys(JSON.parse(read('package.json')).dependencies), all = new Set(files), lost = [];
    for (const file of code) for (const spec of importsIn(read(file))) {
      if (spec.startsWith('.') ? !fileFor(file, spec.replace(/\?.*$/, ''), all) : !packages.some(p => spec === p || spec.startsWith(`${p}/`))) lost.push(`${file}: ${spec}`);
    }
    expect(lost).toEqual([]);
    // Files asked for by a pattern aren't followed, so they have to be the app's own
    expect(code.filter(f => /import\.meta\.glob[^(]*\(\s*\[?\s*['"](?!\.\/)/.test(read(f)))).toEqual([]);
  });
  it('runs four checks at most for an app’s own component', () => {
    const own = code.filter(f => /\/Apps\/(\w+)\/\1\.(tsx|css)$/.test(f) && !f.includes('/Computer/'));
    expect(own.length).toBeGreaterThan(20);
    expect(own.filter(f => picked(f).length > 4)).toEqual([]);
  });
});

describe('Computer’s parts', () => {
  const script = read(`${KNOW_HOW}/computer-check.mjs`);
  it('are the ones its script has', () => expect(script).toContain(`const parts = { ${PARTS.join(', ')} }`));
  it('are run alone when only they changed, and all of them when what they share did', () => {
    expect(partsChanged(script, script)).toEqual([]);
    expect(partsChanged(script, `// A new note\n${script}`)).toEqual([]);
    for (const part of PARTS) expect(partsChanged(script, script.replace(`const ${part} = async () => {\n`, m => `${m}  // changed\n`))).toEqual([part]);
    expect(partsChanged(script, script.replace('const helpers = ', '// changed\nconst helpers = '))).toEqual(PARTS);
    expect(partsChanged('', script)).toEqual(PARTS);
  });
});

it('every check there is has a script, and every script is a check', () => {
  expect(files.filter(f => new RegExp(`^${KNOW_HOW}/[\\w-]+-check\\.mjs$`).test(f)).map(f => f.split('/').pop().replace('.mjs', '')).sort()).toEqual([...CHECKS].sort());
});
