import { chime, areSoundsOn, fanfare, hush, isMusicOn, music, play, recordMusic, setMusic, setSounds, wakeAudio } from './audio';
import { endingTotal, FINALE, islandAt, litAt, showing, total } from './ending';
import { DAILY, dayNumber, islandFor } from './daily/island';
import { nextIsland, shareText } from './daily/share';
import { challengeText, Ghost, judge, linkCode, openCode, type Challenge } from './challenge';
import { Keyboard } from './input';
import { LEVELS } from './levels';
import { allDone, browserStore, isOpen, loadProgress, saveDaily, saveDailyResume, saveMusic, saveNews, saveSounds, saveResult, saveResume } from './progress';
import { startEngine } from './render/engine';
import { NEWS, newsFor } from './news';
import { endingStep, type Piece } from './music';
import { drawEnding, tickEnding } from './render/ending';
import { drawReplay } from './render/replay';
import { drawGame, drawTitle, resetView, tickView } from './render/world';
import { filmOf, Projector, type Film } from './replay';
import { Recorder } from './run';
import { carryOn, createGame, medalFor, placeOf, step, targetFor } from './sim/game';
import type { Input, Level, State } from './sim/types';
import { familyNote } from './ui/family';
import { LevelMap } from './ui/map';
import { onTouch, Pads } from './ui/pads';
import { screens, type Do } from './ui/screens';

const TICK = 1 / 60, MAX_CATCH_UP = 0.1;
const RETRY_TICKS = 26;            // after the last of a family, the next sets out within half a second
const PARTY_TICKS = 156;           // time to enjoy the beacon before the result
type Mode = 'title' | 'map' | 'play' | 'paused' | 'result' | 'replay' | 'ending';

const store = browserStore(), keyboard = new Keyboard();
let progress = loadProgress(store, Object.fromEntries(LEVELS.map(l => [l.id, targetFor(l)])));
// A place from an older layout of a level may no longer exist.
if (progress.resume && !(LEVELS.find(l => l.id === progress.resume!.level)?.spots[progress.resume.spot])) progress = { ...progress, resume: null };
// The daily island comes after the sixteen levels. `trying` is a day being looked at while developing.
let trying = 0, today = { day: dayNumber(new Date()), level: islandFor(dayNumber(new Date())) };
let split: number[] = [];          // how many stayed behind in each section of it so far
const ISLAND = LEVELS.length;
let mode: Mode = 'title', current = 0, game: State = createGame(LEVELS[0]), clock = 0;
let recorder = new Recorder(), film: Film | null = null, projector: Projector | null = null, quiet = 0, settled = 0;
let note = { text: '', ticks: 0 }, waiting = 0;
let offer: Challenge | null = null, bad: 'damaged' | 'changed' | null = null;       // what a friend's link held
let ghost: Ghost | null = null;     // their family, while racing it
let link: string | null = null;     // the run just finished, ready to send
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
const levelAt = (i: number): Level => (i === ISLAND ? today.level : LEVELS[i]);
const onIsland = (): boolean => game.level.id === DAILY;
/** Remembers the last checkpoint, or forgets it. The daily island has a place of its own. */
function keepPlace(there: boolean): void {
  if (ghost) return;               // a race is not saved, and leaves the place that was
  const run = recorder.run ?? undefined;
  if (onIsland()) progress = saveDailyResume(progress, there ? { level: today.day, ...placeOf(game), run, split } : null, store);
  else progress = saveResume(progress, there ? { level: game.level.id, ...placeOf(game), run } : null, store);
}
/** Moves on to today's island. Never called while one is being played, so midnight takes nothing away. */
function turnThePage(): void {
  const day = trying || dayNumber(new Date());
  if (day !== today.day) today = { day, level: islandFor(day) };
}
/** Plays a level: from the checkpoint last reached, or from the top if `fresh` or there is none. */
function start(level: number, fresh = false): void {
  dropChallenge();
  current = level;
  const l = levelAt(level), daily = l.id === DAILY, kept = progress.daily?.resume, place = daily ? kept : progress.resume;
  recorder = new Recorder();
  split = [];
  if (place?.level !== (daily ? today.day : l.id) || !l.spots[place.spot]) game = createGame(l);
  else if (fresh) { game = createGame(l); keepPlace(false); }
  else { if (daily) split = kept!.split; game = carryOn({ ...place, level: l }); recorder = new Recorder(place.run ?? null); recorder.nextPart(); }
  note = { text: '', ticks: 0 }; waiting = 0;
  resetView();
  enter('play');
}
/** Races the family in a friend's link, always from the top. */
function race(): void {
  const their = offer!;
  current = LEVELS.indexOf(their.level);
  game = createGame(their.level);
  ghost = new Ghost(their);
  recorder = new Recorder();
  split = [];
  note = { text: '', ticks: 0 }; waiting = 0;
  resetView();
  enter('play');
}
/** Done with the link, so reloading the page does not bring it back. */
function dropChallenge(): void {
  if (offer || bad) history.replaceState(null, '', location.pathname + location.search);
  offer = bad = ghost = null;
}
/** Looks for a challenge in the address. It takes over from whatever is on; a level being played keeps its last checkpoint. */
async function readAddress(): Promise<void> {
  const found = await openCode(location.hash, LEVELS);
  if (!found) return;
  offer = bad = ghost = null;
  if (typeof found === 'string') bad = found; else { offer = found; game = createGame(found.level); }
  projector = null;
  resetView();
  enter('title');
  showTitle();
}
const newHere = (): boolean => !progress.resume && Object.keys(progress.best).length === 0;
/** The level left part way, or -1. */
const waitingLevel = (): number => LEVELS.findIndex(l => l.id === progress.resume?.level);

function openMap(chosen?: number): void {
  if (offer && chosen !== undefined && !isOpen(progress, LEVELS[chosen].id)) chosen = undefined;      // a challenge can be on a level still to come
  dropChallenge();
  turnThePage();
  resetView();
  enter('map');
  map.show(progress, finished() || trying ? today : null, chosen);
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
  (showAgain = () => (bad ? screens.badLink(bad) : offer ? screens.challenge(offer.level.name, offer.gen, newHere()) : news.length ? screens.news(news) : screens.title(LEVELS[waitingLevel()]?.name)))();
}
function closeNews(): void {
  news = [];
  progress = saveNews(progress, NEWS.length, store);
  showTitle();
}
function confirm(): void {
  wakeAudio();
  if (mode === 'title' && offer) { race(); return; }
  if (mode === 'title' && bad) { dropChallenge(); showTitle(); return; }
  if (mode === 'title' && news.length) { closeNews(); return; }
  if (mode === 'title') { if (waitingLevel() >= 0) start(waitingLevel()); else openMap(); }
  else if (mode === 'map') { if (map.canPlay) start(map.chosen); }
  else if (mode === 'paused') enter('play');
  else if (mode === 'result') { if (clock < settled) return; if (ghost) { if (judge(scoreNow(), offer!) === 'lost') race(); else openMap(current); } else if (current + 1 < LEVELS.length) start(current + 1); else if (current !== ISLAND && finished()) openEnding(); else openMap(current); }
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
  ghost?.keepUp(game.tick);
  const heard = new Set<string>();      // a whole row of vents lights with one sound
  for (const e of events) {
    if (!LOCAL.has(e.type) || (near(e.z) && !heard.has(e.type))) { play(e, game.level.world); heard.add(e.type); }
    if (e.type === 'refused') note = { text: 'Not here. The next one needs room to arrive.', ticks: 120 };
    if (e.type === 'checkpoint') note = { text: 'Checkpoint! Here’s a fresh family.', ticks: 90 };
    if (e.type === 'out') waiting = RETRY_TICKS;
    if ((e.type === 'checkpoint' || e.type === 'won') && onIsland()) split = [...split, game.gen - split.reduce((a, b) => a + b, 0)];
    if (e.type === 'checkpoint' || (e.type === 'out' && game.spot > 0)) keepPlace(true);
    if (e.type === 'won') keepPlace(false);
    if (e.type === 'won') cheer(game);
    if (e.type === 'won') { waiting = PARTY_TICKS; makeLink(); progress = ghost && !isOpen(progress, game.level.id) ? progress : onIsland() ? saveDaily(progress, today.day, split, store) : saveResult(progress, game.level.id, game.gen, store); }
  }
  tickView(game, events);
  if (waiting === 0 || --waiting > 0) return;
  if (game.status === 'won') {
    enter('result');
    settled = clock + 1;               // someone still jumping for joy must not wave it away unseen
    const behind = game.gen, target = targetFor(game.level), ticks = game.tick, last = current === LEVELS.length - 1, dark = finished() ? 0 : LEVELS.filter(l => progress.best[l.id] === undefined).length;
    film = filmOf(game.level, recorder.run, behind, ticks);
    said = '';
    if (ghost) { const mine = scoreNow(), their = offer!, counts = isOpen(progress, game.level.id); (showAgain = () => screens.raced(judge(mine, their), mine, their, counts, film !== null, link !== null, said))(); return; }
    if (onIsland()) { (showAgain = () => screens.island(behind, target, ticks, bestToday(), trying ? 'This is a trial island.' : nextIsland(new Date(), today.day), film !== null, said))(); return; }
    (showAgain = () => screens.won(behind, target, ticks, last, dark, film !== null, link !== null, said))();
  } else {
    newFamily('That was everyone, so a new family sets out from here. You’ve got this!');
  }
}
const scoreNow = () => ({ gen: game.gen, tick: game.tick });
/** Gets the link ready during the party, as a phone only opens its share sheet straight after a tap. */
function makeLink(): void {
  link = null;
  if (onIsland()) return;           // that has a result of its own to share
  const of = game;
  void linkCode(of.level, recorder.run).then(code => {
    if (!code || game !== of) return;
    link = `${location.origin}${location.pathname}#c=${code}`;
    if (mode === 'result') showAgain();
  });
}
let said = '';                      // what became of the last try at sharing
/** The result to share: the best of the day, or this one if the save is about some other day. */
const shareable = (): number[] => (progress.daily?.day === today.day ? progress.daily.split : split);
const bestToday = (): number => shareable().reduce((a, b) => a + b, 0);
/** Some browsers only allow the older way. */
async function copy(text: string): Promise<void> {
  try { await navigator.clipboard.writeText(text); return; } catch { /* try the older way */ }
  const box = document.createElement('textarea');
  box.value = text;
  document.body.append(box);
  box.select();
  const done = document.execCommand('copy');
  box.remove();
  if (!done) throw new Error('No way to copy');
}
async function share(): Promise<void> {
  if (mode !== 'result' || (!onIsland() && !link)) return;
  const from = game, text = link && !onIsland() ? challengeText(game.level.name, game.gen, link) : shareText(today.day, shareable(), targetFor(game.level), location.origin + location.pathname);
  try {
    if (onTouch() && navigator.share) { await navigator.share({ text }); return; }
    await copy(text);
    said = onIsland() ? 'Copied!' : 'Link copied!';
  } catch (e) {
    if ((e as Error).name === 'AbortError') return;              // they closed the share sheet
    said = 'Could not copy';
  }
  if (mode === 'result' && game === from) showAgain();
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
  if (game.spot === 0) { if (ghost) race(); else start(current, true); return; }          // the checkpoint is the start, so the score can start over too
  newFamily('Back to the checkpoint, with a fresh family.');
  keepPlace(true);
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
  if (mode === 'title') drawTitle(game, clock); else if (mode === 'map') map.draw(clock); else if (mode === 'ending') drawEnding(endTick, clock, WORLDS); else if (mode === 'replay') drawReplay(projector!, clock); else drawGame(game, clock, ghost);
  screens.hud(mode === 'title' || mode === 'map' || mode === 'replay' || mode === 'ending' ? null : game, ghost && ghost.state.gen);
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
  const restart = () => { if (mode === 'paused' || mode === 'result' || (mode === 'play' && game.status === 'won')) { if (ghost) race(); else start(current, true); } else tryAgain(); };
  const back = () => { if (mode === 'replay') endReplay(); else if (mode === 'title' && news.length && !offer && !bad) closeNews(); else if (mode === 'play' || mode === 'paused' || mode === 'result') openMap(current); else if (mode === 'title' || mode === 'ending') openMap(); };
  keyboard.attach(window, {
    pause, confirm, sounds: toggleSounds, music: toggleMusic, restart, watch, share: () => void share(), back,
    togglePause: () => { if (mode === 'paused') enter('play'); else pause(); },
    choose: way => { if (mode === 'map') map.choose(map.chosen + way); },
  });
  document.getElementById('panel')!.addEventListener('click', e => {
    const what = (e.target as HTMLElement).dataset.do as Do | undefined;
    if (!what) { confirm(); return; }
    wakeAudio();
    if (what === 'retry') tryAgain(); else if (what === 'music') toggleMusic(); else if (what === 'sounds') toggleSounds(); else if (what === 'restart') restart(); else if (what === 'watch') watch(); else if (what === 'share' || what === 'challenge' || what === 'reply') void share(); else back();
  });
  // On the click, not the finger lifting: the click would go on to press whatever comes up next.
  document.getElementById('view')!.addEventListener('click', () => { if (mode === 'ending' || mode === 'replay') confirm(); });
  document.getElementById('menu')!.addEventListener('click', pause);
  // Phones do not always say the window lost focus when you switch apps.
  document.addEventListener('visibilitychange', () => { hush(document.hidden); if (document.hidden) pause(); });
  if (!news.length && progress.news !== NEWS.length) progress = saveNews(progress, NEWS.length, store);      // a new player starts up to date
  // A moment is needed to unpack a challenge, so the title waits for it rather than flashing past.
  if (location.hash.startsWith('#c=')) void readAddress(); else showTitle();
  addEventListener('hashchange', () => void readAddress());
  requestAnimationFrame(frame);
}

// For checking the game by script while developing. Left out of the built version.
if (import.meta.env.DEV) {
  const wanted = LEVELS.findIndex(l => l.id === Number(new URLSearchParams(location.search).get('level')));   // ?level=9 goes straight to it
  if (wanted >= 0) start(wanted);
  if (location.search === '?ending') openEnding();
  trying = Math.max(0, Math.floor(Number(new URLSearchParams(location.search).get('day'))));                  // ?day=3 goes straight to island 3, beaten or not
  if (trying) { turnThePage(); if (progress.daily && progress.daily.day > trying) progress = { ...progress, daily: undefined }; start(ISLAND); }
  Object.assign(window, { debug: { recordMusic, start, ending: (t = 0) => { openEnding(); while (endTick < t) tickEnd(); }, get game() { return game; }, get mode() { return mode; }, get projector() { return projector; }, run: (inputs: Input[]) => { script = [...inputs]; }, skip: (ticks: number) => { for (let i = 0; i < ticks; i++) tick(); } } });
}
