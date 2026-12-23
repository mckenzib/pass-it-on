import { FAMILY } from '../render/people';
import { DAILY } from '../daily/island';
import { onPage } from '../render/engine';
import { islandAt } from '../ending';
import { drawMap } from '../render/world';
import { allDone, isOpen, nextUp, type Progress } from '../progress';
import { chosenBy, type Spot } from './choose';
import { onTouch } from './pads';
import { medalFor, targetFor } from '../sim/game';
import type { Level, World } from '../sim/types';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
/** Yellow would look like the gold of a finish on target. */
const BOWLS = FAMILY.filter((_, i) => i !== 2);
/** Today's island, once the game is beaten. */
export interface Today { level: Level; day: number }
const WORLDS: Record<World, string> = { water: 'Water world', ice: 'Ice world', sky: 'Sky world', lava: 'Lava world' };

/** The chain of islands: which one is chosen, and the labels over the picture. */
export class LevelMap {
  chosen = 0;
  private root = document.getElementById('map')!;
  private labels: HTMLButtonElement[] = [];
  private progress: Progress = { best: {}, sounds: true, music: true, resume: null };
  private from: { id: number; x: number; y: number } | null = null;
  private today: Today | null = null;
  private levels: Level[];
  constructor(private story: Level[], private onPlay: () => void, private onEnding: () => void) {
    this.levels = story;
    // Taps and swipes on the picture itself. Labels and the card sit on top and have their own buttons.
    const view = document.getElementById('view')!;
    view.addEventListener('pointerdown', e => { if (!this.root.hidden) this.from ??= { id: e.pointerId, x: e.clientX, y: e.clientY }; });
    addEventListener('pointerup', e => {
      const from = this.from;
      if (from?.id !== e.pointerId) return;
      this.from = null;
      if (!this.root.hidden) this.choose(chosenBy(from, { x: e.clientX, y: e.clientY }, this.levels.map((_, i) => this.spot(i)), this.chosen));
    });
    addEventListener('pointercancel', e => { if (this.from?.id === e.pointerId) this.from = null; });
  }
  private spot(i: number): Spot | null {
    const at = islandAt(i), mid = onPage(at.x, at.y - 0.7, at.z), edge = onPage(at.x + 3.1, at.y - 0.7, at.z);
    return mid && edge && { ...mid, r: Math.max(28, edge.x - mid.x) };
  }

  get canPlay(): boolean { return this.open(this.levels[this.chosen]); }
  private open(l: Level): boolean { return l.id === DAILY || isOpen(this.progress, l.id); }
  private best(l: Level): number | undefined {
    if (l.id !== DAILY) return this.progress.best[l.id];
    const d = this.progress.daily;
    return d && d.day === this.today!.day ? d.split.reduce((a, b) => a + b, 0) : undefined;
  }

  /** Shows the map with this level chosen, or the next one to finish. */
  show(progress: Progress, today: Today | null, chosen?: number): void {
    this.progress = progress;
    this.today = today;
    this.levels = today ? [...this.story, today.level] : this.story;
    const next = this.story.findIndex(l => l.id === nextUp(progress, this.story.map(o => o.id)));
    // With every level finished, what comes next is today's island.
    this.chosen = chosen ?? (today && this.story.every(l => progress.best[l.id] !== undefined) ? this.story.length : next);
    this.root.hidden = false;
    this.fill();
  }
  hide(): void { this.root.hidden = true; this.from = null; }

  choose(i: number): void {
    const next = Math.max(0, Math.min(this.levels.length - 1, i));
    if (next !== this.chosen) { this.chosen = next; this.fill(); }
  }

  /** Draws the labels again, as the words depend on the controls in use. */
  refresh(): void { if (!this.root.hidden) this.fill(); }

  private fill(): void {
    const { levels, progress, chosen } = this, level = levels[chosen], best = this.best(level), medal = medalFor(level, best), daily = level.id === DAILY ? this.today : null, left = daily ? progress.daily?.resume : progress.resume, from = left?.level === (daily ? daily.day : level.id) ? left.spot : 0, done = progress.daily?.done ?? 0;
    this.labels = levels.map((l, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.tabIndex = -1;                                    // the arrow keys already do this
      b.className = `isle${this.open(l) ? '' : ' locked'}`;
      b.textContent = l.id === DAILY ? 'Daily island' : `${l.id}. ${l.name}`;
      b.addEventListener('click', () => this.choose(i));
      return b;
    });
    const card = document.createElement('div');
    card.id = 'card';
    card.setAttribute('role', 'status');
    card.innerHTML = `<p class="world">${daily ? `Daily island · ${DAYS[(daily.day - 1) % 7]}` : WORLDS[level.world ?? 'water']}${medal ? ` · ${medal === 'gold' ? 'Perfect family!' : 'Better than perfect!'}` : ''}</p><div class="pick"><button type="button" tabindex="-1" data-way="-1" aria-label="Level before"${chosen === 0 ? ' disabled' : ''}>‹</button><h2>${daily ? level.name : `${level.id}. ${level.name}`}</h2><button type="button" tabindex="-1" data-way="1" aria-label="Next level"${chosen === levels.length - 1 ? ' disabled' : ''}>›</button></div><p>${!this.canPlay ? 'Finish the one before first.' : `${best === undefined ? 'Not finished yet' : `Your best${daily ? ' today' : ''}: ${best} stayed behind`} · Target: ${targetFor(level)}${from ? `<br>You got to checkpoint ${from} of ${level.spots.length - 1}` : ''}${daily ? `<br>${done ? `You have finished ${done} island${done === 1 ? '' : 's'}` : 'New! A different island every day'}` : ''}`}</p>${this.canPlay ? `<button type="button" tabindex="-1" class="go">${from ? (onTouch() ? 'Carry on' : 'Press space to carry on') : onTouch() ? 'Play' : 'Press space to play'}</button>` : '<button type="button" tabindex="-1" class="go" disabled>Locked</button>'}${chosen === this.story.length - 1 && allDone(progress, this.story.map(l => l.id)) ? '<button type="button" tabindex="-1" class="again">Watch the ending</button>' : ''}`;
    card.querySelectorAll<HTMLElement>('[data-way]').forEach(b => b.addEventListener('click', () => this.choose(chosen + Number(b.dataset.way))));
    card.querySelector('.again')?.addEventListener('click', this.onEnding);
    card.querySelector('.go')?.addEventListener('click', this.onPlay);
    this.root.replaceChildren(...this.labels, card);
  }

  draw(clock: number): void {
    drawMap(this.levels.map(l => ({ open: this.open(l), done: this.best(l) !== undefined, world: l.world ?? 'water', medal: medalFor(l, this.best(l)), ...(l.id === DAILY && { bowl: BOWLS[this.today!.day % BOWLS.length] }) })), this.chosen, clock);
    const card = document.getElementById('card')?.getBoundingClientRect();
    this.labels.forEach((b, i) => {
      const at = islandAt(i), p = onPage(at.x, at.y - 1.5, at.z + 2.9), shown = i !== this.chosen && i >= this.chosen - 1 && i <= this.chosen + 2 && !(p && card && p.y + 22 > card.top && p.y - 22 < card.bottom && p.x + b.offsetWidth / 2 > card.left && p.x - b.offsetWidth / 2 < card.right);   // the card names the chosen one, and hides what is under it
      b.style.visibility = p && shown ? 'visible' : 'hidden';
      if (p && shown) b.style.transform = `translate(${Math.round(Math.max(b.offsetWidth / 2 + 8, Math.min(innerWidth - b.offsetWidth / 2 - 8, p.x)))}px, ${Math.round(p.y)}px) translate(-50%, -50%)`;
    });
  }
}
