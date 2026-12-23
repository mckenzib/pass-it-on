import { areSoundsOn, isMusicOn } from '../audio';
import { FAMILY_CSS } from '../render/people';
import { forTouch, onTouch } from './pads';
import { familySize } from '../sim/game';
import type { News } from '../news';
import type { State } from '../sim/types';

const el = (id: string): HTMLElement => document.getElementById(id)!;
export const clockText = (ticks: number): string => `${Math.floor(ticks / 3600)}:${String(Math.floor(ticks / 60) % 60).padStart(2, '0')}`;

/** What a panel's extra buttons can do. On a phone they stand in for keys. */
export type Do = 'retry' | 'restart' | 'map' | 'music' | 'sounds' | 'watch' | 'share';
let shared = '';
const LABEL: Record<Do, () => string> = { share: () => shared || (onTouch() ? 'Share' : 'Copy your result'), watch: () => 'Watch your run', retry: () => 'Back to checkpoint', restart: () => 'Start level over', map: () => 'Map', music: () => `Music: ${isMusicOn() ? 'on' : 'off'}`, sounds: () => `Game sounds: ${areSoundsOn() ? 'on' : 'off'}` };

/** Space and Enter work everywhere, so the button is for clicks only. All text here is our own, so it can carry simple markup. */
function panel(title: string, body: string, go = '', small = '', more: Do[] = [], always: Do[] = []): void {
  // A phone has no keys to press, so it gets buttons in place of the small print.
  if (onTouch()) { go = go.replace(/^Press space (to|for) (the )?/, ''); go = go && go[0].toUpperCase() + go.slice(1); small = ''; } else more = [];
  more = [...always, ...more];
  const p = el('panel');
  p.hidden = false;
  p.innerHTML = `<h1>${title}</h1><p>${body}</p>${go && `<button type="button" tabindex="-1" class="go">${go}</button>`}${small && `<small>${small}</small>`}${more.length ? `<div class="more">${more.map(d => `<button type="button" tabindex="-1" data-do="${d}">${LABEL[d]()}</button>`).join('')}</div>` : ''}`;
}
let hintText = '', hudText = '', noteText = '', wordsText = '';

export const screens = {
  title: (resume?: string) => resume ? panel('Pass It On', `Welcome back! You were part way through<br>${resume}.`, 'Press space to carry on', 'Escape goes to the map.', ['map']) : panel('Pass It On', 'One family, one flame. Whenever one of you stops, the body stays behind for the next to climb on. Get the flame to the beacon.', 'Press space to play', 'Arrow keys to move, space to jump, X to stop and become a step. R goes back to the last checkpoint. P pauses, N turns the music on or off, M the game sounds.'),
  news: (news: News[]) => panel('What’s new', news.map(n => `<span class="news"><b>${n.title}</b><br>${n.text}</span>`).join(''), 'Press space to continue'),
  pause: (checkpoint: boolean) => panel('Paused', 'Take your time.', 'Press space to carry on', `${checkpoint ? 'While you play, R goes back to the last checkpoint. ' : ''}From here, R starts the whole level over. Escape goes to the map.`, ['restart', 'map', 'music', 'sounds'], checkpoint ? ['retry'] : []),
  won: (behind: number, target: number, ticks: number, last: boolean, dark: number, watch: boolean) => panel(behind < target ? 'Better than perfect!' : behind === target ? 'Perfect family!' : 'Passed on!',
    `${behind} stayed behind, in ${clockText(ticks)}.<br>${behind < target ? `The target was ${target}. You’ve earned a crown!` : behind === target ? 'Right on target, so your beacon burns gold.' : `The target is ${target}. Can fewer stay behind?`}${last && dark ? `<br>Light the other ${dark === 1 ? 'beacon' : `${dark} beacons`} to see the ending.` : ''}`,
    last && !dark ? 'Press space to carry on' : last ? 'Press space for the map' : 'Press space for the next level', `${watch ? 'V shows your run. ' : ''}R plays it again.${last ? '' : ' Escape goes to the map.'}`, last ? ['restart'] : ['restart', 'map'], watch ? ['watch'] : []),
  /** A daily island finished. `best` is today's best so far. */
  island: (behind: number, target: number, ticks: number, best: number, next: string, watch: boolean, said = '') => {
    shared = said;
    panel(behind < target ? 'Better than perfect!' : behind === target ? 'Perfect family!' : 'Island done!',
      `${behind} stayed behind, in ${clockText(ticks)}.<br>${behind <= target ? `The target was ${target}.` : `The target is ${target}. Can fewer stay behind?`}${best < behind ? ` Your best today is ${best}.` : ''}<br>Next island in ${next}.`,
      'Press space for the map', `C copies your result. ${watch ? 'V shows your run. ' : ''}R plays it again.`, ['restart'], watch ? ['share', 'watch'] : ['share']);
  },
  broken: (why: string) => panel('Sorry', why),
  hide: () => { el('panel').hidden = true; },
  /** The family and clock, when there is a game on. */
  hud: (s: State | null) => {
    const text = s ? `${s.gen}/${s.family} ${clockText(s.tick)}` : '-';
    if (text === hudText) return;
    hudText = text;
    el('left').hidden = !s;
    el('right').hidden = !s;
    document.body.classList.toggle('ingame', !!s);
    if (!s) return;
    el('right').textContent = clockText(s.tick);
    const size = familySize(s.level, s.spot), first = s.family - size;
    el('left').innerHTML = Array.from({ length: size }, (_, i) => `<span class="life${first + i < s.gen ? ' gone' : ''}" style="background-color:${FAMILY_CSS[(first + i) % FAMILY_CSS.length]}"></span>`).join('') + `<span class="count">${s.family - s.gen} left</span>`;
    el('left').setAttribute('aria-label', `${s.family - s.gen} of the family left`);
  },
  /** Big words over the ending, and how to move on. */
  words: (lines: string[], small: string) => {
    if (onTouch()) small = small.replace('Press space', 'Tap');
    const text = [...lines, small].join('|');
    if (text === wordsText) return;
    wordsText = text;
    el('words').innerHTML = lines.map((l, i) => `<p class="${i ? 'big' : ''}">${l}</p>`).join('');
    el('skip').textContent = small;
  },
  /** A bubble pointing at the family count. */
  note: (text: string) => {
    if (text === noteText) return;
    noteText = text;
    el('note').hidden = !text;
    el('note').textContent = text;
    document.body.classList.toggle('noting', !!text);
  },
  hint: (words: string) => {
    const text = forTouch(words);
    if (text === hintText) return;
    hintText = text;
    const h = el('hint');
    h.style.opacity = text ? '1' : '0';
    if (text) h.textContent = text;
  },
};
