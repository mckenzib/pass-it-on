const SLOW = 24;            // milliseconds a frame: under about 42 a second
const WATCH = 90;           // frames to judge by

/** Lowers the picture's sharpness on devices that cannot keep up, if that helps. */
export class Pace {
  sharpness = 1;
  private last = 0;
  private total = 0;
  private frames = 0;
  private before = 0;       // the pace before the last cut, to see whether it helped
  private settled = false;

  frame(now: number): void {
    const took = now - this.last;
    this.last = now;
    if (this.settled || took > 250) return;        // a pause, not a slow frame
    this.total += took;
    if (++this.frames < WATCH) return;
    const pace = this.total / this.frames;
    this.total = 0;
    this.frames = 0;
    if (this.before && pace > this.before * 0.93) { this.sharpness = Math.min(1, this.sharpness / 0.8); this.settled = true; return; }
    this.before = 0;
    if (pace > SLOW && this.sharpness > 0.5) { this.before = pace; this.sharpness *= 0.8; }
  }
}
