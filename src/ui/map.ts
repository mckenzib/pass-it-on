import { onPage } from '../render/engine';
import { islandAt } from '../ending';
import { drawMap } from '../render/world';
import { allDone, isOpen, nextUp, type Progress } from '../progress';
import { chosenBy, type Spot } from './choose';
import { onTouch } from './pads';
import { medalFor, targetFor } from '../sim/game';
import type { Level, World } from '../sim/types';

const WORLDS: Record<World, string> = { water: 'Water world', ice: 'Ice world', sky: 'Sky world', lava: 'Lava world' };

/** The chain of islands: which one is chosen, and the labels over the picture. */
export class LevelMap {
  chosen = 0;
  private root = document.getElementById('map')!;
  private labels: HTMLButtonElement[] = [];
  private progress: Progress = { best: {}, sounds: true, music: true, resume: null };
  private from: { id: number; x: number; y: number } | null = null;
  constructor(private levels: Level[], private onPlay: () => void, private onEnding: () => void) {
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

  get canPlay(): boolean { return isOpen(this.progress, this.levels[this.chosen].id); }

  /** Shows the map with this level chosen, or the next one to finish. */
  show(progress: Progress, chosen?: number): void {
    this.progress = progress;
    this.chosen = chosen ?? this.levels.findIndex(l => l.id === nextUp(progress, this.levels.map(o => o.id)));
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
    const { levels, progress, chosen } = this, level = levels[chosen], best = progress.best[level.id], medal = medalFor(level, best), from = progress.resume?.level === level.id ? progress.resume.spot : 0;
    this.labels = levels.map((l, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.tabIndex = -1;                                    // the arrow keys already do this
      b.className = `isle${isOpen(progress, l.id) ? '' : ' locked'}`;
      b.textContent = `${l.id}. ${l.name}`;
      b.addEventListener('click', () => this.choose(i));
      return b;
    });
    const card = document.createElement('div');
    card.id = 'card';
    card.setAttribute('role', 'status');
    card.innerHTML = `<p class="world">${WORLDS[level.world ?? 'water']}${medal ? ` · ${medal === 'gold' ? 'Perfect family!' : 'Better than perfect!'}` : ''}</p><div class="pick"><button type="button" tabindex="-1" data-way="-1" aria-label="Level before"${chosen === 0 ? ' disabled' : ''}>‹</button><h2>${level.id}. ${level.name}</h2><button type="button" tabindex="-1" data-way="1" aria-label="Next level"${chosen === levels.length - 1 ? ' disabled' : ''}>›</button></div><p>${!this.canPlay ? 'Finish the one before first.' : `${best === undefined ? 'Not finished yet' : `Your best: ${best} stayed behind`} · Target: ${targetFor(level)}${from ? `<br>You got to checkpoint ${from} of ${level.spots.length - 1}` : ''}`}</p>${this.canPlay ? `<button type="button" tabindex="-1" class="go">${from ? (onTouch() ? 'Carry on' : 'Press space to carry on') : onTouch() ? 'Play' : 'Press space to play'}</button>` : '<button type="button" tabindex="-1" class="go" disabled>Locked</button>'}${chosen === levels.length - 1 && allDone(progress, levels.map(l => l.id)) ? '<button type="button" tabindex="-1" class="again">Watch the ending</button>' : ''}`;
    card.querySelectorAll<HTMLElement>('[data-way]').forEach(b => b.addEventListener('click', () => this.choose(chosen + Number(b.dataset.way))));
    card.querySelector('.again')?.addEventListener('click', this.onEnding);
    card.querySelector('.go')?.addEventListener('click', this.onPlay);
    this.root.replaceChildren(...this.labels, card);
  }

  draw(clock: number): void {
    drawMap(this.levels.map(l => ({ open: isOpen(this.progress, l.id), done: this.progress.best[l.id] !== undefined, world: l.world ?? 'water', medal: medalFor(l, this.progress.best[l.id]) })), this.chosen, clock);
    const card = document.getElementById('card')?.getBoundingClientRect();
    this.labels.forEach((b, i) => {
      const at = islandAt(i), p = onPage(at.x, at.y - 1.5, at.z + 2.9), shown = i !== this.chosen && i >= this.chosen - 1 && i <= this.chosen + 2 && !(p && card && p.y + 22 > card.top && p.y - 22 < card.bottom && p.x + b.offsetWidth / 2 > card.left && p.x - b.offsetWidth / 2 < card.right);   // the card names the chosen one, and hides what is under it
      b.style.visibility = p && shown ? 'visible' : 'hidden';
      if (p && shown) b.style.transform = `translate(${Math.round(Math.max(b.offsetWidth / 2 + 8, Math.min(innerWidth - b.offsetWidth / 2 - 8, p.x)))}px, ${Math.round(p.y)}px) translate(-50%, -50%)`;
    });
  }
}
