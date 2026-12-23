import { MusicBox, notesAt, tempoFor, BEATS, type Note, type Piece } from './music';
import type { GameEvent, World } from './sim/types';

let audio: AudioContext | null = null;
// Two switches that know nothing of each other: the game's own sounds, and the music.
let soundsOn = true, musicOn = true;
export const areSoundsOn = (): boolean => soundsOn;
export const isMusicOn = (): boolean => musicOn;
export function setSounds(on: boolean): void { soundsOn = on; }
export function setMusic(on: boolean): void { musicOn = on; }

/** Noise that swells and fades, its pitch rising from `low` to `high` and back: wind, flames or a rumble. */
function rush(length: number, volume: number, low = 350, high = 800): void {
  if (!soundsOn || !audio) return;
  const n = Math.floor(audio.sampleRate * length), sound = audio.createBuffer(1, n, audio.sampleRate), data = sound.getChannelData(0), t = audio.currentTime;
  for (let i = 0; i < n; i++) data[i] = Math.random() * 2 - 1;
  const from = audio.createBufferSource(), tone = audio.createBiquadFilter(), v = audio.createGain();
  from.buffer = sound;
  tone.type = 'bandpass'; tone.Q.value = 1.2;
  tone.frequency.setValueAtTime(low, t); tone.frequency.linearRampToValueAtTime(high, t + length * 0.4); tone.frequency.linearRampToValueAtTime(low * 0.85, t + length);
  v.gain.setValueAtTime(0.0001, t); v.gain.linearRampToValueAtTime(volume, t + length * 0.25); v.gain.linearRampToValueAtTime(0.0001, t + length);
  from.connect(tone).connect(v).connect(audio.destination);
  from.start(t);
}

/** Browsers only allow sound after a key press or click, so call this from one. */
export function wakeAudio(): void {
  if (document.hidden) return;
  try {
    // After a call or a locked screen a phone can hold on to the sound for good. Then only starting afresh helps.
    if (audio && stuck) { void audio.close(); audio = bus = null; box.play(null, 0); }
    stuck = false;
    audio ??= new AudioContext();
    const asked = audio;
    void asked.resume();
    setTimeout(() => { if (asked === audio && !document.hidden) stuck = asked.state !== 'running'; }, 500);
  } catch { audio = null; }   // no sound is fine
}
let stuck = false;

function beep(from: number, length: number, type: OscillatorType, volume: number, to = 0, wait = 0): void {
  if (!soundsOn || !audio) return;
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
/** A soft bell, a step higher each time: one for each beacon in the ending. */
export function chime(n: number): void {
  const f = 262 * 2 ** ([0, 2, 4, 7, 9][n % 5] / 12 + Math.floor(n / 5));
  beep(f, 1.1, 'sine', 0.09); beep(f * 2, 0.7, 'sine', 0.035); beep(f * 3, 0.35, 'triangle', 0.012);
}
const tune = (...notes: number[]): void => notes.forEach((f, i) => beep(f, 0.22, 'triangle', 0.07, 0, i * 0.09));

/** On top of the usual tune, for a finish on target. A crown gets a last flourish. */
export function fanfare(crown: boolean): void {
  const chord = (at: number, length: number, ...notes: number[]) => notes.forEach(f => { beep(f, length, 'triangle', 0.045, 0, at); beep(f * 2, length * 0.6, 'sine', 0.02, 0, at); });
  chord(0.55, 0.2, 784, 988, 1175); chord(0.75, 0.2, 784, 988, 1175); chord(0.98, 1.5, 1047, 1319, 1568);
  if (crown) [1568, 1760, 2093, 2637, 3136].forEach((f, i) => beep(f, 0.7, 'sine', 0.04, 0, 1.45 + i * 0.08));
}

export function play(e: GameEvent, world: World = 'water'): void {
  const stone = world === 'lava';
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
    case 'crack': if (stone) { beep(170, 0.07, 'square', 0.04, 90); return beep(130, 0.08, 'square', 0.035, 70, 0.08); } beep(1900, 0.05, 'square', 0.025, 900); return beep(1400, 0.06, 'square', 0.02, 700, 0.07);
    case 'break': if (stone) { rush(0.5, 0.16, 160, 260); return beep(110, 0.25, 'triangle', 0.08, 50); } return [1600, 2100, 1250].forEach((f, i) => beep(f, 0.14, 'triangle', 0.05, f * 0.6, i * 0.04));
    case 'gust': return rush(1.5, 0.11);
    case 'burn': return rush(0.7, 0.16, 2600, 4200);
    case 'flame': return rush(0.7, 0.07, 240, 620);
    case 'rumble': return rush(0.9, 0.12, 70, 150);
    case 'strike': rush(0.8, 0.2, 180, 900); return beep(1300, 0.16, 'square', 0.035, 80);
    case 'tide': return rush(2, 0.2, 90, 200);
    case 'won': return tune(523, 659, 784, 1047, 1319);
    case 'out': return tune(392, 330, 262, 196);
  }
}

// ---- Music ----
const box = new MusicBox();
let bus: GainNode | null = null, loudness = 1;
/** Phones keep playing a page you have left, so go quiet with it. */
export function hush(away: boolean): void { if (audio) void (away ? audio.suspend() : audio.resume()); }

/** One partial of a note: how many times the pitch, how loud, and how long it rings in seconds (0: as long as the note is held). */
type Partial = [times: number, loud: number, ring: number, shape: OscillatorType];
const SOUND: Record<Exclude<Note['voice'], 'drum' | 'tick'>, Partial[]> = {
  box: [[1, 1, 1.4, 'sine'], [3, 0.25, 0.5, 'sine'], [5.4, 0.08, 0.18, 'sine']],
  marimba: [[1, 1, 0.55, 'sine'], [4, 0.22, 0.12, 'sine']],
  bell: [[1, 1, 2.4, 'sine'], [2.76, 0.3, 1.1, 'sine'], [5.4, 0.12, 0.5, 'sine']],
  pluck: [[1, 1, 0.3, 'triangle'], [2, 0.3, 0.14, 'sine']],
  bass: [[1, 1, 0, 'triangle']],
  pad: [[1, 1, 0, 'triangle'], [1.004, 0.7, 0, 'sine']],
};
function sound(ctx: BaseAudioContext, to: AudioNode, n: Note, at: number, step: number): void {
  const part = (f: number, loud: number, length: number, shape: OscillatorType, soft: boolean, end = f) => {
    const o = ctx.createOscillator(), v = ctx.createGain(), rise = soft ? length * 0.3 : 0.006;
    o.type = shape; o.frequency.setValueAtTime(f, at);
    if (end !== f) o.frequency.exponentialRampToValueAtTime(end, at + length);
    v.gain.setValueAtTime(0.0001, at); v.gain.linearRampToValueAtTime(loud, at + rise);
    if (soft) v.gain.linearRampToValueAtTime(0.0001, at + length); else v.gain.exponentialRampToValueAtTime(0.0001, at + length);
    o.connect(v).connect(to); o.start(at); o.stop(at + length);
  };
  if (n.voice === 'drum') return part(150, n.volume, 0.22, 'sine', false, 55);
  if (n.voice === 'tick') { part(5200, n.volume, 0.04, 'square', false); return part(7300, n.volume * 0.7, 0.03, 'square', false); }
  const f = 440 * 2 ** ((n.midi - 69) / 12);
  for (const [times, loud, ring, shape] of SOUND[n.voice]) part(f * times, n.volume * loud, ring || n.length * step * 1.1, shape, n.voice === 'pad');
}

/** Call every frame with what should be playing, and how loud from 0 to 1. `from` jumps to a step of it. */
export function music(piece: Piece | null, loud = 1, from?: number): void {
  if (!audio || audio.state !== 'running') return;
  const now = audio.currentTime, want = musicOn ? piece : null;
  if (want !== box.piece || from !== undefined) {
    // Each piece has its own volume, so the old one fades away under the new.
    const old = bus;
    if (old) { old.gain.cancelScheduledValues(now); old.gain.setTargetAtTime(0, now, want ? 0.2 : 0.04); setTimeout(() => old.disconnect(), 1500); }
    bus = null;
    if (want) { bus = audio.createGain(); bus.gain.value = loudness = loud; bus.connect(audio.destination); }
    box.play(want, now + 0.05, from);
  }
  if (!want || !bus) return;
  if (loud !== loudness) { loudness = loud; bus.gain.setTargetAtTime(loud, now, 0.15); }
  for (const { at, step } of box.due(now)) for (const n of notesAt(want, step)) sound(audio, bus, n, at, 60 / tempoFor(want) / BEATS);
}
/** For measuring loudness by script: a piece as samples, with no speakers involved. */
export async function recordMusic(piece: Piece, seconds: number, from = 0): Promise<Float32Array> {
  const ctx = new OfflineAudioContext(1, 22050 * seconds, 22050), step = 60 / tempoFor(piece) / BEATS;
  for (let i = 0; i * step < seconds - 0.1; i++) for (const n of notesAt(piece, from + i)) sound(ctx, ctx.destination, n, i * step, step);
  return (await ctx.startRendering()).getChannelData(0);
}
