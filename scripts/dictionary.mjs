// Makes public/dictionary/: what the small computer's Dictionary looks words up
// in, and the words its Word Processor takes as a guess. The files are in the
// repo and never go stale, so this is only to be run again to change them:
//
//   npm pack wordnet-db an-array-of-english-words   (and unpack each)
//   node scripts/dictionary.mjs <wordnet-db folder> <an-array-of-english-words folder>
//
// The meanings are WordNet 3.1's (Princeton) and the words the Letterpress list's;
// both allow this with their notices, which are kept in LICENSES.txt beside them.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const [wordnet, english] = process.argv.slice(2);
if (!english) throw new Error('Usage: node scripts/dictionary.mjs <wordnet-db folder> <an-array-of-english-words folder>');
const OUT = fileURLToPath(new URL('../public/dictionary/', import.meta.url));
const read = (folder, file) => readFileSync(join(folder, file), 'utf8');

/** Meanings for a word, and for a kind of word, at the most */
const MOST = 4, EACH = 3, LONGEST = 160;
/** WordNet says so of a meaning that is a slur, or crude: that meaning is left out, and the word too if it has no other */
const CRUDE = /\b(slurs?|offensive\b.*\b(terms?|names?|words?|slang)|sometimes offensive|obscene (terms?|words?)|vulgar (terms?|slang|names?)|disparaging (terms?|names?)|derogatory|insulting terms?)\b/i;
/** Family friendly (Alex, 2026-12-30): no meaning to do with sex, whoever it is about. How plants and animals make more of themselves is all right */
const GROWN_UP = /\b(?!asexual)\w*sexual\w*(?! reproduc| (cell|organism|generation|spore))|\b(sex (act|acts|organs?|crimes?|worker|appeal|drive)|(have|having|had) sex|intercourse|genital\w*|masturbat\w*|prostitut\w*|brothel|lewd\w*|lust|lustful\w*|lascivious\w*|erotic\w*|orgasm\w*|coitus|copulat\w*|porno\w*|penis|vagina\w*|vulva|clitoris|scrotum|testicles?|semen|ejaculat\w*|incest\w*|rapes?|raped|rapist|nymphomania\w*|homosexual\w*|lesbians?|transvest\w*|pederast\w*|strip ?tease\w*|nude|naked|breasts of a woman|woman's breasts?|condoms?|contracepti\w*|venereal)\b/i;
/** Left out whatever else they may mean: slurs, and swear words nobody needs explained on this site */
const OUT_ALTOGETHER = new Set(`arse arsehole ass asshole bastard bitch bitchy bullshit bunghole chinaman chink cock cocksucker coolie cooly coon crap cum cunt dago darkey darkie darky dick dickhead dyke fag faggot
  fuck fucker fucking ginzo gip gook greaseball gringo gyp homo honkey honkie honky horseshit injun jap kaffir kafir kike kraut mick minge motherfucker nance negro nigger nookie nooky papist pecker picaninny
  piccaninny pickaninny piss poof pouf prick pussy redskin retard sheeny shegetz shiksa shikse shit shite shitty shtup slut rape sex sexed sexes sexier sexily sexy spic spick spik squaw tit tits tranny turd twat wank wanker wetback whitey whore wog wop yid
  bastardisation bastardise bastardised bastardization bastardize bastardized bastardly bastardy bimbo bitchery bitchiness boob bugger chickenshit concubinage concubine courtesan crapper crappy cretin
  cretinism cretinous eunuch fart farting fuckhead fuckup gigolo gypsy harem hermaphrodite hermaphroditic hermaphroditism horny hussy lewdness libidinal masochist masochistically midget mongolism mongoloid mulatto
  negroid octoroon orgiastic orgy phallic pimp pissed pisser pissing quadroon retarded sadomasochism sadomasochist salaciousness salacity shithead shitless shitlist shitter shitting sluttish sluttishness
  smut smuttily smuttiness smutty sodom sodomise sodomize spastic strumpet trollop voyeuristic voyeuristically whoremaster whoremonger whoreson`.split(/\s+/));
/** Little words it leaves out, as they name nothing, and a few it is too grown-up about. These are ours */
const LITTLE = {
  a: 'x|one, but no particular one', an: 'x|a, before a vowel sound', the: 'x|the one already spoken of or known',
  and: 'c|as well as; joins two things', or: 'c|joins things of which only one is meant', but: 'c|yet; except', if: 'c|on condition that', because: 'c|for the reason that',
  although: 'c|even though', though: 'c|even if; however', unless: 'c|except if', until: 'p|up to the time that', since: 'p|from then until now; because', while: 'c|during the time that',
  of: 'p|belonging to; made from', to: 'p|towards; as far as', for: 'p|meant to help or be given to', with: 'p|together; having; using', without: 'p|not having', from: 'p|starting at',
  into: 'p|to the inside of', onto: 'p|to a place on top of', upon: 'p|on', at: 'p|in the place or time of', against: 'p|touching and leaning on; opposed to', among: 'p|in the middle of; one of',
  between: 'p|in the space separating two things', during: 'p|all through a time', towards: 'p|in the direction of', toward: 'p|in the direction of', beyond: 'p|on the far side of', despite: 'p|even with that being so', per: 'p|for each',
  you: 'o|the one being spoken to', he: 'o|a man, boy or male animal already spoken of', she: 'o|a woman, girl or female animal already spoken of', we: 'o|the speaker and others', they: 'o|the ones already spoken of, or a person of any gender', them: 'o|they, when something happens to them',
  him: 'o|he, when something happens to him', us: 'o|we, when something happens to us', me: 'o|I, when something happens to me', my: 'x|belonging to me', your: 'x|belonging to you', her: 'x|belonging to a woman or girl; she, when something happens to her', his: 'x|belonging to him', its: 'x|belonging to it', our: 'x|belonging to us', their: 'x|belonging to them',
  this: 'x|the one near at hand', that: 'x|the one further off, or already spoken of', these: 'x|the ones near at hand', those: 'x|the ones further off', who: 'o|what or which person', what: 'o|which thing', which: 'x|what one, out of several', whose: 'x|belonging to which person',
  when: 'r|at what time', where: 'r|in what place', why: 'r|for what reason', how: 'r|in what way', could: 'v|was able to; might', would: 'v|was going to; might, if', should: 'v|ought to', shall: 'v|is going to', might: 'v|is possible, but not certain; also a noun: great strength',
  myself: 'o|me, and nobody else', yourself: 'o|you, and nobody else', himself: 'o|him, and nobody else', herself: 'o|her, and nobody else', itself: 'o|it, and nothing else', themselves: 'o|them, and nobody else', someone: 'o|a person, not said which', somebody: 'o|a person, not said which', something: 'o|a thing, not said what', anyone: 'o|any person at all', anybody: 'o|any person at all', anything: 'o|a thing of any kind', everyone: 'o|every person', everybody: 'o|every person', everything: 'o|all things', nobody: 'o|no person', whatever: 'o|no matter what', whether: 'c|if; says there are two ways it could be', whoever: 'o|any person who', yes: 'i|says that it is so', hello: 'i|a greeting', spore: 'n|a tiny speck that ferns, mosses and mushrooms make new ones from', amoeba: 'n|a tiny living thing of a single cell, which changes its shape to move',
  ameba: 'n|another spelling of amoeba', cupid: 'n|the Roman god of love, a winged boy with a bow and arrows', naked: 'a|with nothing on; uncovered'
};

const words = new Set(JSON.parse(read(english, 'index.json')).filter(w => /^[a-z]{1,15}$/.test(w)));
for (const w of ['a', 'i']) words.add(w);

/** How often each sense was met in the texts WordNet's makers read, by word and kind */
const met = new Map();
for (const line of read(wordnet, 'dict/index.sense').split('\n')) {
  const [key, , , count] = line.split(' ');
  if (!count || count === '0') continue;
  const [word, rest] = key.split('%'), kind = { 1: 'n', 2: 'v', 3: 'a', 4: 'r', 5: 'a' }[rest[0]];
  met.set(`${word} ${kind}`, (met.get(`${word} ${kind}`) ?? 0) + Number(count));
}
const tidy = gloss => {
  // Examples come in quotes after the meaning
  let text = gloss.split(/;\s*"/)[0].replace(/^"[^"]*"\s*/, '').trim().replace(/[;:,\s]+$/, '').replace(/[’‘`]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ');
  if (text.length > LONGEST) {
    const cut = text.slice(0, LONGEST), at = Math.max(cut.lastIndexOf('; '), cut.lastIndexOf(', '), cut.lastIndexOf(' ('));
    text = (at > 60 ? cut.slice(0, at) : cut.slice(0, cut.lastIndexOf(' ')) + '...').replace(/[;,\s]+$/, '');
  }
  return text;
};
const found = new Map();
for (const [kind, name] of [['n', 'noun'], ['v', 'verb'], ['a', 'adj'], ['r', 'adv']]) {
  const data = readFileSync(join(wordnet, `dict/data.${name}`));
  for (const line of read(wordnet, `dict/index.${name}`).split('\n')) {
    const parts = line.trim().split(' '), word = parts[0];
    if (!words.has(word)) continue;
    const many = Number(parts[2]), senses = parts.slice(-many).map(at => {
      const from = Number(at), row = data.subarray(from, data.indexOf(10, from)).toString('utf8');
      return { gloss: row.slice(row.indexOf(' | ') + 3).trim(), row };
    });
    // "Name of a person" senses are of no use under a plain word
    const list = senses.filter(s => !CRUDE.test(s.gloss) && !GROWN_UP.test(s.gloss) && !/ @i /.test(s.row)).slice(0, EACH).map(s => tidy(s.gloss)).filter(Boolean);
    if (list.length) found.set(word, [...(found.get(word) ?? []), { kind, count: met.get(`${word} ${kind}`) ?? 0, list }]);
  }
}
const shelf = {};
const put = (word, meanings) => { (shelf[word[0]] ??= {})[word] = meanings; };
for (const [word, kinds] of found) {
  if (word in LITTLE || OUT_ALTOGETHER.has(word)) continue;
  kinds.sort((a, b) => b.count - a.count);
  // The commonest kind of word first, but something of each
  const spare = Math.max(1, MOST - (kinds.length - 1));
  put(word, kinds.flatMap(({ kind, list }, i) => list.slice(0, i ? 1 : spare).map(text => `${kind}|${text}`)).slice(0, MOST));
}
for (const [word, text] of Object.entries(LITTLE)) put(word, [text]);

mkdirSync(OUT, { recursive: true });
let size = 0, many = 0;
for (const [letter, entries] of Object.entries(shelf)) {
  const sorted = Object.keys(entries).sort(), text = `{\n${sorted.map(w => `${JSON.stringify(w)}:${JSON.stringify(entries[w])}`).join(',\n')}\n}\n`;
  writeFileSync(join(OUT, `${letter}.json`), text);
  size += text.length;
  many += sorted.length;
}
for (const n of [4, 5, 6, 7]) writeFileSync(join(OUT, `guesses-${n}.txt`), [...words].filter(w => w.length === n && !OUT_ALTOGETHER.has(w)).sort().join('') + '\n');
writeFileSync(join(OUT, 'LICENSES.txt'), `The meanings (a.json to z.json) are from WordNet 3.1, shortened and picked over, with a
few dozen little words of this site's own. The words (guesses-4.txt to guesses-7.txt) are from
an-array-of-english-words, which comes from the Letterpress word list. Their notices:

${read(wordnet, 'LICENSE').trim()}

----

${read(english, 'license').trim()}
`);
console.log(`${many} words, ${(size / 1e6).toFixed(1)} MB`);
