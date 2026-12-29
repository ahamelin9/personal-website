import { describe, expect, it } from 'vitest';
import { SHORTEST_PRESS, createSharpness, ease, nearestTurn, stepKey, type KeyMotion } from './motion';

const pressed = (): KeyMotion => ({ down: 0, speed: 0, held: true, since: 0 });
/** Runs a key for a while; how high and how low it went, and whether it came to rest */
const run = (key: KeyMotion, seconds: number, { calm = false, dt = 1 / 60 } = {}) => {
  let low = key.down, high = key.down, moving = true;
  for (let t = 0; t < seconds && moving; t += dt) {
    moving = stepKey(key, dt, calm);
    low = Math.min(low, key.down);
    high = Math.max(high, key.down);
  }
  return { low, high, moving };
};

describe('a key', () => {
  it('goes all the way down within 60 ms and rests there while held', () => {
    const key = pressed();
    run(key, 0.06);
    expect(key.down).toBeGreaterThan(0.95);
    expect(run(key, 1).moving).toBe(false);
    expect(key.down).toBe(1);
  });

  it('comes back to rest when let go, a hair past the top on the way', () => {
    const key = pressed();
    run(key, 1);
    key.held = false;
    const back = run(key, 1);
    expect(back.moving).toBe(false);
    expect(key.down).toBe(0);
    expect(back.low).toBeLessThan(-0.01);
    expect(back.low).toBeGreaterThan(-0.2);
  });

  it('does not bounce with reduced motion', () => {
    const key = pressed();
    run(key, 1);
    key.held = false;
    expect(run(key, 1, { calm: true }).low).toBeGreaterThan(-0.005);
    expect(key.down).toBe(0);
  });

  it('goes right down even for a tap let go at once', () => {
    const key = { ...pressed(), held: false };
    expect(run(key, 1).high).toBeGreaterThan(0.95);
    expect(key.down).toBe(0);
    expect(key.since).toBeGreaterThan(SHORTEST_PRESS);
  });

  it('stays in bounds at a slow frame rate', () => {
    const key = pressed();
    expect(run(key, 1, { dt: 0.05 }).high).toBeLessThanOrEqual(1);
    key.held = false;
    expect(run(key, 1, { dt: 0.05 }).low).toBeGreaterThan(-0.2);
  });
});

describe('the view', () => {
  it('eases to its goal and stops exactly there', () => {
    let v = 0;
    for (let i = 0; i < 200; i++) v = ease(v, 2, 12, 1 / 60);
    expect(v).toBe(2);
  });

  it('takes the same path whatever the frame rate', () => {
    expect(ease(ease(0, 1, 5, 0.01), 1, 5, 0.01)).toBeCloseTo(ease(0, 1, 5, 0.02));
  });

  it('goes home the short way round', () => {
    expect(nearestTurn(0, 6)).toBeCloseTo(Math.PI * 2);
    expect(nearestTurn(0, 1)).toBeCloseTo(0);
    expect(nearestTurn(0.5, -13)).toBeCloseTo(0.5 - Math.PI * 4);
  });
});

describe('how sharply it is drawn while it moves', () => {
  const pictures = (count: number, seconds: number, sharpness = createSharpness()) => {
    for (let i = 0; i < count; i++) sharpness.took(seconds);
    return sharpness;
  };

  it('stays full where pictures come in time, with a slow one now and then', () => {
    const sharpness = createSharpness();
    for (let i = 0; i < 300; i++) sharpness.took(i % 4 ? 1 / 60 : 1 / 15);
    expect(sharpness.share()).toBe(1);
  });

  it('drops a step at a time where they keep coming late, and never under half', () => {
    const sharpness = pictures(12, 1 / 20);
    expect(sharpness.share()).toBe(0.75);
    expect(pictures(12, 1 / 20, sharpness).share()).toBe(0.5);
    expect(pictures(200, 1 / 20, sharpness).share()).toBe(0.5);
  });

  it('stays down once it has dropped, rather than going back and forth', () => {
    expect(pictures(300, 1 / 60, pictures(12, 1 / 20)).share()).toBe(0.75);
  });
});
