// npm run notes: find something in the notes, or see what each file is for.
//
//   npm run notes                    every notes file, with its one-line description
//   npm run notes -- iphone sound    the sections about it, best first (file:line)
//   npm run notes -- --check         broken links, missing files and the rest; part of npm run lint
//
// The notes are CLAUDE.md, README.md and the skills in .claude/skills/. Nothing is
// kept in a list of its own: it all comes from the files, so it can't go stale.
// What the check can't see is a wrong fact. The wrap-up skill says how to write one.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { basename, dirname, join, normalize } from 'node:path';
import { pathToFileURL } from 'node:url';

const SKILLS = '.claude/skills/';
/** A SKILL.md is read whole each time its topic comes up; other files only when needed */
export const MAX_SKILL_LINES = 300;
/** CLAUDE.md is read at the start of every session */
const MAX_CLAUDE_LINES = 150;
/** What a skill's description may be at most, and what a topic file's should be: one or two lines in the list */
const MAX_DESCRIPTION = { skill: 1024, topic: 320 };

/** Files the notes name on purpose though they aren't in the repo */
const NOT_HERE = {
  'planes.ts': 'the old name in a solved problem',
  'pokemon.md': 'an example of a file to start one day',
  'MEMORY.md': "Claude's memory, on Alex's Mac",
  '.claude/launch.json': 'a stray file to look out for',
};

/** `# A heading` as the anchor a link to it uses */
export const slug = (heading) => heading.trim().toLowerCase()
  .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[^\p{L}\p{N}_\- ]/gu, '').replace(/ /g, '-');

/** A front matter value; one with a colon and a space in it has to be in quotes */
const unquote = (v) => { try { return v.startsWith('"') ? JSON.parse(v) : v; } catch { return v; } };

/** One notes file, read: its front matter, its headings and its sections */
export const parseNote = (path, text) => {
  const lines = text.split('\n');
  const front = {};
  let start = 0;
  if (lines[0] === '---') {
    const end = lines.indexOf('---', 1);
    if (end > 0) {
      for (const l of lines.slice(1, end)) { const m = l.match(/^(\w+): *(.*)$/); if (m) front[m[1]] = unquote(m[2]); }
      start = end + 1;
    }
  }
  const sections = [];
  let code = false;
  const prose = [];
  lines.forEach((l, i) => {
    if (i < start) return;
    if (/^\s*```/.test(l)) code = !code;
    const m = !code && l.match(/^(#+) (.+)$/);
    if (m) sections.push({ line: i + 1, level: m[1].length, heading: m[2], body: [] });
    else sections.at(-1)?.body.push(l);
    if (!code && !/^\s*```/.test(l)) prose.push({ line: i + 1, text: l });
  });
  const skill = path.startsWith(SKILLS) ? path.slice(SKILLS.length).split('/')[0] : '';
  return { path, skill, front, raw: lines.slice(0, start), sections, prose, lines: lines.length - (lines.at(-1) === '' ? 1 : 0) };
};

// ---- Finding

const words = (s) => s.toLowerCase().match(/[\p{L}\p{N}_]+/gu) ?? [];
/** "sounds" finds "sound", and "sound" finds "sounds" */
const stem = (w) => (w.length > 3 ? w.replace(/(ies|es|s)$/, '') : w);

const SMALL = new Set(['a', 'an', 'the', 'to', 'of', 'in', 'on', 'is', 'it', 'and', 'or', 'for', 'how', 'do', 'does', 'too', 'my', 'with', 'when', 'after']);

/** A section's text in the pieces it is read in: a table row, a list item with its lines, a paragraph */
const pieces = (section) => {
  const out = [];
  section.body.forEach((l, i) => {
    if (!l.trim()) return;
    const starts = /^\s*([-*|]|\d+\.) ?/.test(l) || !section.body[i - 1]?.trim();
    if (starts || !out.length) out.push({ line: section.line + 1 + i, text: l.trim() });
    else out.at(-1).text += ` ${l.trim()}`;
  });
  return out;
};

/**
 * The sections about some words, best first. What counts is the heading and the
 * one row, bullet or paragraph that says most about them, so a long
 * section or a big table doesn't win by its size.
 */
export const findNotes = (notes, query, max = 8) => {
  const all = [...new Set(words(query))], big = all.filter(w => !SMALL.has(w));
  const wanted = [...new Set((big.length ? big : all).map(stem))];
  if (!wanted.length) return [];
  const has = (text) => { const ws = words(text); return wanted.filter(w => ws.some(t => t.startsWith(w))); };
  const found = [];
  for (const note of notes) {
    const about = has(`${note.path} ${note.front.description ?? ''}`);
    for (const s of note.sections) {
      if (s.heading === 'Contents') continue;
      const head = has(s.heading);
      let best = { score: 0, words: [], line: s.line, text: '' };
      for (const p of pieces(s)) {
        const ws = has(p.text);
        // a short piece about it says more than a long one that mentions it
        const score = ws.length * (3 - Math.min(1.5, p.text.length / 600));
        if (score > best.score) best = { score, words: ws, line: p.line, text: p.text };
      }
      const here = new Set([...head, ...best.words]);
      if (!here.size) continue;
      const score = head.length * 4 + best.score + about.length * 1.5;
      const covered = new Set([...here, ...about]).size / wanted.length;
      found.push({ path: note.path, line: s.line, heading: s.heading, at: best.line, text: best.text, score: score * covered ** 2 });
    }
  }
  return found.sort((x, y) => y.score - x.score).slice(0, max);
};

// ---- Checking

/**
 * What is wrong with the notes, one line each.
 * files: every file in the repo; scripts: package.json's; code: [path, text] of files whose comments may name a note
 */
export const checkNotes = (notes, { files, scripts, code = [] }) => {
  const problems = [];
  const say = (path, line, text) => problems.push(`${path}${line ? `:${line}` : ''}  ${text}`);
  const paths = new Set(files), names = new Set(files.map(f => basename(f)));
  const byPath = new Map(notes.map(n => [n.path, n]));
  const anchors = new Map(notes.map(n => [n.path, new Set(n.sections.map(s => slug(s.heading)))]));
  const skills = new Set(notes.map(n => n.skill).filter(Boolean));

  for (const n of notes) {
    if (n.path === 'CLAUDE.md' && n.lines > MAX_CLAUDE_LINES) say(n.path, 0, `${n.lines} lines, and every session reads it: move the detail to a skill (${MAX_CLAUDE_LINES} at most)`);
    if (n.skill) {
      const top = basename(n.path) === 'SKILL.md';
      const name = top ? n.skill : basename(n.path, '.md');
      const { name: given, description } = n.front;
      const most = top ? MAX_DESCRIPTION.skill : MAX_DESCRIPTION.topic;
      if (!given || !description) say(n.path, 1, 'needs front matter: a name, and a description that says what is in it');
      else {
        if (n.raw?.some(l => /^\w+: [^"].*: /.test(l))) say(n.path, 3, 'a description with a colon in it goes in double quotes');
        if (given !== name) say(n.path, 2, `its name is "${given}", but the file is "${name}"`);
        if (description.length > most) say(n.path, 3, `the description is ${description.length} characters; keep it under ${most}`);
      }
      if (top && n.lines > MAX_SKILL_LINES) say(n.path, 0, `${n.lines} lines, and it is read whole every time: move a subject to a file of its own (${MAX_SKILL_LINES} at most)`);
      const index = byPath.get(`${SKILLS}${n.skill}/SKILL.md`);
      if (!top && index && !index.prose.some(p => p.text.includes(`](${basename(n.path)}`))) say(index.path, 0, `doesn't link to ${basename(n.path)}`);
    }
    for (const { line, text } of n.prose) {
      for (const [, link] of text.matchAll(/\]\(([^)\s]+)\)/g)) {
        if (/^[a-z]+:/.test(link)) continue;
        const [file, anchor] = link.split('#');
        const to = file ? normalize(join(dirname(n.path), file)) : n.path;
        if (!paths.has(to) && !files.some(f => f.startsWith(`${to.replace(/\/$/, '')}/`))) say(n.path, line, `links to ${link}, which isn't there`);
        else if (anchor && anchors.has(to) && !anchors.get(to).has(decodeURIComponent(anchor))) say(n.path, line, `links to ${link}, but that file has no such heading`);
      }
      for (const [, file] of text.matchAll(/`([\w./@-]+\.(?:tsx?|mjs|js|css|py|md|json|swift|html))`/g)) {
        if (file in NOT_HERE || file.startsWith('node_modules/') || /^[\w-]+(\.[\w-]+)+\//.test(file)) continue; // a web address
        if (!names.has(basename(file))) say(n.path, line, `names ${file}, which isn't in the repo`);
      }
      for (const [, script] of text.matchAll(/`npm run ([\w:-]+)/g)) if (!scripts.includes(script)) say(n.path, line, `names npm run ${script}, which package.json doesn't have`);
    }
  }

  // "the `x` skill, y.md, section 3", which often runs over a line's end, in a note or in a comment in the code
  for (const [path, text] of [...notes.map(n => [n.path, n.prose.map(p => p.text).join('\n')]), ...code]) {
    const flat = text.replace(/\n\s*(?:\*|\/\/|#)? ?/g, ' ');
    const own = byPath.get(path)?.skill;
    for (const m of flat.matchAll(/`([a-z][a-z-]*)`(?: skill)?,? \(?`?([a-z][\w-]*\.md)`?(?:,? sections? (\d+))?/g)) {
      if (!skills.has(m[1])) continue;
      const to = byPath.get(`${SKILLS}${m[1]}/${m[2]}`);
      if (!to) say(path, 0, `says ${m[2]} is in the ${m[1]} skill, and it isn't`);
      else if (m[3] && !to.sections.some(s => s.heading.startsWith(`${m[3]}. `))) say(path, 0, `says ${m[1]}'s ${m[2]} has a section ${m[3]}, and it hasn't`);
    }
    for (const m of flat.matchAll(/`([a-z][a-z-]*)`(?: skill)?,? \(?section (\d+)/g)) {
      const to = skills.has(m[1]) && byPath.get(`${SKILLS}${m[1]}/SKILL.md`);
      if (to && !to.sections.some(s => s.heading.startsWith(`${m[2]}. `))) say(path, 0, `says the ${m[1]} skill has a section ${m[2]}, and it hasn't`);
    }
    for (const m of flat.matchAll(/(?<!skill, )`([a-z][\w-]*\.md)`(?:\]\([^)]*\))?,? \(?section (\d+)/g)) {
      const to = own && byPath.get(`${SKILLS}${own}/${m[1]}`);
      if (to && !to.sections.some(s => s.heading.startsWith(`${m[2]}. `))) say(path, 0, `says ${m[1]} has a section ${m[2]}, and it hasn't`);
    }
  }

  // A script nobody wrote down is one nobody finds
  const said = notes.flatMap(n => n.prose.map(p => p.text)).concat(notes.flatMap(n => n.sections.flatMap(s => s.body))).join('\n');
  for (const f of files) {
    if (!/^(scripts|\.claude\/skills)\/.*\.(mjs|js|py|swift|sh)$/.test(f) || /\.test\./.test(f)) continue;
    if (!said.includes(basename(f))) say(f, 0, 'no note says what this script is for');
  }
  return [...new Set(problems)];
};

// ---- Run by hand

const main = () => {
  const git = (...a) => execFileSync('git', a, { encoding: 'utf8' }).split('\n').filter(f => f && existsSync(f));
  const files = [...new Set(git('ls-files', '--cached', '--others', '--exclude-standard'))].sort();
  const read = (f) => readFileSync(f, 'utf8');
  const notes = files.filter(f => /^(CLAUDE|README)\.md$/.test(f) || (f.startsWith(SKILLS) && f.endsWith('.md'))).map(f => parseNote(f, read(f)));
  const args = process.argv.slice(2);

  if (args.includes('--check')) {
    const scripts = Object.keys(JSON.parse(read('package.json')).scripts);
    const code = files.filter(f => /^(src|functions|scripts|\.github|\.claude)\/.*\.(tsx?|m?js|css|py|yml)$/.test(f) && !/\.test\./.test(f)).map(f => [f, read(f)]);
    const problems = checkNotes(notes, { files, scripts, code });
    if (!problems.length) return console.log(`notes: ok (${notes.length} files)`);
    console.log(`${problems.map(p => `✗ ${p}`).join('\n')}\n\nnotes: ${problems.length} to fix. The wrap-up skill says how the notes are kept.`);
    process.exitCode = 1;
  } else if (args.length) {
    const found = findNotes(notes, args.join(' '));
    if (!found.length) return console.log('notes: nothing about that. Try fewer or other words.');
    for (const f of found) {
      const text = f.text.length > 150 ? `${f.text.slice(0, 149)}…` : f.text;
      console.log(`${f.path}:${f.line}  ${f.heading}${text ? `\n    ${f.at}: ${text}` : ''}`);
    }
  } else {
    let last;
    for (const n of notes.filter(x => x.skill).sort((a, b) => a.skill.localeCompare(b.skill) || (basename(b.path) === 'SKILL.md') - (basename(a.path) === 'SKILL.md'))) {
      if (n.skill !== last) console.log(`${last ? '\n' : ''}${n.skill}/`);
      last = n.skill;
      const d = n.front.description ?? '(no description)';
      console.log(`  ${basename(n.path)} (${n.lines} lines)  ${basename(n.path) === 'SKILL.md' ? d.split(/(?<=\.) /)[0] : d}`);
    }
  }
};
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
