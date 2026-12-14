import { beforeEach, describe, expect, test, vi } from 'vitest';

/** Just enough of the browser's sound to count notes, and to break like a phone does. */
class FakeAudio {
  static made: FakeAudio[] = [];
  static stuck = false;
  state = 'suspended'; currentTime = 0; destination = {}; sampleRate = 100; notes = 0;
  constructor() { FakeAudio.made.push(this); }
  resume() { if (!FakeAudio.stuck) this.state = 'running'; return Promise.resolve(); }
  suspend() { this.state = 'suspended'; return Promise.resolve(); }
  close() { this.state = 'closed'; return Promise.resolve(); }
  private dial = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {}, cancelScheduledValues() {} });
  private node = () => ({ gain: this.dial(), frequency: this.dial(), connect: (to: unknown) => to, disconnect() {}, start() {}, stop() {} });
  createGain() { return this.node(); }
  createOscillator() { this.notes++; return this.node(); }
}
type Audio = typeof import('../src/audio');
let a: Audio;
const now = () => FakeAudio.made.at(-1)!;
const heard = (what: () => void): number => { const before = now().notes; what(); return now().notes - before; };
const jump = () => a.play({ type: 'jump', x: 0, y: 0, z: 0 });
const tune = () => { now().currentTime += 0.5; a.music('water'); };

beforeEach(async () => {
  vi.resetModules(); vi.useFakeTimers();
  FakeAudio.made = []; FakeAudio.stuck = false;
  vi.stubGlobal('AudioContext', FakeAudio); vi.stubGlobal('document', { hidden: false });
  a = await import('../src/audio');
  a.wakeAudio();
});

describe('two switches', () => {
  test.each([[true, true], [true, false], [false, true], [false, false]])('sounds %s, music %s: each is heard only by its own switch', (sounds, music) => {
    a.setSounds(sounds); a.setMusic(music);
    expect(heard(jump) > 0).toBe(sounds);
    expect(heard(tune) > 0).toBe(music);
  });
  test('turning one off and on leaves the other as it was, and brings its own back', () => {
    a.setMusic(false); a.setSounds(false); a.setSounds(true);
    expect(heard(jump)).toBeGreaterThan(0);
    expect(heard(tune)).toBe(0);
    a.setMusic(true);
    expect(heard(tune)).toBeGreaterThan(0);
  });
});

test('if the phone will not give the sound back, the next press starts afresh', () => {
  a.hush(true); FakeAudio.stuck = true; a.hush(false);
  a.wakeAudio(); vi.advanceTimersByTime(1000);
  FakeAudio.stuck = false; FakeAudio.made[0].resume = () => Promise.resolve();
  a.wakeAudio();
  expect(FakeAudio.made.length).toBe(2);
  expect(heard(jump)).toBeGreaterThan(0);
  expect(heard(tune)).toBeGreaterThan(0);
});
test('sound that is working is never replaced', () => {
  for (let i = 0; i < 5; i++) { a.wakeAudio(); vi.advanceTimersByTime(1000); }
  expect(FakeAudio.made.length).toBe(1);
});
