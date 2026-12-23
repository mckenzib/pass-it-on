import { chime, areSoundsOn, fanfare, hush, isMusicOn, music, play, recordMusic, setMusic, setSounds, wakeAudio } from './audio';
import { endingTotal, FINALE, islandAt, litAt, showing, total } from './ending';
import { Keyboard } from './input';
import { LEVELS } from './levels';
import { allDone, browserStore, loadProgress, saveMusic, saveNews, saveSounds, saveResult, saveResume } from './progress';
import { startEngine } from './render/engine';
import { NEWS, newsFor } from './news';
import { endingStep, type Piece } from './music';
import { drawEnding, tickEnding } from './render/ending';
import { drawReplay } from './render/replay';
import { drawGame, drawTitle, resetView, tickView } from './render/world';
import { filmOf, Projector, type Film } from './replay';
import { Recorder } from './run';
import { carryOn, createGame, medalFor, placeOf, step, targetFor } from './sim/game';
import type { Input, State } from './sim/types';
import { familyNote } from './ui/family';
import { LevelMap } from './ui/map';
import { Pads } from './ui/pads';
import { screens, type Do } from './ui/screens';

const TICK = 1 / 60, MAX_CATCH_UP = 0.1;
const RETRY_TICKS = 26;            // after the last of a family, the next sets out within half a second
const PARTY_TICKS = 156;           // time to enjoy the beacon before the result
type Mode = 'title' | 'map' | 'play' | 'paused' | 'result' | 'replay' | 'ending';

const store = browserStore(), keyboard = new Keyboard();
let progress = loadProgress(store, Object.fromEntries(LEVELS.map(l => [l.id, targetFor(l)])));
// A place from an older layout of a level may no longer exist.
if (progress.resume && !(LEVELS.find(l => l.id === progress.resume!.level)?.spots[progress.resume.spot])) progress = { ...progress, resume: null };
let mode: Mode = 'title', current = 0, game: State = createGame(LEVELS[0]), clock = 0;
let recorder = new Recorder(), film: Film | null = null, projector: Projector | null = null, quiet = 0, settled = 0;
let note = { text: '', ticks: 0 }, waiting = 0;
let script: Input[] = [];          // only filled by the checks at the bottom

const map = new LevelMap(LEVELS, () => { wakeAudio(); start(map.chosen); }, () => { wakeAudio(); openEnding(); });
let news = newsFor(progress);       // on show over the title until it is waved away
let showAgain = (): void => {};     // the panel on show, in case the controls in use change
// Redrawn a moment later, so the press that switched controls still lands on the button it was meant for.
const pads = new Pads(() => setTimeout(() => { if (mode === 'title' || mode === 'paused' || mode === 'result') showAgain(); map.refresh(); }, 250));
setSounds(progress.sounds);
setMusic(progress.music);

function enter(next: Mode): void {
  mode = next;
  keyboard.clear();                // the key that brought us here is not a jump
  if (next === 'play') pads.pad.letGoOfButtons(); else pads.pad.clear();
  if (next !== 'map') map.hide();
  if (next !== 'ending') screens.words([], '');
  screens.hide();
}
/** Plays a level: from the checkpoint last reached, or from the top if `fresh` or there is none. */
function start(level: number, fresh = false): void {
  current = level;
  const place = progress.resume;
  recorder = new Recorder();
  if (place?.level !== LEVELS[level].id) game = createGame(LEVELS[level]);
  else if (fresh) { game = createGame(LEVELS[level]); progress = saveResume(progress, null, store); }
  else { game = carryOn({ ...place, level: LEVELS[level] }); recorder = new Recorder(place.run ?? null); recorder.nextPart(); }
  note = { text: '', ticks: 0 }; waiting = 0;
  resetView();
  enter('play');
}
/** The level left part way, or -1. */
const waitingLevel = (): number => LEVELS.findIndex(l => l.id === progress.resume?.level);

function openMap(chosen?: number): void {
  resetView();
  enter('map');
  map.show(progress, chosen);
}
const finished = (): boolean => allDone(progress, LEVELS.map(l => l.id));
const WORLDS = LEVELS.map(l => l.world ?? 'water');
let endTick = 0, jumpMusic = false;
function openEnding(): void {
  resetView();
  endTick = 0; jumpMusic = true;
  enter('ending');
}
function tickEnd(): void {
  if (endTick < total) endTick++;
  tickEnding(endTick, WORLDS, islandAt);
  WORLDS.forEach((_, i) => { if (endTick === litAt(i)) chime(WORLDS.length - 1 - i); });
  if (endTick === FINALE) play({ type: 'won', ...islandAt(0) });
}
/** The first press jumps to the party, so nobody misses the last words by accident. The next goes to the map. */
function skipEnding(): void {
  if (endTick < FINALE - 1) { endTick = FINALE - 1; jumpMusic = true; resetView(); } else openMap();
}
const cheer = (s: State): void => { const medal = medalFor(s.level, s.gen); if (medal) fanfare(medal === 'crown'); };
const REPLAY_SOUNDS = new Set(['stay', 'lost', 'checkpoint']);
function watch(): void {
  if (mode !== 'result' || !film) return;
  resetView();
  projector = new Projector(film);
  quiet = 0;
  enter('replay');
}
function tickReplay(): void {
  const p = projector!;
  // Someone may be reaching for skip just as it ends by itself.
  if (p.done) { endReplay(); settled = clock + 0.6; return; }
  const events = p.next(), won = events.find(e => e.type === 'won'), heard = won ?? (quiet-- <= 0 ? events.find(e => REPLAY_SOUNDS.has(e.type)) : undefined);
  if (heard) { play(heard, p.state.level.world); quiet = 5; }
  if (won) cheer(p.state);
  tickView(p.state, events);
}
function endReplay(): void {
  projector = null;
  settled = 0;
  resetView();
  enter('result');
  showAgain();
}
function pause(): void {
  if (mode !== 'play' || game.status !== 'play') return;
  enter('paused');
  (showAgain = () => screens.pause(game.spot > 0))();
}
function showTitle(): void {
  (showAgain = () => (news.length ? screens.news(news) : screens.title(LEVELS[waitingLevel()]?.name)))();
}
function closeNews(): void {
  news = [];
  progress = saveNews(progress, NEWS.length, store);
  showTitle();
}
function confirm(): void {
  wakeAudio();
  if (mode === 'title' && news.length) { closeNews(); return; }
  if (mode === 'title') { if (waitingLevel() >= 0) start(waitingLevel()); else openMap(); }
  else if (mode === 'map') { if (map.canPlay) start(map.chosen); }
  else if (mode === 'paused') enter('play');
  else if (mode === 'result') { if (clock < settled) return; if (current + 1 < LEVELS.length) start(current + 1); else if (finished()) openEnding(); else openMap(current); }
  else if (mode === 'replay') endReplay();
  else if (mode === 'ending') skipEnding();
}

function hintFor(s: State): string {
  if (note.ticks > 0) return note.text;
  if (s.status !== 'play') return '';
  const tip = s.level.tips.find(t => t.spot === s.spot);
  return tip ? (s.usedHere ? tip.after : tip.before) : '';
}

const LOCAL = new Set(['fire', 'gust', 'flame', 'tide', 'rumble', 'strike']);
/** Cannons, winds, flames and floods further off are seen but not heard. */
const near = (z: number) => Math.abs(z - (game.player?.z ?? Infinity)) < 12;

function readControls(): Input {
  const k = keyboard.read(), t = pads.pad.read();
  return { x: k.x || t.x, z: k.z || t.z, jump: k.jump || t.jump, step: k.step || t.step };
}

function tick(): void {
  if (note.ticks > 0) note.ticks--;
  const input = script.shift() ?? readControls();
  if (game.status === 'play') recorder.add(input);
  const events = step(game, input);
  const heard = new Set<string>();      // a whole row of vents lights with one sound
  for (const e of events) {
    if (!LOCAL.has(e.type) || (near(e.z) && !heard.has(e.type))) { play(e, game.level.world); heard.add(e.type); }
    if (e.type === 'refused') note = { text: 'Not here. The next one needs room to arrive.', ticks: 120 };
    if (e.type === 'checkpoint') note = { text: 'Checkpoint! Here’s a fresh family.', ticks: 90 };
    if (e.type === 'out') waiting = RETRY_TICKS;
    if (e.type === 'checkpoint' || (e.type === 'out' && game.spot > 0)) progress = saveResume(progress, { level: game.level.id, ...placeOf(game), run: recorder.run ?? undefined }, store);
    if (e.type === 'won') progress = saveResume(progress, null, store);
    if (e.type === 'won') cheer(game);
    if (e.type === 'won') { waiting = PARTY_TICKS; progress = saveResult(progress, game.level.id, game.gen, store); }
  }
  tickView(game, events);
  if (waiting === 0 || --waiting > 0) return;
  if (game.status === 'won') {
    enter('result');
    settled = clock + 1;               // someone still jumping for joy must not wave it away unseen
    const behind = game.gen, target = targetFor(game.level), ticks = game.tick, last = current === LEVELS.length - 1, dark = finished() ? 0 : LEVELS.filter(l => progress.best[l.id] === undefined).length;
    film = filmOf(game.level, recorder.run, behind, ticks);
    (showAgain = () => screens.won(behind, target, ticks, last, dark, film !== null))();
  } else {
    newFamily('That was everyone, so a new family sets out from here. You’ve got this!');
  }
}
function newFamily(text: string): void {
  game = carryOn({ level: game.level, ...placeOf(game) });
  recorder.nextPart();
  waiting = 0;
  resetView();
  enter('play');
  note = { text, ticks: 180 };
}
/** Gives up on this family and goes back to the last checkpoint. Whoever already stayed behind still counts, but nobody else has to. */
function tryAgain(): void {
  if ((mode !== 'play' && mode !== 'paused') || game.status === 'won') return;
  if (game.spot === 0) { start(current, true); return; }          // the checkpoint is the start, so the score can start over too
  newFamily('Back to the checkpoint, with a fresh family.');
  progress = saveResume(progress, { level: game.level.id, ...placeOf(game), run: recorder.run ?? undefined }, store);
}

/** The map's tune on the title too, and quieter whenever something else has the floor. */
function playMusic(): void {
  const piece: Piece = mode === 'ending' ? 'ending' : mode === 'title' || mode === 'map' ? 'map' : game.level.world ?? 'water';
  const loud = mode === 'paused' ? 0.35 : mode === 'play' && game.status === 'won' ? 0.3 : 1;
  music(piece, loud, jumpMusic ? endingStep(endTick + 1) : undefined);
  jumpMusic = false;
}

let last = performance.now(), owed = 0;
function frame(now: number): void {
  owed = Math.min(MAX_CATCH_UP, owed + (now - last) / 1000);
  last = now;
  for (; owed >= TICK; owed -= TICK) {
    if (mode === 'paused') continue;
    clock += TICK;
    if (mode === 'play') tick(); else if (mode === 'result') tickView(game, []); else if (mode === 'replay') tickReplay(); else if (mode === 'ending') tickEnd();
  }
  if (mode === 'title') drawTitle(game, clock); else if (mode === 'map') map.draw(clock); else if (mode === 'ending') drawEnding(endTick, clock, WORLDS); else if (mode === 'replay') drawReplay(projector!, clock); else drawGame(game, clock);
  screens.hud(mode === 'title' || mode === 'map' || mode === 'replay' || mode === 'ending' ? null : game);
  if (mode === 'ending') screens.words(showing(endTick, endingTotal(progress.best)), endTick < FINALE ? 'Press space to skip' : endTick > FINALE + 300 ? 'Press space for the map' : '');
  if (mode === 'replay') screens.words([], 'Press space to skip');
  screens.note(mode === 'play' ? familyNote(game) : '');
  screens.hint(mode === 'play' ? hintFor(game) : '');
  pads.draw(mode === 'play' && game.status === 'play');
  playMusic();
  requestAnimationFrame(frame);
}

if (!startEngine(document.getElementById('view') as HTMLCanvasElement, pause)) {
  screens.broken('This game needs WebGL 2, and this browser does not have it turned on.');
} else {
  const tune = document.getElementById('tune')!, fx = document.getElementById('fx')!;
  const showSwitches = () => {
    for (const [b, on, what, key] of [[tune, isMusicOn(), 'music', 'N'], [fx, areSoundsOn(), 'game sounds', 'M']] as const) {
      b.classList.toggle('off', !on);
      b.setAttribute('aria-label', `Turn ${what} ${on ? 'off' : 'on'}`);
      b.title = `Turn ${what} ${on ? 'off' : 'on'} (${key})`;
    }
    if (mode === 'paused') showAgain();          // its buttons say the same
  };
  const toggleMusic = () => { wakeAudio(); setMusic(!isMusicOn()); progress = saveMusic(progress, isMusicOn(), store); showSwitches(); };
  // A blip on turning them on, as a paused game would otherwise stay silent.
  const toggleSounds = () => { wakeAudio(); setSounds(!areSoundsOn()); play({ type: 'checkpoint', x: 0, y: 0, z: 0 }); progress = saveSounds(progress, areSoundsOn(), store); showSwitches(); };
  tune.addEventListener('click', toggleMusic);
  fx.addEventListener('click', toggleSounds);
  showSwitches();
  const restart = () => { if (mode === 'paused' || mode === 'result' || (mode === 'play' && game.status === 'won')) start(current, true); else tryAgain(); };
  const back = () => { if (mode === 'replay') endReplay(); else if (mode === 'title' && news.length) closeNews(); else if (mode === 'play' || mode === 'paused' || mode === 'result') openMap(current); else if (mode === 'title' || mode === 'ending') openMap(); };
  keyboard.attach(window, {
    pause, confirm, sounds: toggleSounds, music: toggleMusic, restart, watch, back,
    togglePause: () => { if (mode === 'paused') enter('play'); else pause(); },
    choose: way => { if (mode === 'map') map.choose(map.chosen + way); },
  });
  document.getElementById('panel')!.addEventListener('click', e => {
    const what = (e.target as HTMLElement).dataset.do as Do | undefined;
    if (!what) { confirm(); return; }
    wakeAudio();
    if (what === 'retry') tryAgain(); else if (what === 'music') toggleMusic(); else if (what === 'sounds') toggleSounds(); else if (what === 'restart') restart(); else if (what === 'watch') watch(); else back();
  });
  // On the click, not the finger lifting: the click would go on to press whatever comes up next.
  document.getElementById('view')!.addEventListener('click', () => { if (mode === 'ending' || mode === 'replay') confirm(); });
  document.getElementById('menu')!.addEventListener('click', pause);
  // Phones do not always say the window lost focus when you switch apps.
  document.addEventListener('visibilitychange', () => { hush(document.hidden); if (document.hidden) pause(); });
  if (!news.length && progress.news !== NEWS.length) progress = saveNews(progress, NEWS.length, store);      // a new player starts up to date
  showTitle();
  requestAnimationFrame(frame);
}

// For checking the game by script while developing. Left out of the built version.
if (import.meta.env.DEV) {
  const wanted = LEVELS.findIndex(l => l.id === Number(new URLSearchParams(location.search).get('level')));   // ?level=9 goes straight to it
  if (wanted >= 0) start(wanted);
  if (location.search === '?ending') openEnding();
  Object.assign(window, { debug: { recordMusic, start, ending: (t = 0) => { openEnding(); while (endTick < t) tickEnd(); }, get game() { return game; }, get mode() { return mode; }, get projector() { return projector; }, run: (inputs: Input[]) => { script = [...inputs]; }, skip: (ticks: number) => { for (let i = 0; i < ticks; i++) tick(); } } });
}
