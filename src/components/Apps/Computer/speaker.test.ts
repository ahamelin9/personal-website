import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createSpeaker } from './speaker';

/** A browser's sound, as far as speaker.ts can tell: anything may be called on its parts */
const part = (): unknown => new Proxy(() => {}, { get: (_, name) => (name === 'then' ? undefined : part()), apply: () => part(), set: () => true });
class FakeContext {
  static made: FakeContext[] = [];
  state = 'suspended';
  currentTime = 0;
  sampleRate = 48000;
  destination = {};
  tones = 0;
  strings = 0;
  onstatechange?: () => void;
  constructor() { FakeContext.made.push(this); }
  to(state: string) {
    this.state = state;
    this.onstatechange?.();
    return Promise.resolve();
  }
  resume() { return this.to('running'); }
  suspend() { return this.to('suspended'); }
  close() { return this.to('closed'); }
  createOscillator() { this.tones++; return part(); }
  createStereoPanner() { this.strings++; return part(); }
  createGain = part;
  createBufferSource = part;
  createBiquadFilter = part;
  createConvolver = part;
  createDynamicsCompressor = part;
}
const settle = async () => { for (let i = 0; i < 5; i++) await Promise.resolve(); };

describe('the sound', () => {
  let finger = true;
  beforeEach(() => {
    vi.useFakeTimers();
    FakeContext.made = [];
    vi.stubGlobal('AudioContext', FakeContext);
    vi.stubGlobal('OfflineAudioContext', class { createBufferSource = part; startRendering = () => Promise.resolve({}); });
    vi.stubGlobal('AudioBuffer', class { copyToChannel() {} });
    vi.stubGlobal('matchMedia', () => ({ matches: finger }));
    vi.stubGlobal('window', globalThis);
    vi.stubGlobal('navigator', {});
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });
  const started = async () => {
    const speaker = createSpeaker();
    speaker.wake();
    await settle();
    return speaker;
  };

  it('on a phone starts anew at the first press after the browser was left, and that press is heard', async () => {
    finger = true;
    const speaker = await started(), [old] = FakeContext.made;
    speaker.rest(true);
    speaker.rest(false);
    await settle();
    // It says it runs, and may be silent
    expect(old.state).toBe('running');
    speaker.play('bat');
    expect(old.tones).toBe(0);
    speaker.wake();
    speaker.wake();
    await settle();
    expect(FakeContext.made).toHaveLength(2);
    expect(old.state).toBe('closed');
    expect(FakeContext.made[1]).toMatchObject({ state: 'running' });
    expect(FakeContext.made[1].tones).toBeGreaterThan(0);
  });
  it('on a computer goes on with the same one', async () => {
    finger = false;
    const speaker = await started();
    speaker.rest(true);
    speaker.rest(false);
    speaker.wake();
    await settle();
    expect(FakeContext.made).toHaveLength(1);
    speaker.play('bat');
    expect(FakeContext.made[0].tones).toBeGreaterThan(0);
  });
  it('starts anew after a call or Siri took it', async () => {
    finger = false;
    const speaker = await started(), [old] = FakeContext.made;
    void old.to('interrupted');
    speaker.wake();
    await settle();
    expect(FakeContext.made).toHaveLength(2);
    // Closing the old one says nothing about the new
    speaker.wake();
    expect(FakeContext.made).toHaveLength(2);
  });
  it('puts the record on again in the new one, though its clock starts at nought', async () => {
    finger = true;
    const speaker = await started(), [old] = FakeContext.made;
    speaker.record(true);
    expect(old.strings).toBeGreaterThan(0);
    old.currentTime = 500;
    vi.advanceTimersByTime(400);
    speaker.rest(true);
    speaker.rest(false);
    speaker.wake();
    await settle();
    vi.advanceTimersByTime(400);
    expect(FakeContext.made[1].strings).toBeGreaterThan(0);
    speaker.dispose();
  });
});
