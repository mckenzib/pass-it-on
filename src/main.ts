import { isMuted, play, setMuted, wakeAudio } from './audio';
import { Keyboard } from './input';
import { LEVELS } from './levels';
import { startEngine } from './render/engine';
import { drawGame, drawTitle, resetView, tickView } from './render/world';
import { createGame, step } from './sim/game';
import type { State } from './sim/types';
import { screens } from './ui/screens';

const TICK = 1 / 60, MAX_CATCH_UP = 0.1;
type Mode = 'title' | 'play' | 'paused' | 'over';

const keyboard = new Keyboard();
let mode: Mode = 'title', game: State = createGame(LEVELS[0]), clock = 0, refusedFor = 0, panelIn = 0;

function start(): void {
  game = createGame(LEVELS[0]);
  mode = 'play'; refusedFor = 0; panelIn = 0;
  keyboard.clear();                // the key that started the level is not a jump
  resetView();
  screens.hide();
}
function pause(): void {
  if (mode !== 'play' || game.status !== 'play') return;
  mode = 'paused';
  keyboard.clear();
  screens.pause();
}
function resume(): void { mode = 'play'; keyboard.clear(); screens.hide(); }
function confirm(): void {
  wakeAudio();
  if (mode === 'paused') resume();
  else if (mode !== 'play') start();
}

function hintFor(s: State): string {
  if (s.status !== 'play') return '';
  if (refusedFor > 0) return 'Not here. The next one needs room to arrive.';
  const tip = s.level.tips.find(t => t.spot === s.spot);
  return tip ? (s.usedHere ? tip.after : tip.before) : '';
}

function tick(): void {
  if (refusedFor > 0) refusedFor--;
  const events = step(game, keyboard.read());
  for (const e of events) {
    play(e);
    if (e.type === 'refused') refusedFor = 120;
    if (e.type === 'won') panelIn = 156;         // time to enjoy the beacon
    if (e.type === 'out') panelIn = 54;
  }
  tickView(game, events);
  if (panelIn > 0 && --panelIn === 0) {
    mode = 'over';
    if (game.status === 'won') screens.won(game.family - game.gen, game.level.target, game.tick); else screens.lost();
  }
}

let last = performance.now(), owed = 0;
function frame(now: number): void {
  owed = Math.min(MAX_CATCH_UP, owed + (now - last) / 1000);
  last = now;
  for (; owed >= TICK; owed -= TICK) {
    if (mode === 'paused') continue;
    clock += TICK;
    if (mode === 'play') tick(); else tickView(game, []);
  }
  if (mode === 'title') drawTitle(game, clock); else drawGame(game, clock);
  screens.hud(game);
  screens.hint(mode === 'play' ? hintFor(game) : '');
  requestAnimationFrame(frame);
}

const ready = startEngine(document.getElementById('view') as HTMLCanvasElement, pause);
if (!ready) screens.broken('This game needs WebGL 2, and this browser does not have it turned on.');
else {
  keyboard.attach(window, {
    pause, confirm,
    togglePause: () => { if (mode === 'paused') resume(); else pause(); },
    mute: () => setMuted(!isMuted()),
    restart: () => { if (mode !== 'title') start(); },
  });
  document.getElementById('panel')!.addEventListener('click', confirm);
  screens.title();
  requestAnimationFrame(frame);
}

// For checking the game by script while developing. Left out of the built version.
if (import.meta.env.DEV) {
  Object.assign(window, { debug: { start, get game() { return game; }, set game(g: State) { game = g; }, step, tickView } });
}
