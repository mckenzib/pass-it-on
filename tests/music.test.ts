import { describe, expect, test } from 'vitest';
import { BEATS, endingStep, MusicBox, notesAt, PIECES, SONG, tempoFor, type Piece } from '../src/music';
import { FINALE } from '../src/ending';

const all = Object.keys(PIECES) as Piece[];
const tuneOf = (p: Piece, from = 0) => Array.from({ length: 64 }, (_, i) => notesAt(p, from + i).filter(n => n.lead).map(n => n.midi)[0] ?? null);

describe('the tune', () => {
  test('is the same tune in every world: the same beats, rising and falling together', () => {
    const shape = (t: (number | null)[]) => { const on = t.filter(n => n !== null) as number[]; return on.slice(1).map((n, i) => Math.sign(n - on[i])); };
    const map = tuneOf('map');
    expect(map.filter(n => n !== null).length).toBeGreaterThan(20);
    for (const p of all) {
      expect(tuneOf(p).map(n => n !== null)).toEqual(map.map(n => n !== null));
      expect(shape(tuneOf(p))).toEqual(shape(map));
    }
  });
  test('goes round for ever without changing', () => {
    for (const p of all) for (const s of [0, 5, 33]) expect(notesAt(p, 2 * SONG + s)).toEqual(notesAt(p, 3 * SONG + s));
  });
  test('every note is one a small speaker can play, and quieter than the game’s own sounds', () => {
    for (const p of all) for (let s = 0; s < 2 * SONG; s++) for (const n of notesAt(p, s)) {
      if (n.midi) { expect(n.midi).toBeGreaterThanOrEqual(43); expect(n.midi).toBeLessThanOrEqual(96); }
      expect(n.volume).toBeGreaterThan(0);
      expect(n.volume).toBeLessThanOrEqual(0.05);
    }
  });
  test('only lava has drums through the level, and ice is the slowest', () => {
    const drums = (p: Piece) => Array.from({ length: 64 }, (_, s) => notesAt(p, s)).flat().some(n => n.voice === 'drum');
    expect(all.filter(drums)).toEqual(['lava']);
    expect(Math.min(...all.map(tempoFor))).toBe(tempoFor('ice'));
  });
  test('the ending starts with the music box alone, and everything plays as the party starts', () => {
    const voices = (from: number) => new Set(Array.from({ length: 64 }, (_, i) => notesAt('ending', from + i)).flat().map(n => n.voice));
    expect([...new Set(Array.from({ length: 16 }, (_, i) => notesAt('ending', i)).flat().map(n => n.voice))]).toEqual(['box']);
    expect(voices(64).size).toBeGreaterThanOrEqual(5);
    expect(voices(64 + SONG * 2).size).toBeGreaterThanOrEqual(5);      // and it stays full
    expect(endingStep(0)).toBe(0);
    expect(endingStep(FINALE)).toBe(64);
    expect(tempoFor('ending') / 60 * FINALE / 60).toBeCloseTo(64 / BEATS);
  });
});

describe('playing it', () => {
  const listen = () => { const heard: { at: number; step: number }[] = [], box = new MusicBox(); return { box, heard, upTo: (now: number) => box.due(now).forEach(d => heard.push(d)) }; };
  test('every step comes once, in time, however uneven the frames', () => {
    const { box, heard, upTo } = listen();
    box.play('water', 10);
    for (const t of [10, 10.01, 10.3, 10.31, 10.6, 10.95, 11.2]) upTo(t);
    expect(heard.map(h => h.step)).toEqual(heard.map((_, i) => i));
    const gap = 60 / tempoFor('water') / BEATS;
    heard.slice(1).forEach((h, i) => expect(h.at - heard[i].at).toBeCloseTo(gap));
  });
  test('after a long gap it carries on from now, with no burst of late notes', () => {
    const { box, upTo, heard } = listen();
    box.play('map', 0); upTo(0);
    const before = heard.length;
    upTo(60);
    expect(heard.slice(before).every(h => h.at >= 60)).toBe(true);
    expect(heard.length - before).toBeLessThan(4);
  });
  test('asking for what is already playing does not start it again', () => {
    const { box, heard, upTo } = listen();
    box.play('ice', 0); upTo(2);
    const n = heard.length;
    box.play('ice', 2); upTo(4);
    expect(heard[n].step).toBe(n);
  });
  test('nothing plays once it is stopped', () => {
    const { box, heard, upTo } = listen();
    box.play('lava', 0); upTo(1);
    const n = heard.length;
    box.play(null, 1); upTo(5);
    expect(heard.length).toBe(n);
  });
});
