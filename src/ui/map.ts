import { onPage } from '../render/engine';
import { drawMap, islandAt } from '../render/world';
import { isOpen, type Progress } from '../progress';
import { onTouch } from './pads';
import { targetFor } from '../sim/game';
import type { Level, World } from '../sim/types';

const WORLDS: Record<World, string> = { water: 'Water world', ice: 'Ice world', lava: 'Lava world' };

/** The chain of islands: which one is chosen, and the labels over the picture. */
export class LevelMap {
  chosen = 0;
  private root = document.getElementById('map')!;
  private labels: HTMLButtonElement[] = [];
  private progress: Progress = { best: {}, muted: false, resume: null };
  constructor(private levels: Level[], private onPlay: () => void) {}

  get canPlay(): boolean { return isOpen(this.progress, this.levels[this.chosen].id); }

  /** Shows the map with this level chosen, or the furthest one open. */
  show(progress: Progress, chosen?: number): void {
    this.progress = progress;
    this.chosen = chosen ?? this.levels.reduce((far, l, i) => (isOpen(progress, l.id) ? i : far), 0);
    this.root.hidden = false;
    this.fill();
  }
  hide(): void { this.root.hidden = true; }

  choose(i: number): void {
    const next = Math.max(0, Math.min(this.levels.length - 1, i));
    if (next !== this.chosen) { this.chosen = next; this.fill(); }
  }

  /** Draws the labels again, as the words depend on the controls in use. */
  refresh(): void { if (!this.root.hidden) this.fill(); }

  private fill(): void {
    const { levels, progress, chosen } = this, level = levels[chosen], best = progress.best[level.id], from = progress.resume?.level === level.id ? progress.resume.spot : 0;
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
    card.innerHTML = `<p class="world">${WORLDS[level.world ?? 'water']}</p><h2>${level.name}</h2><p>${!this.canPlay ? 'Finish the one before first.' : `${best === undefined ? 'Not finished yet' : `Your best: ${best} stayed behind`} · Target: ${targetFor(level)}${from ? `<br>You got to checkpoint ${from} of ${level.spots.length - 1}` : ''}`}</p>${this.canPlay ? `<button type="button" tabindex="-1" class="go">${from ? (onTouch() ? 'Carry on' : 'Press space to carry on') : onTouch() ? 'Play' : 'Press space to play'}</button>` : ''}`;
    card.querySelector('.go')?.addEventListener('click', this.onPlay);
    this.root.replaceChildren(...this.labels, card);
  }

  draw(clock: number): void {
    drawMap(this.levels.map(l => ({ open: isOpen(this.progress, l.id), done: this.progress.best[l.id] !== undefined, world: l.world ?? 'water' })), this.chosen, clock);
    this.labels.forEach((b, i) => {
      const at = islandAt(i), p = onPage(at.x, at.y - 1.5, at.z + 2.9), shown = i !== this.chosen && i >= this.chosen - 1 && i <= this.chosen + 2;   // the card names the chosen one
      b.style.visibility = p && shown ? 'visible' : 'hidden';
      if (p && shown) b.style.transform = `translate(${Math.round(Math.max(b.offsetWidth / 2 + 8, Math.min(innerWidth - b.offsetWidth / 2 - 8, p.x)))}px, ${Math.round(p.y)}px) translate(-50%, -50%)`;
    });
  }
}
