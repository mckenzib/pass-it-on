import { isMuted, play, setMuted, wakeAudio } from './audio';
import { Keyboard } from './input';
import { LEVELS } from './levels';
import { browserStore, loadProgress, saveMuted, saveResult } from './progress';
import { startEngine } from './render/engine';
import { drawGame, drawTitle, resetView, tickView } from './render/world';
import { createGame, step } from './sim/game';
import type { Input, State } from './sim/types';
import { LevelMap } from './ui/map';
import { Pads } from './ui/pads';
import { screens, type Do } from './ui/screens';

const TICK = 1 / 60, MAX_CATCH_UP = 0.1;
const RETRY_TICKS = 26;            // losing starts the level over within half a second
const PARTY_TICKS = 156;           // time to enjoy the beacon before the result
type Mode = 'title' | 'map' | 'play' | 'paused' | 'result';

const store = browserStore(), keyboard = new Keyboard();
let progress = loadProgress(store);
let mode: Mode = 'title', current = 0, game: State = createGame(LEVELS[0]), clock = 0;
let note = { text: '', ticks: 0 }, waiting = 0;
let script: Input[] = [];          // only filled by the checks at the bottom

const map = new LevelMap(LEVELS, () => { wakeAudio(); start(map.chosen); });
let showAgain = (): void => {};     // the panel on show, in case the controls in use change
const pads = new Pads(() => { if (mode !== 'play' && mode !== 'map') showAgain(); map.refresh(); });
setMuted(progress.muted);

function enter(next: Mode): void {
  mode = next;
  keyboard.clear();                // the key that brought us here is not a jump
  if (next === 'play') pads.pad.letGoOfButtons(); else pads.pad.clear();
  if (next !== 'map') map.hide();
  screens.hide();
}
function start(level: number): void {
  current = level;
  game = createGame(LEVELS[level]);
  note = { text: '', ticks: 0 }; waiting = 0;
  resetView();
  enter('play');
}
function openMap(chosen?: number): void {
  resetView();
  enter('map');
  map.show(progress, chosen);
}
function pause(): void {
  if (mode !== 'play' || game.status !== 'play') return;
  enter('paused');
  (showAgain = screens.pause)();
}
function confirm(): void {
  wakeAudio();
  if (mode === 'title') openMap();
  else if (mode === 'map') { if (map.canPlay) start(map.chosen); }
  else if (mode === 'paused') enter('play');
  else if (mode === 'result') { if (current + 1 < LEVELS.length) start(current + 1); else openMap(current); }
}

function hintFor(s: State): string {
  if (note.ticks > 0) return note.text;
  if (s.status !== 'play') return '';
  const tip = s.level.tips.find(t => t.spot === s.spot);
  return tip ? (s.usedHere ? tip.after : tip.before) : '';
}

/** Cannons and winds further off are seen but not heard. */
const near = (z: number) => Math.abs(z - (game.player?.z ?? Infinity)) < 12;

function readControls(): Input {
  const k = keyboard.read(), t = pads.pad.read();
  return { x: k.x || t.x, z: k.z || t.z, jump: k.jump || t.jump, step: k.step || t.step };
}

function tick(): void {
  if (note.ticks > 0) note.ticks--;
  const events = step(game, script.shift() ?? readControls());
  for (const e of events) {
    if ((e.type !== 'fire' && e.type !== 'gust') || near(e.z)) play(e);
    if (e.type === 'refused') note = { text: 'Not here. The next one needs room to arrive.', ticks: 120 };
    if (e.type === 'out') waiting = RETRY_TICKS;
    if (e.type === 'won') { waiting = PARTY_TICKS; progress = saveResult(progress, game.level.id, game.family - game.gen, store); }
  }
  tickView(game, events);
  if (waiting === 0 || --waiting > 0) return;
  if (game.status === 'won') {
    enter('result');
    const left = game.family - game.gen, { target } = game.level, ticks = game.tick, last = current === LEVELS.length - 1;
    (showAgain = () => screens.won(left, target, ticks, last))();
  } else {
    start(current);
    note = { text: 'The flame went out, so it’s back to the start. You’ve got this!', ticks: 210 };
  }
}

let last = performance.now(), owed = 0;
function frame(now: number): void {
  owed = Math.min(MAX_CATCH_UP, owed + (now - last) / 1000);
  last = now;
  for (; owed >= TICK; owed -= TICK) {
    if (mode === 'paused') continue;
    clock += TICK;
    if (mode === 'play') tick(); else if (mode === 'result') tickView(game, []);
  }
  if (mode === 'title') drawTitle(game, clock); else if (mode === 'map') map.draw(clock); else drawGame(game, clock);
  screens.hud(mode === 'title' || mode === 'map' ? null : game);
  screens.hint(mode === 'play' ? hintFor(game) : '');
  pads.draw(mode === 'play' && game.status === 'play');
  requestAnimationFrame(frame);
}

if (!startEngine(document.getElementById('view') as HTMLCanvasElement, pause)) {
  screens.broken('This game needs WebGL 2, and this browser does not have it turned on.');
} else {
  const mute = () => { setMuted(!isMuted()); progress = saveMuted(progress, isMuted(), store); };
  const restart = () => { if (mode === 'play' || mode === 'paused' || mode === 'result') start(current); };
  const back = () => { if (mode === 'play' || mode === 'paused' || mode === 'result') openMap(current); };
  keyboard.attach(window, {
    pause, confirm, mute, restart, back,
    togglePause: () => { if (mode === 'paused') enter('play'); else pause(); },
    choose: way => { if (mode === 'map') map.choose(map.chosen + way); },
  });
  document.getElementById('panel')!.addEventListener('click', e => {
    const what = (e.target as HTMLElement).dataset.do as Do | undefined;
    if (!what) { confirm(); return; }
    wakeAudio();
    if (what === 'mute') { mute(); showAgain(); } else if (what === 'restart') restart(); else back();
  });
  document.getElementById('menu')!.addEventListener('click', pause);
  // Phones do not always say the window lost focus when you switch apps.
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  (showAgain = screens.title)();
  requestAnimationFrame(frame);
}

// For checking the game by script while developing. Left out of the built version.
if (import.meta.env.DEV) {
  Object.assign(window, { debug: { start, get game() { return game; }, get mode() { return mode; }, run: (inputs: Input[]) => { script = [...inputs]; }, skip: (ticks: number) => { for (let i = 0; i < ticks; i++) tick(); } } });
}
