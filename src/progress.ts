import { unpack, type Run } from './run';
import type { Body, Place } from './sim/types';

/** A level left part way, at its last checkpoint. `run` is the recording up to there, if it was recorded from the start. */
export interface Resume extends Place { level: number; run?: Run }
/** `best` is the fewest who stayed behind in each finished level. */
export interface Progress { best: Record<number, number>; sounds: boolean; music: boolean; resume: Resume | null; /** How many pieces of news they have seen. */ news?: number }

const KEY = 'pass-it-on-v2';
const OLD_KEY = 'pass-it-on-v1';           // held how many were left of one family, three more than the level needs
/** The old targets of the levels that were made harder on 2026-12-14. Anything saved since then says `layout: 2`. */
const EASIER: Record<number, number> = { 9: 6, 10: 6, 11: 8, 12: 11 }, LAYOUT = 2;

/** The browser's storage, or null where it is blocked (private windows, some frames). */
export function browserStore(): Storage | null {
  try { return window.localStorage; } catch { return null; }
}

const count = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0;
function bodyFrom(v: unknown): Body | null {
  const b = v as Partial<Body> | null;
  if (!b || ![b.x, b.y, b.z].every(Number.isFinite) || !count(b.gen) || !['float', 'spike', 'stay', 'shot', 'burnt'].includes(b.kind!)) return null;
  const moving = !!b.glide && [b.glide.vx, b.glide.vz].every(Number.isFinite);
  return { x: b.x!, y: b.y!, z: b.z!, gen: b.gen, kind: b.kind!, age: Number(b.age) || 0, dropFrom: Number(b.dropFrom) || 0, on: typeof b.on === 'string' ? b.on : null, glide: moving ? { vx: b.glide!.vx, vz: b.glide!.vz } : null, fall: Number.isFinite(b.fall) ? b.fall! : null };
}
const isRun = (v: unknown): v is Run => Array.isArray(v) && v.length > 0 && v.every(part => typeof part === 'string' && unpack(part) !== null);
function resumeFrom(v: unknown): Resume | null {
  if (typeof v !== 'object' || v === null) return null;
  const { level, spot, gen, tick, kept, run } = v as Partial<Resume>;
  if (!count(level) || !count(spot) || !count(gen) || !count(tick) || !Array.isArray(kept)) return null;
  const bodies = kept.map(bodyFrom);
  return bodies.includes(null) ? null : { level, spot, gen, tick, kept: bodies as Body[], ...(isRun(run) && { run }) };
}

export function loadProgress(store: Storage | null, targets: Record<number, number> = {}): Progress {
  const p: Progress = { best: {}, sounds: true, music: true, resume: null };
  try {
    const now = store?.getItem(KEY), saved: unknown = JSON.parse(now ?? store?.getItem(OLD_KEY) ?? 'null');
    if (typeof saved !== 'object' || saved === null) return p;
    const { news } = saved as { news?: unknown };
    if (count(news)) p.news = news;
    const { best, muted, sounds, music, layout } = saved as { layout?: unknown; best?: unknown; muted?: unknown; sounds?: unknown; music?: unknown };
    p.resume = resumeFrom((saved as { resume?: unknown }).resume);
    const before = layout !== LAYOUT;
    if (before && p.resume && p.resume.level in EASIER) { p.resume.kept = []; delete p.resume.run; }      // they stood on the old layout
    // Before there were two switches, `muted` meant no sound of any kind.
    p.sounds = sounds !== false && muted !== true;
    p.music = music !== false && muted !== true;
    if (typeof best === 'object' && best !== null && !Array.isArray(best)) {
      for (const [level, score] of Object.entries(best)) {
        if (/^[1-9]\d?$/.test(level) && Number.isInteger(score) && (score as number) >= 0) p.best[Number(level)] = now ? score as number : (targets[Number(level)] ?? 0) + 3 - (score as number);
      }
      // As far from the new target as they were from the old one.
      if (before && now) for (const [level, was] of Object.entries(EASIER)) if (p.best[+level] !== undefined) p.best[+level] += Math.max(0, (targets[+level] ?? was) - was);
    }
  } catch { /* blocked or damaged: start fresh */ }
  return p;
}

function save(p: Progress, store: Storage | null): Progress {
  try { store?.setItem(KEY, JSON.stringify({ ...p, layout: LAYOUT })); } catch { /* blocked: keep playing without saving */ }
  return p;
}

/** Keeps the lower score. */
export function saveResult(p: Progress, level: number, behind: number, store: Storage | null): Progress {
  return save({ ...p, best: { ...p.best, [level]: Math.min(behind, p.best[level] ?? Infinity) } }, store);
}
export const saveResume = (p: Progress, resume: Resume | null, store: Storage | null): Progress => save({ ...p, resume }, store);
export const saveNews = (p: Progress, news: number, store: Storage | null): Progress => save({ ...p, news }, store);
export const saveSounds = (p: Progress, sounds: boolean, store: Storage | null): Progress => save({ ...p, sounds }, store);
export const saveMusic = (p: Progress, music: boolean, store: Storage | null): Progress => save({ ...p, music }, store);
export const isOpen = (p: Progress, level: number): boolean => level === 1 || p.best[level - 1] !== undefined;
/** Every beacon is lit. */
export const allDone = (p: Progress, levels: number[]): boolean => levels.every(l => p.best[l] !== undefined);
