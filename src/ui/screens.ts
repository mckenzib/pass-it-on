import { areSoundsOn, isMusicOn } from '../audio';
import { FAMILY_CSS } from '../render/people';
import { forTouch, onTouch } from './pads';
import { familySize } from '../sim/game';
import type { News } from '../news';
import type { State } from '../sim/types';
import type { Score, Verdict } from '../challenge';

const el = (id: string): HTMLElement => document.getElementById(id)!;
export const clockText = (ticks: number): string => `${Math.floor(ticks / 3600)}:${String(Math.floor(ticks / 60) % 60).padStart(2, '0')}`;

/** Close races need a decimal. */
const raceTime = (ticks: number): string => `${clockText(ticks)}.${Math.floor(ticks % 60 / 6)}`;

/** What a panel's extra buttons can do. On a phone they stand in for keys. */
export type Do = 'retry' | 'restart' | 'map' | 'music' | 'sounds' | 'watch' | 'share' | 'challenge' | 'reply';
let shared = '';
const LABEL: Record<Do, () => string> = { challenge: () => shared || 'Challenge a friend', reply: () => shared || 'Send yours back', share: () => shared || (onTouch() ? 'Share' : 'Copy your result'), watch: () => 'Watch your run', retry: () => 'Back to checkpoint', restart: () => 'Start level over', map: () => 'Map', music: () => `Music: ${isMusicOn() ? 'on' : 'off'}`, sounds: () => `Game sounds: ${areSoundsOn() ? 'on' : 'off'}` };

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
  won: (behind: number, target: number, ticks: number, last: boolean, dark: number, watch: boolean, send: boolean, said = '') => { shared = said; panel(behind < target ? 'Better than perfect!' : behind === target ? 'Perfect family!' : 'Passed on!',
    `${behind} stayed behind, in ${clockText(ticks)}.<br>${behind < target ? `The target was ${target}. You’ve earned a crown!` : behind === target ? 'Right on target, so your beacon burns gold.' : `The target is ${target}. Can fewer stay behind?`}${last && dark ? `<br>Light the other ${dark === 1 ? 'beacon' : `${dark} beacons`} to see the ending.` : ''}`,
    last && !dark ? 'Press space to carry on' : last ? 'Press space for the map' : 'Press space for the next level', `${send ? 'C copies a challenge link. ' : ''}${watch ? 'V shows your run. ' : ''}R plays it again.${last ? '' : ' Escape goes to the map.'}`, last ? ['restart'] : ['restart', 'map'], [...(send ? ['challenge' as const] : []), ...(watch ? ['watch' as const] : [])]); },
  /** A friend's link was opened. Someone new also hears how the game works. */
  challenge: (level: string, behind: number, fresh: boolean) => panel('A challenge!',
    `${level}: they left ${behind || 'nobody'} behind.<br>Can you ${behind ? 'leave fewer' : 'match that'}?${fresh ? '<br>Whoever stops becomes a step for the next of the family. Get the flame to the beacon.' : ''}`,
    'Press space to take it on', `Arrow keys to move, space to jump, X to stop and become a step.${fresh ? '' : ' Escape goes to the map.'}`, [], ['map']),
  badLink: (why: 'damaged' | 'changed') => panel('Hmm!', why === 'damaged' ? 'This challenge link is damaged, or part of it is missing. Ask your friend to send it again.' : 'This level has changed since your friend played it, so their run can’t be raced any more.', 'Press space for the game'),
  raced: (verdict: Verdict, mine: Score, theirs: Score, counts: boolean, watch: boolean, send: boolean, said = '') => {
    shared = said;
    const tied = mine.gen === theirs.gen;
    panel(verdict === 'won' ? 'You beat them!' : verdict === 'lost' ? 'They win this one!' : 'It’s a draw!',
      `${mine.gen} stayed behind. They left ${tied ? 'the same' : theirs.gen}.${tied && verdict !== 'draw' ? `<br>You took ${raceTime(mine.tick)}. They took ${raceTime(theirs.tick)}.` : ''}${counts ? '' : '<br>You haven’t reached this level yet, so it won’t show on your map.'}`,
      verdict === 'lost' ? 'Press space to try again' : 'Press space for the map', `${send ? 'C copies a link to send yours back. ' : ''}${watch ? 'V shows your run. ' : ''}${verdict === 'lost' ? 'Escape goes to the map.' : 'R tries again.'}`,
      verdict === 'lost' ? ['map'] : ['restart'], [...(send ? ['reply' as const] : []), ...(watch ? ['watch' as const] : [])]);
  },
  /** A daily island finished. `best` is today's best so far. */
  island: (behind: number, target: number, ticks: number, best: number, next: string, watch: boolean, said = '') => {
    shared = said;
    panel(behind < target ? 'Better than perfect!' : behind === target ? 'Perfect family!' : 'Island done!',
      `${behind} stayed behind, in ${clockText(ticks)}.<br>${behind <= target ? `The target was ${target}.` : `The target is ${target}. Can fewer stay behind?`}${best < behind ? ` Your best today is ${best}.` : ''}<br>${next}`,
      'Press space for the map', `C copies your result. ${watch ? 'V shows your run. ' : ''}R plays it again.`, ['restart'], watch ? ['share', 'watch'] : ['share']);
  },
  broken: (why: string) => panel('Sorry', why),
  hide: () => { el('panel').hidden = true; },
  /** The family and clock, when there is a game on, and how many a friend's ghosts have left so far. */
  hud: (s: State | null, them: number | null = null) => {
    const text = s ? `${s.gen}/${s.family} ${clockText(s.tick)} ${them}` : '-';
    if (text === hudText) return;
    hudText = text;
    el('left').hidden = !s;
    el('right').hidden = !s;
    document.body.classList.toggle('ingame', !!s);
    el('them').hidden = !s || them === null;
    document.body.classList.toggle('racing', them !== null);
    if (s && them !== null) el('them').textContent = `You ${s.gen} · Them ${them}`;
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
