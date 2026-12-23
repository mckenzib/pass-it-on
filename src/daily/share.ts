// The words that go with a result. They show how it went without giving the puzzle away.
import { dayNumber } from './island';

const group = (n: number): string => (n === 0 ? '✨' : n > 8 ? `🟧×${n}` : '🟧'.repeat(n));

/** `split` is how many stayed behind in each section. */
export function shareText(day: number, split: number[], target: number, link: string): string {
  const over = split.reduce((a, b) => a + b, 0) - target;
  return `Pass It On, Island ${day}\n${split.map(group).join(' ')} · ${over === 0 ? 'on target 🔥' : over < 0 ? 'better than the target 👑' : `${over} over the target`}\n${link}`;
}
/** `day` is the island just finished. */
export const nextIsland = (now: Date, day: number): string => (dayNumber(now) === day ? `Next island in ${untilNext(now)}.` : 'A new island is waiting on the map.');
/** From now to midnight here. */
export function untilNext(now: Date): string {
  const minutes = Math.max(1, Math.floor((new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime() - now.getTime()) / 6e4)), h = Math.floor(minutes / 60);
  return `${h ? `${h} h ` : ''}${minutes % 60} min`;
}
