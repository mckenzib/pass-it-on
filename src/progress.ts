import { unpack, type Run } from './run';
import type { Body, Place } from './sim/types';

/** A level left part way, at its last checkpoint. `run` is the recording up to there, if it was recorded from the start. */
export interface Resume extends Place { level: number; run?: Run }
/** A daily island left part way. `level` is its day, and `split` how many stayed behind in each section before this one. */
export interface DailyResume extends Resume { split: number[] }
/** The last daily island finished, its best result section by section, and how many have been finished in all. Day 0 is none yet. */
export interface Daily { day: number; split: number[]; done: number; resume: DailyResume | null }
/** `best` is the fewest who stayed behind in each finished level. */
export interface Progress { best: Record<number, number>; sounds: boolean; music: boolean; resume: Resume | null; /** How many pieces of news they have seen. */ news?: number;
  /** A level left open from before the sky world came in front of it. */ early?: number; /** They finished the game when it had twelve levels. */ beaten?: boolean; daily?: Daily }

const KEY = 'pass-it-on-v2';
const OLD_KEY = 'pass-it-on-v1';           // held how many were left of one family, three more than the level needs
/** Scores are saved with the layout of the levels at the time. Before layout 3, fire was levels 9 to 12, with these targets in layouts 1 and 2. */
const LAYOUT = 3, MOVED = 4, OLD_FIRE: Record<number, number>[] = [{ 9: 6, 10: 6, 11: 8, 12: 11 }, { 9: 10, 10: 10, 11: 13, 12: 17 }];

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

const isSplit = (v: unknown): v is number[] => Array.isArray(v) && v.length < 10 && v.every(count);
function dailyFrom(v: unknown): Daily | undefined {
  const d = v as Partial<Daily> | null;
  if (!d || !count(d.day) || !isSplit(d.split) || !count(d.done)) return undefined;
  const resume = resumeFrom(d.resume ?? null), split = d.resume?.split;
  return { day: d.day, split: d.split, done: d.done, resume: resume && isSplit(split) ? { ...resume, split } : null };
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
    const { early, beaten } = saved as { early?: unknown; beaten?: unknown };
    const was = layout === LAYOUT ? {} : OLD_FIRE[layout === 2 ? 1 : 0];
    if (layout === LAYOUT) { if (count(early)) p.early = early; if (beaten === true) p.beaten = true; }
    if (p.resume && p.resume.level in was) p.resume = null;                    // its sections have moved
    const daily = dailyFrom((saved as { daily?: unknown }).daily);
    if (daily) p.daily = daily;
    // Before there were two switches, `muted` meant no sound of any kind.
    p.sounds = sounds !== false && muted !== true;
    p.music = music !== false && muted !== true;
    if (typeof best === 'object' && best !== null && !Array.isArray(best)) {
      const found = new Set<number>();
      for (const [level, score] of Object.entries(best)) {
        if (!/^[1-9]\d?$/.test(level) || !Number.isInteger(score) || (score as number) < 0) continue;
        const n = Number(level), behind = now ? score as number : (was[n] ?? targets[n] ?? 0) + 3 - (score as number);
        found.add(n);
        // As far from the new target as it was from the old one.
        if (n in was) p.best[n + MOVED] = behind + Math.max(0, (targets[n + MOVED] ?? was[n]) - was[n]); else p.best[n] = behind;
      }
      if (layout !== LAYOUT) {
        if (found.has(8)) p.early = 9 + MOVED;
        if (Array.from({ length: 12 }, (_, i) => i + 1).every(n => found.has(n))) p.beaten = true;
      }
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
const NO_DAYS: Daily = { day: 0, split: [], done: 0, resume: null };
const total = (split: number[]): number => split.reduce((a, b) => a + b, 0);
/** Keeps the best result of the latest day. Finishing the same island again does not count twice. */
export function saveDaily(p: Progress, day: number, split: number[], store: Storage | null): Progress {
  const was = p.daily ?? NO_DAYS;
  const now = day > was.day ? { day, split, done: was.done + 1 } : day === was.day && total(split) < total(was.split) ? { split } : {};
  return save({ ...p, daily: { ...was, ...now } }, store);
}
export const saveDailyResume = (p: Progress, resume: DailyResume | null, store: Storage | null): Progress => save({ ...p, daily: { ...(p.daily ?? NO_DAYS), resume } }, store);
export const saveNews = (p: Progress, news: number, store: Storage | null): Progress => save({ ...p, news }, store);
export const saveSounds = (p: Progress, sounds: boolean, store: Storage | null): Progress => save({ ...p, sounds }, store);
export const saveMusic = (p: Progress, music: boolean, store: Storage | null): Progress => save({ ...p, music }, store);
export const isOpen = (p: Progress, level: number): boolean => level === 1 || level === p.early || p.best[level - 1] !== undefined || p.best[level] !== undefined;
/** Where the map starts: the first open level not finished yet, or the furthest one open. */
export const nextUp = (p: Progress, levels: number[]): number => levels.find(l => isOpen(p, l) && p.best[l] === undefined) ?? levels.filter(l => isOpen(p, l)).pop()!;
/** Every beacon is lit. */
export const allDone = (p: Progress, levels: number[]): boolean => p.beaten === true || levels.every(l => p.best[l] !== undefined);
