// Which browser checks a changed file needs, for check.mjs. Three steps:
//   1. The file, and everything that imports it, any number of files up (so
//      an app that borrows another app's code is checked with it).
//   2. RULES says which checks look at each of those.
//   3. Computer's check comes in parts, so a game doesn't run the piano's.
// A file nobody has thought of here runs everything, so a gap costs time and
// not a missed bug. `npm run check -- --why` prints what is picked, and why.
// check-map.test.mjs tests it. More: the know-how skill, picking-checks.md.
import { dirname, join, normalize } from 'node:path/posix';

export const KNOW_HOW = '.claude/skills/know-how';
/** Computer's parts, the longest first, as in the `parts` at the end of computer-check.mjs */
export const PARTS = ['room', 'music', 'swipes', 'inside', 'phone', 'outside', 'again', 'games', 'wii', 'deskMouse'];
const computer = (...parts) => parts.map(p => `computer-check:${p}`);
const COMPUTER = computer(...PARTS);
export const CHECKS = ['smoke-check', 'window-check', 'app-check', 'minimize-check', 'apple-menu-check', 'preferences-check', 'dark-mode-check', 'nasa-check',
  'pokemon-forms-check', 'planes-check', 'finder-check', 'new-species-check', 'wii-check', 'wii-settings-check', 'computer-check'];
/** Every check, with Computer's as its parts */
export const ALL = [...CHECKS.filter(c => c !== 'computer-check'), ...COMPUTER];

const SHELL = ['smoke-check', 'window-check', 'minimize-check', 'apple-menu-check'], WII = ['wii-check', 'wii-settings-check'];
const APP = 'src/components/Apps/';
// The first match wins
export const RULES = [
  // No browser check looks at these: the unit tests, types and lint do, or nothing here can
  [/\.test\.[cm]?[jt]sx?$|\.md$|\.d\.ts$/, []],
  [/^(scripts|backend|\.github)\/|^functions\/api\/[^/]+\.js$|^(eslint\.config\.js|wrangler\.toml|\.gitignore|\.nvmrc)$/, []],
  [new RegExp(`^${KNOW_HOW}/cdp\\.mjs$`), ALL],
  [/^\.claude\//, []],

  // Computer's small desktop is drawn and played in some parts; the room round it, and the piano, in others
  // How any sound is written, the piano's too
  [new RegExp(`^${APP}Computer/desktop/notes\\.ts$`), COMPUTER],
  [new RegExp(`^${APP}Computer/desktop/|^public/dictionary/`), computer('inside', 'games', 'phone', 'swipes', 'deskMouse')],
  [new RegExp(`^${APP}Computer/(SheetMusic|TuneSearch|abc|folkTunes|grand|music|score|songs|works)\\b`), computer('music', 'room')],
  [new RegExp(`^${APP}Computer/(antics|Opening)\\b`), computer('phone', 'inside')],
  [new RegExp(`^${APP}Computer/`), COMPUTER],

  [new RegExp(`^${APP}NasaNews/`), ['nasa-check']],
  [new RegExp(`^${APP}Finder/`), ['finder-check']],
  [new RegExp(`^${APP}FieldGuide/`), ['new-species-check', 'smoke-check']],
  [new RegExp(`^${APP}PokemonSearch/`), ['pokemon-forms-check', 'app-check']],
  [new RegExp(`^${APP}Planes/|^functions/api/planes/`), ['planes-check']],
  [new RegExp(`^${APP}(Camera|Safari)/`), ['app-check']],
  [new RegExp(`^${APP}Music/|^public/Music/|^src/contexts/(Spotify|useSpotify)`), ['app-check', 'minimize-check']],
  [new RegExp(`^${APP}Preferences/`), ['preferences-check', 'dark-mode-check', ...WII]],
  [new RegExp(`^${APP}(AboutThisMac|ForceQuit)/|^src/components/Desktop/(AppleMenu|RestartAlert|SleepScreen|menuKeys)`), ['apple-menu-check']],
  [new RegExp(`^${APP}(Calculator|Terminal|Trash)/|^public/[^/]+\\.(png|jpg|webp|svg)$`), ['smoke-check']],
  [new RegExp(`^${APP}[^/]+$`), [...SHELL, 'wii-check']],
  // The Wii's own parts and tokens; the shell and the windows' frames serve both themes
  [/^src\/components\/OS\/Wii\/|^src\/styles\/os\//, WII],
  [/^src\/components\/(OS|Window)\//, [...SHELL, 'wii-check']],
  [/^src\/components\/(Desktop|Dock)\//, SHELL],
  // What the settings are kept in; what reads them is found by its imports
  [/^src\/contexts\//, [...SHELL, 'preferences-check', 'dark-mode-check', ...WII]],
  [/^src\/components\/Kit\//, ['smoke-check']]
  // Anything else is shared by the whole site (its styles, index.html, the packages) or new: everything
];
export const rulesFor = (file) => (RULES.find(([re]) => re.test(file)) ?? [null, ALL])[1];

// These load whole apps, the whole site, or all of Computer's parts (its speaker plays any sound it is handed). What they
// load doesn't change them: going on up through them would pick everything every time. A change to one of these
// itself is still checked, by its rule, and so is one to what Computer's use from outside Computer
export const LOADERS = new Set([`${APP}launch.tsx`, 'src/components/OS/Shell.tsx', 'src/components/Desktop/Desktop.tsx', 'src/App.tsx', 'src/main.tsx']);
export const OWN_LOADERS = new Set(['desktop/desktop.ts', 'scene.ts', 'speaker.ts', 'Computer.tsx'].map(f => `${APP}Computer/${f}`));
const stops = (from, up) => LOADERS.has(up) || (OWN_LOADERS.has(up) && from.startsWith(`${APP}Computer/`));

/** What a file's text imports, but for types alone, which are gone in the browser */
export const importsIn = (text) => [...text.matchAll(/(?:import|export)\s+(type\s)?(?:[^'";]*?\sfrom\s+)?['"]([^'"\n]+)['"]|import\s*\(\s*['"]([^'"\n]+)['"]|@import\s+(?:url\()?['"]([^'"\n]+)['"]/g)].filter(m => !m[1]).map(m => m[2] ?? m[3] ?? m[4]);
/** The file an import means, if it is one of these */
export const fileFor = (from, spec, all) => ['', '.ts', '.tsx', '/index.ts', '/index.tsx'].map(end => normalize(join(dirname(from), spec)) + end).find(p => all.has(p));
/** Who imports each file: `read(file)` is its text */
export const importersOf = (files, read) => {
  const all = new Set(files), by = new Map();
  for (const file of files) {
    if (!/\.(tsx?|css)$/.test(file) || /\.test\./.test(file)) continue;
    for (const spec of importsIn(read(file)).filter(spec => spec.startsWith('.'))) {
      const to = fileFor(file, spec, all);
      if (to) by.set(to, (by.get(to) ?? new Set()).add(file));
    }
  }
  return by;
};
/** The checks for one changed file, each with the file that asked for it */
export const checksFor = (file, importers) => {
  const picked = new Map(), seen = new Set([file]);
  for (const at of seen) {
    for (const check of rulesFor(at)) if (!picked.has(check)) picked.set(check, at);
    // Nothing that a test imports, or that is only read by a person, changes what is on the page
    if (at === file && !rulesFor(at).length) break;
    for (const up of importers.get(at) ?? []) if (!stops(at, up)) seen.add(up);
  }
  return picked;
};

/** The parts of computer-check.mjs that changed, or all of them if anything they share did */
export const partsChanged = (before, after) => {
  const split = (text) => {
    const parts = {};
    // What it says at the top changes nothing it does
    const rest = text.replace(/^(\/\/.*\n)+/, '').replace(/^const (\w+) = async \(\) => \{\n[\s\S]*?^\};\n/gm, (body, name) => {
      if (!PARTS.includes(name)) return body;
      parts[name] = body;
      return '';
    });
    return { parts, rest };
  };
  const was = split(before), is = split(after);
  return was.rest === is.rest ? PARTS.filter(p => was.parts[p] !== is.parts[p]) : PARTS;
};
