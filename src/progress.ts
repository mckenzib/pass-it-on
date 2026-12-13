export interface Progress { best: Record<number, number>; muted: boolean }

const KEY = 'pass-it-on-v1';

/** The browser's storage, or null where it is blocked (private windows, some frames). */
export function browserStore(): Storage | null {
  try { return window.localStorage; } catch { return null; }
}

export function loadProgress(store: Storage | null): Progress {
  const p: Progress = { best: {}, muted: false };
  try {
    const saved: unknown = JSON.parse(store?.getItem(KEY) ?? 'null');
    if (typeof saved !== 'object' || saved === null) return p;
    const { best, muted } = saved as { best?: unknown; muted?: unknown };
    p.muted = muted === true;
    if (typeof best === 'object' && best !== null && !Array.isArray(best)) {
      for (const [level, left] of Object.entries(best)) {
        if (/^[1-9]\d?$/.test(level) && Number.isInteger(left) && (left as number) >= 0) p.best[Number(level)] = left as number;
      }
    }
  } catch { /* blocked or damaged: start fresh */ }
  return p;
}

function save(p: Progress, store: Storage | null): Progress {
  try { store?.setItem(KEY, JSON.stringify(p)); } catch { /* blocked: keep playing without saving */ }
  return p;
}

/** Keeps the higher score. */
export function saveResult(p: Progress, level: number, left: number, store: Storage | null): Progress {
  return save({ ...p, best: { ...p.best, [level]: Math.max(left, p.best[level] ?? 0) } }, store);
}
export const saveMuted = (p: Progress, muted: boolean, store: Storage | null): Progress => save({ ...p, muted }, store);
export const isOpen = (p: Progress, level: number): boolean => level === 1 || p.best[level - 1] !== undefined;
