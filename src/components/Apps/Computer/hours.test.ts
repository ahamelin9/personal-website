import { describe, expect, it } from 'vitest';
import { HOURS, SHOWN, WHIRL, boxesIn, handsAt, hourAfter, isSkyAt, lampsAt, morse, packWorn, skyAt, skyTowards, unpackWorn, whirlLeft } from './hours';

describe('the time of day', () => {
  it('goes sunrise, day, sunset, night, and round again', () => {
    expect(hourAfter('sunrise')).toBe('day');
    expect(hourAfter('day')).toBe('sunset');
    expect(hourAfter('sunset')).toBe('night');
    expect(hourAfter('night')).toBe('sunrise');
  });
  it('gets there from any of them', () => {
    for (const from of HOURS) for (const to of HOURS) {
      let sky = skyAt(from);
      for (let i = 0; i < 12; i++) sky = skyTowards(sky, to, 0.1);
      expect(isSkyAt(sky, to)).toBe(true);
    }
  });
  it('never shows the colours of the evening in the morning', () => {
    let sky = skyAt('night');
    for (let i = 0; i < 12; i++) {
      sky = skyTowards(sky, 'sunrise', 0.1);
      expect(sky.rise).toBe(1);
    }
    for (let i = 0; i < 12; i++) {
      sky = skyTowards(sky, 'day', 0.1);
      expect(sky.rise).toBe(1);
    }
    expect(skyTowards(sky, 'sunset', 0.1).rise).toBe(0);
  });
  it('has the lights on whenever it isn’t day', () => {
    expect(HOURS.filter(hour => lampsAt(skyAt(hour)) > 0.5)).toEqual(['sunrise', 'sunset', 'night']);
    expect(lampsAt(skyAt('day'))).toBe(0);
  });
});

describe('the hands', () => {
  it('tell the time', () => {
    const { hour, minute, second } = handsAt(new Date(2026, 5, 1, 15, 30, 45), 8);
    expect(hour * 12).toBeCloseTo(3 + 30.75 / 60);
    expect(minute * 60).toBeCloseTo(30.75);
    expect(second * 60).toBeCloseTo(45);
  });
  it('beat as a watch does', () => {
    const at = (ms: number) => handsAt(new Date(2026, 5, 1, 9, 0, 1, ms), 8).second * 60;
    expect(at(0)).toBeCloseTo(1);
    expect(at(124)).toBeCloseTo(1);
    expect(at(125)).toBeCloseTo(1.125);
  });
  it('whirl round to where they were', () => {
    expect(whirlLeft(WHIRL.hours, 0)).toBe(WHIRL.hours);
    expect(whirlLeft(WHIRL.hours, 1)).toBe(0);
    const now = new Date(2026, 5, 1, 0, 10), still = handsAt(now, 6), whole = handsAt(now, 6, WHIRL.hours);
    expect(whole.hour).toBeCloseTo(still.hour);
    expect(whole.minute).toBeCloseTo(still.minute);
    // Before midnight too, never less than nothing
    expect(handsAt(now, 6, 5).hour).toBeCloseTo((7 + 10 / 60) / 12);
  });
  it('are at ten past ten in the drawer', () => {
    expect(SHOWN.hour * 12).toBeCloseTo(10.15);
    expect(SHOWN.minute * 60).toBeCloseTo(9);
  });
});

describe('what the seconds hand says', () => {
  it('is hello', () => {
    const marks = morse('hello'), dot = marks[0][1];
    const said = marks.map(([a, b], i) => ((b - a) / dot > 2 ? '-' : '.') + (i + 1 < marks.length && (marks[i + 1][0] - b) / dot > 2 ? ' ' : '')).join('');
    expect(said).toBe('.... . .-.. .-.. ---');
    expect(marks[0][0]).toBe(0);
    expect(marks.at(-1)![1]).toBe(1);
  });
});

describe('the watch on the wall', () => {
  const dials = { field: 1, classic: 5 };
  it('is remembered', () => {
    expect(unpackWorn(packWorn({ id: 'classic', dial: 3 }), dials)).toEqual({ id: 'classic', dial: 3 });
  });
  it('is the first when nothing was chosen, or something that isn’t there', () => {
    for (const stored of [null, '', 'sundial 0', 'toString 0']) expect(unpackWorn(stored, dials)).toEqual({ id: 'field', dial: 0 });
    for (const stored of ['classic', 'classic 5', 'classic -1', 'classic x']) expect(unpackWorn(stored, dials)).toEqual({ id: 'classic', dial: 0 });
  });
});

describe('the boxes in the drawer', () => {
  it('fit, however many there are, and none on another', () => {
    for (let count = 1; count <= 9; count++) {
      const { size, out, at } = boxesIn(count, 15);
      expect(at).toHaveLength(count);
      for (const [x, back] of at) {
        expect(Math.abs(x) + size / 2).toBeLessThan(7.5);
        expect(back + size / 2).toBeLessThan(out);
      }
      for (const [i, a] of at.entries()) for (const b of at.slice(i + 1)) expect(Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]))).toBeGreaterThan(size);
      // The drawer is this deep
      expect(out).toBeLessThan(20);
    }
  });
});
