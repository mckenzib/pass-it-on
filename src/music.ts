// The music, as notes on a timetable: one tune, dressed differently for each world. Making the sound is up to audio.ts.
import { FINALE } from './ending';

export type Piece = 'map' | 'water' | 'ice' | 'sky' | 'lava' | 'ending';
export type Voice = 'box' | 'marimba' | 'bell' | 'pluck' | 'bass' | 'pad' | 'drum' | 'tick';
/** `midi` is the pitch, 60 being middle C (0 for drums). `length` is in steps. `lead` marks the tune itself. */
export interface Note { voice: Voice; midi: number; length: number; volume: number; lead?: boolean }

/** Steps in a beat, and in the whole song: sixteen bars of four beats. */
export const BEATS = 2, SONG = 128;
const BAR = 4 * BEATS, HALF = SONG / 2;

// Pitches above middle C, a step each: '.' lets the last note ring. Two halves: the tune, and its answer.
const NOTE: Record<string, number> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11, C: 12 };
const TUNE = [
  'e.g.a.g.', 'e.d.c...', 'd.e.g.e.', 'd.......', 'e.g.a.C.', 'b.a.g...', 'a.g.e.d.', 'c.......',
  'a.a.g.e.', 'g..e....', 'f.f.e.d.', 'e.......', 'a.a.b.C.', 'b...g...', 'a.g.f.d.', 'c.......'].join('');
// One chord a bar, as pitches above the C below middle C.
const C = [0, 4, 7], Am = [-3, 0, 4], G = [-5, -1, 2], F = [-7, -3, 0], Em = [-8, -5, -1], Dm = [2, 5, 9];
const CHORDS = [C, Am, G, G, C, Em, F, C, F, C, Dm, Am, F, Em, G, C];
/** The same note in the minor, for lava. */
const darker = (n: number): number => ([4, 9, 11].includes(((n % 12) + 12) % 12) ? n - 1 : n);

/** Beats a minute. The ending's is set so that the full tune comes in as the party starts. */
export const PIECES: Record<Piece, number> = { map: 84, water: 108, ice: 72, sky: 92, lava: 126, ending: (HALF / BEATS) * 3600 / FINALE };
export const tempoFor = (p: Piece): number => PIECES[p];
export const endingStep = (tick: number): number => Math.floor(tick / FINALE * HALF);

/** What starts on this step. */
export function notesAt(piece: Piece, step: number): Note[] {
  const opening = piece === 'ending' && step < HALF;
  const at = (piece === 'ending' && !opening ? step - HALF : step) % SONG, inBar = at % BAR, bar = Math.floor(at / BAR);
  const tone = piece === 'lava' ? darker : (n: number) => n, chord = CHORDS[bar].map(tone), out: Note[] = [];
  const add = (voice: Voice, midi: number, length: number, volume: number, lead?: boolean) => { out.push(lead ? { voice, midi, length, volume, lead } : { voice, midi, length, volume }); };
  /** The tune, in a voice and so many octaves up. */
  const sing = (voice: Voice, octave: number, volume: number, lead = true) => {
    const c = TUNE[at];
    if (c === '.') return;
    let n = 1;
    while (n < 6 && TUNE[at + n] === '.') n++;
    add(voice, 60 + octave * 12 + tone(NOTE[c]), n, volume, lead);
  };
  /** One chord note every `every` steps, up and back down. */
  const ripple = (voice: Voice, octave: number, every: number, volume: number) => {
    if (inBar % every === 0) add(voice, 48 + octave * 12 + chord[[0, 1, 2, 1][(inBar / every) % 4]], every + 1, volume);
  };
  const bass = (on: number[], length: number, volume: number) => { if (on.includes(inBar)) { const low = chord[0] < -5 ? chord[0] + 12 : chord[0]; add('bass', 48 + low + (on.indexOf(inBar) % 2 && low < 0 ? 7 : 0), length, volume); } };
  const off = (voice: Voice, volume: number) => { if (inBar % 4 === 2) for (const n of chord.slice(1)) add(voice, 60 + n, 1, volume); };
  const pad = (volume: number) => { if (inBar === 0) for (const n of chord) add('pad', 60 + n, BAR, volume); };

  switch (piece) {
    case 'map': sing('box', 1, 0.035); ripple('box', 1, 2, 0.011); break;
    case 'water': sing('marimba', 0, 0.045); bass([0, 4], 3, 0.04); off('pluck', 0.013); break;
    case 'ice': sing('bell', 1, 0.028); pad(0.009); if (bar % 2 && inBar === 6) add('bell', 84 + chord[2], 4, 0.01); break;
    case 'sky': sing('box', 1, 0.034); ripple('pluck', 1, 1, 0.009); pad(0.009); bass([0], 6, 0.026); break;
    case 'lava':
      sing('pluck', 0, 0.032); bass([0, 3, 4, 6], 1, 0.045);
      if (inBar % 4 === 0) add('drum', 0, 1, 0.05);
      if (inBar % 4 === 2 || inBar === 7) add('tick', 0, 1, 0.014);
      break;
    case 'ending':
      sing('box', 1, 0.034);
      if (opening) {                       // another layer every two bars, as the beacons light
        if (bar >= 2) ripple('box', 1, 2, 0.011);
        if (bar >= 4) bass([0, 4], 3, 0.03);
        if (bar >= 6) pad(0.009);
      } else {
        sing('marimba', 0, 0.036, false); ripple('pluck', 1, 1, 0.011); bass([0, 3, 4], 2, 0.045); pad(0.008);
        if (inBar % 4 === 0) add('drum', 0, 1, 0.04);
        if (inBar % 4 === 2) add('tick', 0, 1, 0.014);
      }
  }
  return out;
}

const AHEAD = 0.15;                        // seconds handed over early, so an uneven frame is never heard
/** Keeps the place in a piece. Knows nothing of sound, only of which steps are due. */
export class MusicBox {
  piece: Piece | null = null;
  private step = 0;
  private next = 0;
  /** Asking for what is already playing changes nothing, unless `from` says where to jump to. */
  play(piece: Piece | null, now: number, from?: number): void {
    if (piece === this.piece && from === undefined) return;
    this.piece = piece; this.step = from ?? 0; this.next = now;
  }
  due(now: number): { at: number; step: number }[] {
    const out: { at: number; step: number }[] = [];
    if (!this.piece) return out;
    if (this.next < now - 0.25) this.next = now;       // the page was asleep: carry on from here
    for (; this.next < now + AHEAD; this.next += 60 / tempoFor(this.piece) / BEATS) out.push({ at: this.next, step: this.step++ });
    return out;
  }
}
