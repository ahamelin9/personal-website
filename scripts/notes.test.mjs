import { describe, expect, it } from 'vitest';
import { checkNotes, findNotes, parseNote, slug } from './notes.mjs';

const S = '.claude/skills/';
const front = (name, description = 'What is in it.') => `---\nname: ${name}\ndescription: ${description}\n---\n\n`;
const skill = (body = '') => parseNote(`${S}apis/SKILL.md`, `${front('apis')}# APIs\n\n[nasa.md](nasa.md)\n\n## 1. The services\n\n${body}`);
const nasa = (body = '') => parseNote(`${S}apis/nasa.md`, `${front('nasa')}# NASA\n\n## 1. Limits\n\n${body}`);
const files = [`${S}apis/SKILL.md`, `${S}apis/nasa.md`, 'src/App.tsx'];
const check = (notes, more = {}) => checkNotes(notes, { files, scripts: ['check'], ...more });

describe('slug', () => {
  it('makes the anchor GitHub makes', () => {
    expect(slug("The dev server isn't on the port")).toBe('the-dev-server-isnt-on-the-port');
    expect(slug('`npm run check`: the one command')).toBe('npm-run-check-the-one-command');
    expect(slug("Do Pokémon's forms still work?")).toBe('do-pokémons-forms-still-work');
    expect(slug('Leaflet throws `_leaflet_pos`')).toBe('leaflet-throws-_leaflet_pos');
  });
});

describe('parseNote', () => {
  it('reads the front matter, and no heading inside a code block', () => {
    const n = parseNote(`${S}apis/x.md`, `${front('x', '"Colons: in \\"quotes\\"."')}# X\n\n\`\`\`bash\n# a comment\n\`\`\`\n\n## Two\n`);
    expect(n.front).toEqual({ name: 'x', description: 'Colons: in "quotes".' });
    expect(n.sections.map(s => [s.heading, s.line])).toEqual([['X', 6], ['Two', 12]]);
  });
});

describe('checkNotes', () => {
  it('passes good notes', () => {
    expect(check([skill('See `nasa.md`, section 1, `App.tsx` and `npm run check`.'), nasa('[back](SKILL.md#1-the-services)')])).toEqual([]);
  });

  it('finds a missing file, a missing heading and a link to nothing', () => {
    const found = check([skill(), nasa('[a](gone.md) [b](SKILL.md#nope) `Gone.tsx` `npm run gone`')]).join('\n');
    expect(found).toMatch(/links to gone\.md, which isn't there/);
    expect(found).toMatch(/no such heading/);
    expect(found).toMatch(/names Gone\.tsx/);
    expect(found).toMatch(/npm run gone/);
  });

  it('finds a section number that is out of date, over a line end and in a comment in the code', () => {
    expect(check([skill('Read the `apis` skill,\n`nasa.md`, section 4.'), nasa()])).toHaveLength(1);
    expect(check([skill('Read `apis`,\nsection 7.'), nasa()])).toHaveLength(1);
    expect(check([skill(), nasa()], { code: [['src/a.ts', '/* The `apis` skill,\n * gone.md. */']] })).toEqual(["src/a.ts  says gone.md is in the apis skill, and it isn't"]);
  });

  it('wants front matter that fits the file', () => {
    const bare = parseNote(`${S}apis/nasa.md`, '# NASA\n');
    expect(check([skill(), bare])[0]).toMatch(/needs front matter/);
    expect(check([skill(), parseNote(`${S}apis/nasa.md`, `${front('mars')}# NASA\n`)])[0]).toMatch(/its name is "mars"/);
    expect(check([skill(), parseNote(`${S}apis/nasa.md`, `${front('nasa', 'NASA: news')}# NASA\n`)])[0]).toMatch(/double quotes/);
    expect(check([skill(), parseNote(`${S}apis/nasa.md`, `${front('nasa', 'x'.repeat(400))}# NASA\n`)])[0]).toMatch(/400 characters/);
  });

  it('wants every file in its index, every script written down, and a SKILL.md that is not too long', () => {
    const alone = parseNote(`${S}apis/SKILL.md`, `${front('apis')}# APIs\n`);
    expect(check([alone, nasa()])).toEqual([`${S}apis/SKILL.md  doesn't link to nasa.md`]);
    expect(check([skill(), nasa()], { files: [...files, 'scripts/lost.mjs', 'scripts/lost.test.mjs'] })).toEqual(['scripts/lost.mjs  no note says what this script is for']);
    expect(check([skill('a\n'.repeat(300)), nasa()])[0]).toMatch(/read whole every time/);
    expect(check([skill(), nasa('a\n'.repeat(500))])).toEqual([]);
    expect(check([skill(), nasa(), parseNote('CLAUDE.md', 'a\n'.repeat(151))])[0]).toMatch(/every session reads it/);
  });
});

describe('findNotes', () => {
  const notes = [
    parseNote(`${S}know-how/machines.md`, `${front('machines')}# Machines\n\n## On a real iPhone\n\nThe silent switch mutes sounds.\n\n## In the cloud\n\nPush it. An iPhone is far away.\n`),
    parseNote(`${S}know-how/apps.md`, `${front('apps')}# Apps\n\n## Music\n\nA sound.\n`),
  ];
  it('puts the section with every word first, whatever their endings', () => {
    const [first] = findNotes(notes, 'iPhone sound');
    expect(first).toMatchObject({ heading: 'On a real iPhone', line: 8, at: 10 });
  });
  it('goes by the row or bullet that says most, not by how long a section is', () => {
    const long = parseNote(`${S}know-how/SKILL.md`, `${front('know-how')}# Index\n\n${'| snake | a row |\n| fast | another |\n'.repeat(40)}`);
    const short = parseNote(`${S}know-how/games.md`, `${front('games')}# Games\n\n## Speed\n\n- Tetris: slow.\n- Snake: it got\n  fast.\n`);
    expect(findNotes([long, short], 'snake too fast')[0]).toMatchObject({ heading: 'Speed', at: 11 });
  });
  it('finds nothing for a word that is nowhere', () => {
    expect(findNotes(notes, 'zebra')).toEqual([]);
    expect(findNotes(notes, '')).toEqual([]);
  });
});
