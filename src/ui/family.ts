import type { State } from '../sim/types';

/** What the bubble by the family count says: only on the first stretch of the first level, where people learn what it is. */
export function familyNote(s: State): string {
  const left = s.family - s.gen;
  if (s.level.id !== 1 || s.spot > 0 || s.status !== 'play' || left === 0) return '';
  if (s.gen === 0) return 'These are your lives. When one falls or stops, the next takes over.';
  return left === 1 ? 'Only one left! If they go too, a new family starts here.' : `One stayed behind, so ${left} are left.`;
}
