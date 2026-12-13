import type { GameEvent } from './sim/types';

let audio: AudioContext | null = null;
let muted = false;
export const isMuted = (): boolean => muted;
export function setMuted(m: boolean): void { muted = m; }

/** Browsers only allow sound after a key press or click, so call this from one. */
export function wakeAudio(): void {
  try { audio ??= new AudioContext(); void audio.resume(); } catch { audio = null; }   // no sound is fine
}

function beep(from: number, length: number, type: OscillatorType, volume: number, to = 0, wait = 0): void {
  if (muted || !audio) return;
  const o = audio.createOscillator(), v = audio.createGain(), t = audio.currentTime + wait;
  o.type = type;
  o.frequency.setValueAtTime(from, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + length);
  v.gain.setValueAtTime(0.0001, t);
  v.gain.linearRampToValueAtTime(volume, t + 0.008);
  v.gain.exponentialRampToValueAtTime(0.0001, t + length);
  o.connect(v).connect(audio.destination);
  o.start(t);
  o.stop(t + length);
}
const tune = (...notes: number[]): void => notes.forEach((f, i) => beep(f, 0.22, 'triangle', 0.07, 0, i * 0.09));

export function play(e: GameEvent): void {
  switch (e.type) {
    case 'jump': return beep(300, 0.16, 'triangle', 0.06, 640);
    case 'land': return beep(140, 0.08, 'sine', 0.08);
    case 'stay': return tune(392, 330);
    case 'lost': beep(220, 0.35, 'triangle', 0.09, 70); return beep(90, 0.2, 'sine', 0.1);
    case 'born': return beep(440, 0.14, 'triangle', 0.06, 880);
    case 'checkpoint': return beep(600, 0.14, 'triangle', 0.05, 900);
    case 'button': return beep(520, 0.12, 'square', 0.03, 700);
    case 'gate': return beep(180, 0.25, 'triangle', 0.05, 240);
    case 'refused': return beep(160, 0.12, 'square', 0.03);
    case 'fire': return beep(120, 0.12, 'sine', 0.05, 60);
    case 'won': return tune(523, 659, 784, 1047, 1319);
    case 'out': return tune(392, 330, 262, 196);
  }
}
