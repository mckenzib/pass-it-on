import type { Input } from './sim/types';

export interface Circle { x: number; y: number; r: number }
export interface Layout { w: number; jump: Circle; stop: Circle }

/** Where the buttons go, clear of the phone's rounded corners and home bar. */
export function layoutFor(w: number, h: number, clear = { right: 0, bottom: 0 }): Layout {
  const right = w - clear.right, bottom = h - clear.bottom;
  // Tall screens have room to stack them; wide ones put Stop beside Jump.
  return h > 480
    ? { w, jump: { x: right - 72, y: bottom - 92, r: 48 }, stop: { x: right - 60, y: bottom - 204, r: 36 } }
    : { w, jump: { x: right - 66, y: bottom - 66, r: 46 }, stop: { x: right - 172, y: bottom - 54, r: 36 } };
}

const REACH = 44;                   // how far the stick's knob travels
const REST = 13;                    // a thumb this close to the middle is resting
const between = (a: number, b: number, c: Circle) => Math.hypot(a - c.x, b - c.y);

/** Turns fingers on the glass into one `Input` per game tick. Left half steers; right half jumps or stops. */
export class TouchPad {
  layout: Layout = layoutFor(375, 812);
  /** The middle of the stick and the thumb on it, for drawing. */
  stick: { id: number; x: number; y: number; toX: number; toY: number } | null = null;
  private buttons = new Map<number, 'jump' | 'step'>();
  private tapped = { jump: false, step: false };

  down(id: number, x: number, y: number): void {
    const { w, stop } = this.layout;
    if (between(x, y, stop) < stop.r * 1.15) this.press(id, 'step');
    else if (x >= w / 2) this.press(id, 'jump');
    else this.stick ??= { id, x, y, toX: x, toY: y };
  }
  private press(id: number, what: 'jump' | 'step'): void {
    this.buttons.set(id, what);
    this.tapped[what] = true;
  }

  move(id: number, x: number, y: number): void {
    const s = this.stick;
    if (s?.id !== id) return;
    const dx = x - s.x, dy = y - s.y, far = Math.hypot(dx, dy);
    if (far > REACH) { s.x = x - (dx / far) * REACH; s.y = y - (dy / far) * REACH; }     // the stick comes along
    s.toX = x; s.toY = y;
  }

  up(id: number): void {
    if (this.stick?.id === id) this.stick = null;
    this.buttons.delete(id);
  }

  holding(what: 'jump' | 'step'): boolean { return [...this.buttons.values()].includes(what); }

  read(): Input {
    const s = this.stick, dx = s ? s.toX - s.x : 0, dy = s ? s.toY - s.y : 0, far = Math.hypot(dx, dy);
    const way = (d: number) => (far > REST && Math.abs(d) > far * 0.383 ? Math.sign(d) : 0) as Input['x'];
    const input: Input = { x: way(dx), z: way(dy), jump: this.tapped.jump || this.holding('jump'), step: this.tapped.step || this.holding('step') };
    this.tapped = { jump: false, step: false };
    return input;
  }

  letGoOfButtons(): void { this.buttons.clear(); this.tapped = { jump: false, step: false }; }
  clear(): void { this.stick = null; this.letGoOfButtons(); }
}
