// What has changed in the game, told once to each player who has been here before.
import type { Progress } from './progress';

export interface News { title: string; text: string }
/** Oldest first. Add to the end and never remove any: each player's save counts how many they have seen. */
export const NEWS: News[] = [
  { title: 'Instant replay', text: 'Finish a level, then choose “Watch your run” to see your whole family’s journey played back.' },
  { title: 'A new sky world', text: 'Four new levels of floating sleepers, lightning and scales, before a tougher fire world.' },
  { title: 'Stuck? Go back a little', text: 'Press R to try again from the last checkpoint. On a phone, pause and choose “Back to checkpoint”.' },
  { title: 'Gold flames', text: 'Finish a level on target and its beacon burns gold. Your best scores already count.' },
  { title: 'A daily island', text: 'Light every beacon, and a new little island appears on the map each day.' },
  { title: 'Challenge a friend', text: 'Finish a level and send a friend the link. They race your whole family, as ghosts.' },
];

const MOST = 3;                    // a long time away is not a reason for a long list
/** What to tell this player, newest first. Nothing is new to someone who has never played. */
export function newsFor(p: Progress, all = NEWS): News[] {
  if (!p.resume && Object.keys(p.best).length === 0) return [];
  return all.slice(p.news ?? 0).reverse().slice(0, MOST);
}
