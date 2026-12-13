import { isMuted } from '../audio';
import { FAMILY_CSS } from '../render/people';
import type { State } from '../sim/types';

const el = (id: string): HTMLElement => document.getElementById(id)!;
export const clockText = (ticks: number): string => `${Math.floor(ticks / 3600)}:${String(Math.floor(ticks / 60) % 60).padStart(2, '0')}`;

/** All text here is our own, so it can carry simple markup. */
function panel(title: string, body: string, go = '', small = ''): void {
  const p = el('panel');
  p.hidden = false;
  p.innerHTML = `<h1>${title}</h1><p>${body}</p>${go && `<button type="button" class="go">${go}</button>`}${small && `<small>${small}</small>`}`;
}
let hintText = '', hudText = '';

export const screens = {
  title: () => panel('Pass It On', 'One family, one flame. Whenever one of you stops, the body stays behind for the next to climb on. Get the flame to the beacon.', 'Press space to play', 'Arrow keys to move, space to jump, X to stop and become a step. P pauses, M mutes, R starts the level over.'),
  pause: () => panel('Paused', 'Take your time.', 'Press space to carry on', 'R starts the level over'),
  lost: () => panel('The flame went out', 'That was the last of the family. See if fewer can stay behind.', 'Press space to try again'),
  won: (left: number, target: number, ticks: number) => panel('Passed on!', `${left} of the family made it, in ${clockText(ticks)}.<br>${left > target ? 'That’s better than the target!' : left === target ? 'Right on target.' : `The target is ${target}.`}`, 'Press space to play again'),
  broken: (why: string) => panel('Sorry', why),
  hide: () => { el('panel').hidden = true; },
  hud: (s: State) => {
    const text = `${s.gen}/${s.family} ${clockText(s.tick)} ${isMuted()}`;
    if (text === hudText) return;
    hudText = text;
    el('left').innerHTML = FAMILY_CSS.slice(0, s.family).map((c, i) => `<span class="life" style="background:${i < s.gen ? 'rgba(255,255,255,.16)' : c}"></span>`).join('');
    el('left').setAttribute('aria-label', `${s.family - s.gen} of the family left`);
    el('right').textContent = (isMuted() ? 'Muted  ' : '') + clockText(s.tick);
  },
  hint: (text: string) => {
    if (text === hintText) return;
    hintText = text;
    const h = el('hint');
    h.style.opacity = text ? '1' : '0';
    if (text) h.textContent = text;
  },
};
