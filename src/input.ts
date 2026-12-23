import type { Input } from './sim/types';

export interface KeyboardCommands {
  pause(): void; togglePause(): void; sounds(): void; music(): void; restart(): void; watch(): void; share(): void; confirm(): void;
  /** On the map: the next level (1) or the one before (-1). */
  choose(way: 1 | -1): void;
  back(): void;
}

const LEFT = ['ArrowLeft', 'KeyA'], RIGHT = ['ArrowRight', 'KeyD'];
const AWAY = ['ArrowUp', 'KeyW'], TOWARD = ['ArrowDown', 'KeyS'];
const JUMP = ['Space'], STEP = ['KeyX', 'KeyE'];

/** The slice of a keyboard event this class uses, so tests can send plain events. */
interface KeyEventLike { code: string; repeat: boolean; metaKey: boolean; ctrlKey: boolean; altKey: boolean; preventDefault(): void }

/** Turns key events into one `Input` per game tick. Shift is deliberately never bound. */
export class Keyboard {
  private keys = new Set<string>();
  // A press that went down and up between two ticks must still count once.
  private tappedJump = false;
  private tappedStep = false;

  private held(codes: string[]): boolean { return codes.some(c => this.keys.has(c)); }

  read(): Input {
    const input: Input = {
      x: (Number(this.held(RIGHT)) - Number(this.held(LEFT))) as Input['x'],
      z: (Number(this.held(TOWARD)) - Number(this.held(AWAY))) as Input['z'],
      jump: this.tappedJump || this.held(JUMP),
      step: this.tappedStep || this.held(STEP),
    };
    this.tappedJump = false;
    this.tappedStep = false;
    return input;
  }

  /** Forget every held key and pending tap. */
  clear(): void {
    this.keys.clear();
    this.tappedJump = false;
    this.tappedStep = false;
  }

  attach(target: EventTarget, on: KeyboardCommands): void {
    target.addEventListener('keydown', e => this.down(e as unknown as KeyEventLike, on));
    target.addEventListener('keyup', e => this.keys.delete((e as unknown as KeyEventLike).code));
    // Focus often leaves for good while a key is down (an iframe, another window): never leave it stuck.
    target.addEventListener('blur', () => { this.clear(); on.pause(); });
  }

  private down(e: KeyEventLike, on: KeyboardCommands): void {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
    if (e.repeat) return;
    switch (e.code) {
      case 'KeyP': on.togglePause(); return;
      case 'KeyM': on.sounds(); return;
      case 'KeyN': on.music(); return;
      case 'KeyR': on.restart(); return;
      case 'KeyC': on.share(); return;
      case 'KeyV': on.watch(); return;
      case 'Enter': on.confirm(); return;
      case 'Escape': on.back(); return;
    }
    this.keys.add(e.code);
    if (JUMP.includes(e.code)) this.tappedJump = true;
    if (STEP.includes(e.code)) this.tappedStep = true;
    if (e.code === 'Space') on.confirm();
    if (RIGHT.includes(e.code) || AWAY.includes(e.code)) on.choose(1);
    if (LEFT.includes(e.code) || TOWARD.includes(e.code)) on.choose(-1);
  }
}
