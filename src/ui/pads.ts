import { layoutFor, TouchPad } from '../touch';

const el = (id: string): HTMLElement => document.getElementById(id)!;
let touching = matchMedia('(pointer: coarse)').matches;
/** True when the last thing used was a finger, or nothing has been used yet on a phone. */
export const onTouch = (): boolean => touching;

/** Words for whichever controls are in use. */
export const forTouch = (text: string): string => (!touching ? text : text
  .replace('Arrow keys to move, space to jump.', 'Slide your left thumb to move, and tap Jump.')
  .replace(/\bpress X\b/g, 'tap Stop').replace(/\bPress X\b/g, 'Tap Stop'));

/** Draws the stick and buttons, and feeds fingers to the pad. */
export class Pads {
  readonly pad = new TouchPad();
  constructor(private onSwitch: () => void) {
    const root = el('pads');
    const to = (name: keyof WindowEventMap, way: 'down' | 'move' | 'up') => root.addEventListener(name, e => {
      const p = e as PointerEvent;
      p.preventDefault();
      this.pad[way](p.pointerId, p.clientX, p.clientY);
    });
    to('pointerdown', 'down'); to('pointermove', 'move'); to('pointerup', 'up'); to('pointercancel', 'up');
    root.addEventListener('contextmenu', e => e.preventDefault());
    addEventListener('pointerdown', e => this.use(e.pointerType === 'touch'), true);
    addEventListener('keydown', () => this.use(false), true);
    addEventListener('resize', () => this.fit());
    document.body.classList.toggle('touch', touching);
    this.fit();
  }
  private use(touch: boolean): void {
    if (touch === touching) return;
    touching = touch;
    this.pad.clear();
    document.body.classList.toggle('touch', touch);
    this.onSwitch();
  }
  private fit(): void {
    const s = getComputedStyle(el('pads'));
    this.pad.clear();
    this.pad.layout = layoutFor(innerWidth, innerHeight, { right: parseFloat(s.paddingRight) || 0, bottom: parseFloat(s.paddingBottom) || 0 });
  }

  draw(playing: boolean): void {
    const shown = playing && touching, { stick, layout } = this.pad;
    document.body.classList.toggle('playing', shown);
    if (!shown) return;
    for (const [id, what] of [['jump', 'jump'], ['stop', 'step']] as const) {
      const b = el(id), c = layout[id], size = `${c.r * 2}px`;
      b.style.width = size; b.style.height = size;
      b.style.transform = `translate(${c.x - c.r}px, ${c.y - c.r}px)`;
      b.classList.toggle('on', this.pad.holding(what));
    }
    const rest = { x: 84, y: layout.jump.y }, base = stick ?? rest, knob = stick ? { x: stick.toX, y: stick.toY } : rest;
    el('base').style.transform = `translate(${base.x}px, ${base.y}px)`;
    el('knob').style.transform = `translate(${knob.x}px, ${knob.y}px)`;
    el('base').style.opacity = el('knob').style.opacity = stick ? '1' : '.6';
  }
}
