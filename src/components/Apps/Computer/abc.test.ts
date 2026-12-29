import { describe, expect, it } from 'vitest';
import { playOrder, readKey, readTune } from './abc';
import { follow, stepsOf, type Mark } from './pieces';

// Every tune here is made up for the test
const read = (abc: string, type = 'reel', key = 'Cmajor') => readTune('t', { name: 'Test', type, key, abc })!;
const marks = (abc: string, type?: string, key?: string): Mark[] => read(abc, type, key).voices[0].bars.flat();
const notes = (abc: string, key?: string) => marks(abc, 'reel', key).map(m => m.notes.at(-1)?.note);
const longs = (abc: string, type?: string) => marks(abc, type).map(m => +m.long.toFixed(3));

describe('readKey', () => {
  it('counts the sharps and flats, whatever the mode', () => {
    const keys = { Cmajor: 0, Gmajor: 1, Dmajor: 2, Eminor: 1, Aminor: 0, Edorian: 2, Adorian: 1, Dmixolydian: 1, Amixolydian: 2, Fmajor: -1, Bbmajor: -2, Gminor: -2, Ddorian: 0, 'F#minor': 3, Em: 1, 'A min': 0, D: 2, nonsense: 0 };
    for (const [key, count] of Object.entries(keys)) expect([key, readKey(key)]).toEqual([key, count]);
  });
});

describe('readTune', () => {
  it('reads the letters and their octaves', () => {
    expect(notes("C, C c c' B")).toEqual([48, 60, 72, 84, 71]);
  });
  it('reads lengths, and those with a dot, a slash or the time of the one beside', () => {
    expect(longs('A A2 A3 A4 A/ A/2 A// A3/2')).toEqual([0.5, 1, 1.5, 2, 0.25, 0.25, 0.125, 0.75]);
    expect(longs('A>B A<B A2>B2 A>>B')).toEqual([0.75, 0.25, 0.25, 0.75, 1.5, 0.5, 0.75, 0.125, 0.125]);
  });
  it('prints an odd length as a few tied', () => {
    const five = marks('A5 B');
    expect(five.map(m => [m.long, m.tied])).toEqual([[2, true], [0.5, false], [0.5, false]]);
  });
  it('squeezes a triplet, and says so over it', () => {
    const three = marks('(3ABc d2');
    expect(three.map(m => +m.long.toFixed(3))).toEqual([0.333, 0.333, 0.333, 1]);
    expect(three[0]).toMatchObject({ shown: 0.5, tuplet: { figure: 3, marks: 3 } });
    expect(three[1].tuplet).toBeUndefined();
    expect(three[3].at).toBeCloseTo(1);
  });
  it('sharpens what the key does, and prints only what it doesn’t', () => {
    expect(notes('F c f', 'Dmajor')).toEqual([66, 73, 78]);
    expect(notes('B E', 'Bbmajor')).toEqual([70, 63]);
    const bent = marks('=F F ^G|F _B', 'reel', 'Gmajor').map(m => [m.notes[0].note, m.notes[0].sign]);
    // A sign lasts to the end of its bar, printed once, and the next bar begins afresh
    expect(bent).toEqual([[65, 'natural'], [65, undefined], [68, 'sharp'], [66, undefined], [70, 'flat']]);
  });
  it('joins what is written without a space', () => {
    expect(marks('AB cd e2').map(m => !!m.joined)).toEqual([true, false, true, false, false]);
  });
  it('reads chords and rests, and leaves out names, ornaments and words', () => {
    const all = marks('"Am"~A{cd}B !trill![CEG]2 z .d % a remark\n');
    expect(all.map(m => m.notes.map(n => n.note))).toEqual([[69], [71], [60, 64, 67], [], [74]]);
  });
  it('ties the same note, and takes a tie between two others for a slur', () => {
    expect(marks('A2-A2|A2-B2').map(m => m.tied)).toEqual([true, false, false, false]);
    expect(stepsOf(read('A2-|A2 B2')).map(s => s.notes)).toEqual([[69], [71]]);
  });
  it('takes a lone ! for the end of a line, as older tunes do', () => {
    expect(notes('A2 B2|! c2 d2|!')).toEqual([69, 71, 72, 74]);
  });
  it('counts a tune as its kind is counted, or as it says', () => {
    expect(read('A3 B3', 'jig')).toMatchObject({ time: [6, 8], beats: 3, by: 'Traditional jig' });
    expect(read('A3', 'slip jig').beats).toBe(4.5);
    expect(read('A2', 'polka').time).toEqual([2, 4]);
    expect(read('A2', 'strathspey').time).toEqual([4, 4]);
    expect(read('M:3/4\nL:1/4\nABc')).toMatchObject({ time: [3, 4], voices: [{ bars: [[{ long: 1 }, { long: 1 }, { long: 1 }]] }] });
  });
  it('has nothing to show for what isn’t a tune, or isn’t on a piano', () => {
    for (const abc of ['', '|:|', '???', '%A', "c'''''"]) expect(read(abc)).toBeUndefined();
  });
  it('always comes to an end, whatever it is given', () => {
    for (const abc of ['A0', 'A/0', 'A99999999', '(9A', '(0A', '|1|2|1|2A:|:|:|', '[[[A]', 'A>', '>A', 'L:0\nA', 'M:0/0\nA']) expect(() => read(abc)).not.toThrow();
  });
});

describe('repeats', () => {
  const order = (abc: string) => read(abc).order;
  it('plays each part twice', () => expect(order('|:A2|B2:|:c2|d2:|')).toEqual([0, 1, 0, 1, 2, 3, 2, 3]));
  it('goes back to the start of a part that doesn’t say where it starts', () => {
    expect(order('A2|B2:|c2|d2:|')).toEqual([0, 1, 0, 1, 2, 3, 2, 3]);
    expect(order('A2|B2||c2|d2:|')).toEqual([0, 1, 2, 3, 2, 3]);
  });
  it('takes the first ending, then the second', () => {
    expect(order('|:A2|1B2:|2c2||d2|')).toEqual([0, 1, 0, 2, 3]);
    expect(order('|:A2|[1B2|c2:|[2d2|e2:|:f2:|')).toEqual([0, 1, 2, 0, 3, 4, 5, 5]);
  });
  it('is once through without any, and never for ever', () => {
    expect(order('A2|B2|c2|]')).toEqual([0, 1, 2]);
    expect(playOrder([{ from: true, to: true, ending: [2] }])).toEqual([]);
  });
  it('can be followed by playing it, repeats and all', () => {
    const steps = stepsOf(read('|:G2 AB|1c2 G2:|2c4||'));
    expect(steps.map(s => s.notes[0])).toEqual([67, 69, 71, 72, 67, 67, 69, 71, 72]);
    expect(steps.reduce((now, s) => follow(steps, now, s.notes[0]), 0)).toBe(steps.length);
  });
});
