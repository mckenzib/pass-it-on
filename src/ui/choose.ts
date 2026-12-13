/** An island's middle on the page, and how far from it a tap still counts. */
export interface Spot { x: number; y: number; r: number }
const SWIPE = 30;                   // less than this is a tap with a wobble

/** Which level a finger picks on the map: the island tapped, or the next or last one when swiping. The map follows the finger. */
export function chosenBy(from: { x: number; y: number }, to: { x: number; y: number }, isles: (Spot | null)[], now: number): number {
  const dx = to.x - from.x, dy = to.y - from.y;
  if (Math.hypot(dx, dy) > SWIPE) return now + (Math.abs(dx) > Math.abs(dy) ? -Math.sign(dx) : Math.sign(dy));
  let best = now, near = 1;
  isles.forEach((s, i) => {
    const far = s ? Math.hypot(to.x - s.x, to.y - s.y) / s.r : Infinity;
    if (far < near) { near = far; best = i; }
  });
  return best;
}
