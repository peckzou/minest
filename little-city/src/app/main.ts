// The app: wiring and the main loop (CONTRACTS section 12). Owner: Interface.
//
//   world → staged resolve → view → life, once per edit (src/app/game.ts)
//   signals.advance → resolver.poll → life.update → view.render, once per frame
//
// Which town opens:
//   #t=<code>          a share link: that town, as a copy (design section 15)
//   ?post=<id>         a Global Village post: the player's own town, then that post's town as a visit
//   ?scenario=<name>   a scenario (never saved)
//   ?seed=<n>          a fresh island with that seed (&gen=1 for the first island generator)
//   otherwise          the autosaved town, or a fresh island
//
// How sharp the page is drawn governs itself (src/render/quality.ts): it starts at the sharpest the
// screen allows (a step below, on a big 1x screen) and steps down only while frames are slow or uneven. ?quality=<level> holds a level (0
// the sharpest); under automation (browser tests, captures) the sharpest is held unless
// ?quality=auto. ?ink=full|half fixes the ink and the pixel ratio as before. A small touch screen
// also gets a smaller crowd in life; ?density=1|2|3 (the highest rule tier that dresses the town)
// overrides it.
//
// Seasons and weather (design section 13a) run by themselves; ?season=spring|summer|autumn|winter|
// festival|<year 0..1> and ?weather=auto|clear|cloudy|rain|storm|fog|wind|snow hold them (a scenario
// can name them too), and &settle=1 brings the weather in at once (settled snow included).
//
// The words are in the player's language (src/i18n): ?lang=en|zh|es|fr|pt|ja|ko|de|tr shows one without remembering it.
//
// window.__lc is the debug handle browser tests and the console use.

import { sceneNote, type SceneNote } from './scene-note';
import { createStatsStrip } from '@/ui/stats/strip';
import { createStatsWatch } from '@/ui/stats/watch';
import { hash } from '@/core/rand';
import type { Edit, Terrain, World } from '@/core/world';
import type { LifeRuntime } from '@/life/api';
import { createLife } from '@/life/runtime';
import { mischiefOf } from '@/life/mischief/director';
import { raidsOf } from '@/life/raid/raids';
import { applyCalendar } from '@/life/season';
import { createSignals, type TownSignals } from '@/life/signals';
import { createTownView, type CameraPose } from '@/render/index';
import { columnTops, fitTops } from '@/render/camera';
import { createGovernor, deviceLevel, startLevel } from '@/render/quality';
import { createPace } from './pace';
import type { ShapePlan } from '@/resolve/plan';
import { buildScenario, scenarioResolveOptions, type CameraSpec, type Scenario } from '@/scenario';
import { generateTerrain, initialWorld, NEW_ISLAND_GEN, terrainOf, type TerrainGen } from '@/terrain/terrain';
import { download, townFromHash, townPicture, townPictures } from '@/ui/files';
import { dressDue, onlyStartingTrees } from '@/ui/growth';
import { isPhone } from '@/ui/dom';
import { createInterface, type Interface } from '@/ui/interface';
import { mountSchoolPanel, type SchoolPanel } from '@/ui/school/school-panel'; // minest: the School City's skills panel
import { mountQuestUi, type QuestUi } from '@/ui/school/journey/quest-ui'; // minest: 求学之旅 story
import { createHero } from '@/ui/school/hero/hero'; // minest: the School City's learner character
import { mountInterior, type Interior } from '@/ui/school/interior'; // minest: walking into a school (school-interiors/)
import { mountHeroPanel } from '@/ui/school/hero/hero-panel';
import { learnerOfProgress, readProgress, setBonusXpSource } from '@/ui/school/progress';
import { placesXp, readPlaces } from '@/school/places'; // minest: Places found
import { decodeTown, encodeTown, isTall, loadTown } from '@/world/save';
import { SIZE_X } from '@/core/grid'; // minest: Whole fits the land (landView)
import type { PostTown } from '@/ui/forum-button';
import { frameDrawn, slowDevice, startAnalytics, track, townShown } from './analytics';
import { setLifeLow } from '@/life/quality';
import { createAutosave } from './autosave';
import { createGame, type GameStart } from './game';
import { createMusic } from './music';
import { browserLibrary } from './library';
import { createKeeper, ID_KEY } from './towns';
import { dismissLoader } from './loader';
import { setBaseLook, setCoat } from '@/style/coats'; // minest
import { setStyle } from '@/core/style'; // minest
import type { Decor } from '@/minest/decor'; // minest
import { consoleAnswers, consoleHello, consoleLang, consoleMode, rest, sendConsole } from './console'; // minest: My World's console
import { connectConsole } from '@/ui/console-keys'; // minest
import { askLearner, linkLearner } from './learner-link'; // minest: the learner kept with the Minest account
import { currentLang, LANG_KEY, loadLanguage, pickLang, t, type Lang } from '@/i18n';
import { festivalStyleFor, setFestivalStyle } from '@/style/festival-style';

function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** A new island: the newest generator (design section 6), unless the URL asks for the first (tests pin it). */
function freshIsland(seed: number, pinned?: TerrainGen): GameStart {
  const gen: TerrainGen = pinned ?? (new URLSearchParams(location.search).get('gen') === '1' ? 1 : NEW_ISLAND_GEN);
  const terrain = generateTerrain(seed, gen);
  return { terrain, world: initialWorld(seed, terrain, gen) };
}
/** A saved or shared town: on the island its own generator made (World.terrainGen; absent = 1). */
const townOf = (world: World): GameStart => ({ world, terrain: terrainOf(world) });
const newSeed = (): number => hash(Date.now() | 0, 'island', Math.floor(Math.random() * 0x7fffffff)) | 0;

// minest: asked now, used before the School City's panels read the learner (the town loads meanwhile).
const learnerAsked = askLearner();
// minest: ?skill=<id> opens that skill's card (My World's backpack sends here); ?cards=1 is the cards alone (below).
const askedSkill = ((s) => (s && /^[\w-]{1,80}$/.test(s) ? s : null))(new URLSearchParams(location.search).get('skill'));
const cardsOnly = new URLSearchParams(location.search).get('cards') === '1' && !consoleMode;

// ── which language (src/i18n) ────────────────────────────────────────────
// Before anything says a word: ?lang= (a preview), then the player's choice, else English.
// minest: the browser's languages are not asked; the 中文 / EN button on the page switches.
await loadLanguage(pickLang({ param: new URLSearchParams(location.search).get('lang'), chosen: storage()?.getItem(LANG_KEY) }));
// The festival the winter brings follows the language: the Spring Festival for Chinese speakers.
setFestivalStyle(festivalStyleFor(currentLang()));
if (cardsOnly) {
  // minest: My World's 技能卡 tab — the shelf, and no town. The rest of this module is never reached on that page.
  await (await import('./cards-page')).cardsPage(learnerAsked, currentLang() === 'zh' ? 'zh' : 'en');
  await new Promise<never>(() => {});
}
// The tab's name in the player's language (a link shared in another opens with that language's title).
document.title = t('Little City: A hand-drawn city builder in your browser');

// ── which town ───────────────────────────────────────────────────────────
const params = new URLSearchParams(location.search);
const scenarioName = params.get('scenario');
const seedParam = params.get('seed');
// The scenarios are fetched only when one is asked for. Never import them at the top of this file: some
// (scenarios/core/grown-*) plan a whole town as they load, and all of them together were four fifths of
// the page's start on a slow phone, for players who never see one (tests/e2e/start.e2e.test.ts).
let scn: Scenario | undefined = scenarioName ? (await import('@/scenario/discover')).findScenario(scenarioName) : undefined;
if (scenarioName && !scn) console.warn(`no scenario named '${scenarioName}'`);

// My towns (src/app/towns.ts): the keeper files the saved town in the library before anything can be saved over it.
/** The town on screen, once the game exists (the keeper asks before it does). */
let gameNow: { readonly world: World; readonly terrain: Terrain } | null = null;
/** Something of the player's is on the island: more than its starting trees, or reshaped land. */
const isTown = (w: World): boolean => (w.terrainEdits?.size ?? 0) > 0 || !onlyStartingTrees(w, gameNow?.world === w ? gameNow.terrain : terrainOf(w));
// minest: in My World's console the town belongs to the island, and this browser's own towns are left alone.
const asked = await consoleHello();
const keeper = createKeeper({
  storage: consoleMode ? null : storage(),
  library: browserLibrary(storage()).then((r) => r.library),
  worth: isTown,
  onTrouble: () => ui?.feedback.toast(t('My towns could not be written just now. The town you are on is still saved.')),
});

const given = asked?.town ? decodeTown(asked.town) : null;
const saved = consoleMode ? (given?.ok ? given.world : null) : scn || seedParam !== null ? null : loadTown(storage());
const shared = consoleMode ? null : townFromHash(location.hash);
/** A shared town opened by someone who has a town of their own: shown, but not saved over theirs until they say so. */
let visiting = false;
let start: GameStart;
let scenarioCamera: CameraSpec | undefined;
// minest: the School City (its scenario, the player's saved town, or the first visit) draws its overview with lighter ink.
let schoolLook = false;
if (shared?.ok) {
  start = townOf(shared.world);
  visiting = saved !== null;
  scn = undefined;
} else if (scn) {
  const built = buildScenario(scn);
  start = { world: built.world, terrain: built.terrain, resolve: scenarioResolveOptions(scn) };
  scenarioCamera = built.cameras[0];
  schoolLook = scn.name === 'school-city';
} else if (saved) {
  start = townOf(saved);
  schoolLook = true;
  keeper.current = keeper.savedId;
} else if (consoleMode && asked?.start === 'island') {
  start = freshIsland(newSeed());
} else if (seedParam === null && params.get('gen') === null) {
  // minest: a first visit opens the School City (scenarios/school-city), as a town of the player's own
  // (saved and editable, unlike ?scenario=). ?seed= still makes a random island, and so does New island.
  // This scenario alone, not '@/scenario/discover': that one loads every scenario (see above).
  const built = buildScenario((await import('../../scenarios/school-city/school-city.scenario')).default);
  start = townOf(built.world);
  scenarioCamera = built.cameras[0];
  schoolLook = true;
} else {
  start = freshIsland(seedParam !== null ? Number(seedParam) | 0 : newSeed());
}
if (schoolLook) {
  // setBaseLook, not setStyle alone: setCoat (below, and from the console) rebuilds LOOK and would reset these to 1.
  setBaseLook('inkOverview', 0.55);
  setBaseLook('inkOverviewStrength', 0.7);
  setStyle('look', 'inkOverview', 0.55);
  setStyle('look', 'inkOverviewStrength', 0.7);
}

// ── device settings ──────────────────────────────────────────────────────
const inkParam = params.get('ink');
setCoat(params.get('original') === '1' ? null : params.get('coat')); // minest: ?coat=pocket …
const densityParam = Number(params.get('density'));
const density = densityParam === 1 || densityParam === 2 || densityParam === 3 ? densityParam : undefined;
/** The town with the decoration density (rule tiers) asked for in the URL, if any. */
const tiered = (s: GameStart): GameStart => (density === undefined ? s : { ...s, resolve: { ...s.resolve, maxTier: density } });

/** minest: what is set out from the backpack. */
let decorNow: Decor | null = null;

// ── the parts ────────────────────────────────────────────────────────────
const canvas = document.getElementById('town') as HTMLCanvasElement;
// ?draw=packed or ?draw=plain: how the town's target is laid out (src/render/packed.ts), for the tests.
const drawParam = params.get('draw');
const view = createTownView(canvas, {
  ink: inkParam === 'full' || inkParam === 'half' ? inkParam : 'auto',
  ...(drawParam === 'packed' || drawParam === 'plain' ? { packed: drawParam === 'packed' } : {}),
});
let signals: TownSignals = createSignals(start.world.seed);
applyCalendar(signals, params.get('season') ?? scn?.season, params.get('weather') ?? scn?.weather, params.get('settle') === '1' || (scn !== undefined && (scn.season !== undefined || scn.weather !== undefined)));
let life: LifeRuntime = createLife(view.stage, signals);
let ui: Interface | null = null;
let note: SceneNote | null = null;
const statsWatch = createStatsWatch({ shape: () => game.shape });
let statsStrip: ReturnType<typeof createStatsStrip> | null = null;
/** The numbers on screen: on, except on a phone, where there is no room for them; the player's own choice (the menu) either way. */
const STATS_KEY = 'little-city.stats';
let statsOn = (storage()?.getItem(STATS_KEY) ?? (isPhone() ? 'off' : 'on')) === 'on';

const autosave = createAutosave({
  storage: storage(),
  world: () => game.world,
  write: (w) => {
    if (!consoleMode) return keeper.save(w);
    if (!asked) return false;
    sendConsole('save', { town: encodeTown(w) });
    return true;
  },
  onFail: () => ui?.feedback.toast(t('This browser will not let the town be saved, so it lasts only until you close the page.')),
});
autosave.enabled = !scn && !visiting;
if (given && !given.ok) {
  autosave.enabled = false;
  sendConsole('trouble', { what: 'unreadable' });
}

/**
 * Frames still to come whose length says nothing of how fast the page is drawn: the town was just
 * resolved or rebuilt (an edit, its dressing). The quality governor leaves them out.
 */
let busyFrames = 0;
let lastDressed = -Infinity;
/** Mischief's edit is being shown: its changed buildings are redrawn a few a frame, not all in this one. */
let fromMischief = false;
let ghostQueued = false;
/** The dressed town is ready and the loading drawing is to go once it has been drawn. */
let loaderDue = false;
const BUSY_FRAMES = 3;
/** Milliseconds of the page's own work on the town since the last frame began. */
let townWork = 0;
/** When the dressing is worked out: at once, or on a slow device a little after the edit is drawn. */
const pace = createPace();

/** A forum visit under way: the post, the player's own world held in memory to go back to, and the banner. */
let forumVisit: {
  post: PostTown;
  mine: { start: GameStart; current: string | null; autosave: boolean; visiting: boolean; camera: CameraPose };
  /** The town as it was opened: once the world is another, the player has changed it. */
  opened: World;
  copied(): void;
  closeBanner(): void;
} | null = null;
// (Declared here, before the game is made: the game reports a change as it starts.)

const game = createGame(tiered(start), {
  // CONTRACTS section 12: setTown before life.sync, so the instances exist.
  show(shape: ShapePlan, landed: Edit | null, more?: readonly Edit[]) {
    const t = performance.now();
    busyFrames = BUSY_FRAMES;
    pace.shown();
    // Mischief's edits are spread over frames. The player's own (a click, a growth piece) draws what it
    // changed and leaves mischief's waiting rebuilds waiting. Undo, redo, abort and a new town draw all now.
    view.setTown(shape, null, { spread: fromMischief || (landed !== null ? 'waiting' : false) });
    life.sync({ shape, dressing: null });
    townShown(shape, landed !== null);
    for (const e of landed ? [landed, ...(more ?? [])] : []) {
      if (e.type === 'placeBlock') signals.emit('blockLanded', e.cell);
      if (e.type === 'eraseBlock') signals.emit('blockRemoved', e.cell);
    }
    townWork += performance.now() - t;
  },
  changed() {
    ui?.sync();
    keepVisitedTown();
    autosave.schedule();
  },
});

gameNow = game;

// Mischief (design section 13b): what it does reaches the town as ordinary edits, one undo step per act.
// The background piano: the page's, not a town's (it plays on through a new island).
const music = createMusic();

const mischief = mischiefOf(view.stage);
/** Runs one of mischief's edits with its rebuilds spread over frames. */
const spreading = (run: () => void): void => {
  fromMischief = true;
  try {
    run();
  } finally {
    fromMischief = false;
  }
};
mischief.connect({
  begin: () => game.begin(),
  apply: (edits) => spreading(() => game.editAll(edits)),
  end: () => game.end(),
  abort: () => void game.abort(),
  edit: (edits) => spreading(() => game.editAll(edits)),
  amend: (edits) => spreading(() => game.amend(edits)),
});

/** A different town: life and the signals start over with its seed; the held time of day carries across. */
function open(next: GameStart): void {
  const holding = signals.holding;
  mischief.detach();
  const { seasonHolding, weatherHolding } = signals;
  life.dispose();
  // A new island must not wait out the old one's dressing interval and show its props meanwhile.
  lastDressed = -Infinity;
  pace.reset();
  signals = createSignals(next.world.seed);
  signals.hold(holding);
  if (seasonHolding !== 'run') signals.holdSeason(seasonHolding);
  if (weatherHolding !== 'auto') signals.holdWeather(weatherHolding);
  life = createLife(view.stage, signals);
  game.restart(tiered(next));
}

/** A picture of the town on screen for My towns, if it is a kept town. */
function snap(): void {
  if (!autosave.enabled || keeper.current === null) return;
  const pic = townPicture(canvas, render);
  if (pic) keeper.thumb(pic);
}
/** Before the town on screen gives way to another: its last edits saved, its picture taken. */
function leaving(): void {
  if (!autosave.enabled) return;
  autosave.flush();
  if (consoleMode) return;
  snap();
}
/** The world when the last growth finished: growing again over it is another try, not a new town. */
let grownWorld: World | null = null;
const fileName = (name: string): string => `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'my-town'}.littlecity`;

function leaveSpecialTown(): void {
  endForumVisit();
  scn = undefined;
  visiting = false;
  autosave.enabled = true;
  if (!consoleMode && (location.search || location.hash)) history.replaceState(null, '', location.pathname);
}

// ── Global Village: visiting a post's town, and making it the player's (src/ui/forum-button.ts) ──
function endForumVisit(): void {
  forumVisit?.closeBanner();
  forumVisit = null;
}
/**
 * Opens a post's town to look at: the player's own town saved and its picture taken first, then held in
 * memory (Back to my town reopens it from there, not from storage, which a browser may refuse). Always
 * visiting mode, also for a player with no town of their own; nothing of theirs is written.
 */
function visitPost(post: PostTown, then: { back(): void; copied(): void }): string | null {
  const read = decodeTown(post.code);
  if (!read.ok) return t('This town needs a newer Little City.');
  // A town still growing must not go on growing into the town being opened: the player's own is put
  // down whole first (it is what they come back to); one they set growing in a town they were visiting stops.
  if (forumVisit) ui?.growth.stop();
  else ui?.growth.skip(true);
  const mine = forumVisit?.mine ?? (leaving(), { start: { world: game.world, terrain: game.terrain }, current: keeper.current, autosave: autosave.enabled, visiting, camera: view.getCamera() });
  endForumVisit();
  visiting = true;
  autosave.enabled = false;
  keeper.current = null;
  open(townOf(read.world));
  view.setCamera(homeCamera());
  const closeBanner = ui!.feedback.banner(t("This is {name}'s town.", { name: post.name }), [
    {
      label: t('Make a copy'),
      primary: true,
      run() {
        const why = copyPost(post);
        if (why) ui?.feedback.toast(why);
        else then.copied();
      },
    },
    {
      label: t('Back to my town'),
      run() {
        backFromVisit();
        then.back();
      },
    },
  ]);
  forumVisit = { post, mine, opened: game.world, copied: then.copied, closeBanner };
  return null;
}
/**
 * The player changed the town they are visiting (a piece put down, the land shaped, a town grown, mischief):
 * it becomes a copy of theirs there and then, as the banner's Make a copy would make it, with the change in
 * it, and the banner goes. Not in a browser that keeps no towns: there the visit stays a visit, and Back to my
 * town still has the player's own town to go back to.
 */
function keepVisitedTown(): void {
  const v = forumVisit;
  if (!v || game.world === v.opened || autosave.failed) return;
  if (copyPost(v.post) === null) v.copied();
}
/** Back to my town after a forum visit: the world held in memory, as it was, where the camera was. */
function backFromVisit(): void {
  const v = forumVisit;
  if (!v) return;
  // A town set growing in the town visited stops there: it must not carry on in the player's own.
  ui?.growth.stop();
  endForumVisit();
  open(v.mine.start);
  view.setCamera(v.mine.camera);
  keeper.current = v.mine.current;
  visiting = v.mine.visiting;
  autosave.enabled = v.mine.autosave;
}
/**
 * Make a copy: the post's town becomes a new town in My towns, named for its poster, remembering the post
 * (posting it later says what it was built on). From a visit of this post, with what the player built.
 * Never written over a town of the player's: the keeper starts a new entry.
 */
function copyPost(post: PostTown): string | null {
  const name = t("{name}'s town", { name: post.name });
  if (forumVisit?.post.id === post.id) {
    endForumVisit();
  } else {
    const read = decodeTown(post.code);
    if (!read.ok) return t('This town needs a newer Little City.');
    ui?.growth.skip(true);
    leaving();
    endForumVisit();
    open(townOf(read.world));
    view.setCamera(homeCamera());
  }
  keeper.detach();
  keeper.adopt(name, post.id);
  leaveSpecialTown();
  autosave.schedule();
  ui?.feedback.toast(t('{town} is yours now. It is in My towns.', { town: name }));
  return null;
}

function resize(): void {
  view.resize(canvas.clientWidth || window.innerWidth, canvas.clientHeight || window.innerHeight);
}
window.addEventListener('resize', resize);
resize();
const opening = view.getCamera();
/** The whole-island view a new island opens on (Escape with nothing open glides back to it). */
/**
 * minest (2026-12-02): the opening view, drawn back and moved over all the land there is now. The School City fills much of
 * the 150-column map, and ⛰ More land (City mode's Terrain) adds ground round it: Whole shows all of it.
 */
function landView(c: CameraPose): CameraPose {
  const h = game.terrain.height;
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (let i = 0; i < h.length; i++) {
    if (h[i]! === 0) continue;
    const x = i % SIZE_X, z = (i / SIZE_X) | 0;
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (z < z0) z0 = z;
    if (z > z1) z1 = z;
  }
  if (x0 === Infinity) return c;
  // The opening view (zoom 1.6) fitted an island about 64 columns across on the 84-column map: in the same proportion here.
  const fits = (64 * SIZE_X) / 84 * (1.6 / c.zoom), across = Math.max(x1 - x0, z1 - z0) + 1;
  return { ...c, zoom: across > fits ? (c.zoom * fits) / across : c.zoom, target: [(x0 + x1 + 1) / 2, c.target[1], (z0 + z1 + 1) / 2] };
}
function homeCamera(): CameraPose {
  const c = landView(opening);
  // A phone held upright: pull back so the island's width fits the screen.
  const home = window.innerWidth < window.innerHeight ? { ...c, zoom: Math.max(0.7, c.zoom * Math.min(1, (window.innerWidth / window.innerHeight) * 1.05)) } : c;
  // A town taller than the old 32 storeys: drawn back and lifted until its tops are in the picture too.
  return isTall(game.world) ? fitTops(home, columnTops(game.world.blocks.keys()), canvas.clientWidth || window.innerWidth, canvas.clientHeight || window.innerHeight) : home;
}
view.setCamera(scenarioCamera ?? homeCamera());

function render(): void {
  view.render(signals);
}

// The town is saved, the choice remembered, and the page opened again in the new language (the
// interface is built once, in one language). A ?lang= in the address would win, so it goes.
function chooseLanguage(lang: Lang): void {
  try {
    storage()?.setItem(LANG_KEY, lang);
  } catch {
    // not remembered: this page still changes
  }
  autosave.flush();
  consoleLang(lang);
  const url = new URL(location.href);
  url.searchParams.set('lang', lang);
  if (!consoleMode && storage()?.getItem(LANG_KEY) === lang) url.searchParams.delete('lang');
  // The same address with a #town in it would only move to the anchor: reload it.
  if (url.toString() === location.href) location.reload();
  else location.replace(url.toString());
}

ui = createInterface({
  view,
  game,
  visiting: () => visiting,
  language: { current: currentLang, choose: chooseLanguage },
  stats: {
    get on() {
      return statsOn;
    },
    set(on) {
      statsOn = on;
      statsStrip?.hide(!on);
      try {
        storage()?.setItem(STATS_KEY, on ? 'on' : 'off');
      } catch {
        // No storage: the choice lasts until the page closes.
      }
    },
  },
  time: {
    get holding() {
      return signals.holding;
    },
    hold: (mode) => signals.hold(mode),
    get phase() {
      return signals.time.phase;
    },
    glide: (mode) => signals.glideTime(mode),
    scrub: (phase) => signals.scrubTime(phase),
  },
  seasons: {
    get seasonHolding() {
      return signals.seasonHolding;
    },
    holdSeason: (mode) => signals.holdSeason(mode),
    get year() {
      return signals.season.year;
    },
    glideSeason: (mode) => signals.glideSeason(mode),
    scrubYear: (year) => signals.scrubYear(year),
    get weatherHolding() {
      return signals.weatherHolding;
    },
    holdWeather: (mode) => signals.holdWeather(mode),
  },
  renderNow: render,
  homeCamera,
  forum: {
    town() {
      let code = '';
      try {
        code = encodeTown(game.world);
      } catch {
        // a town that cannot be written cannot be posted either
      }
      return { code, worth: code !== '' && isTown(game.world), from: forumVisit ? null : keeper.from, visiting };
    },
    picture() {
      // The post's picture and, from the same frame, the small one the feed's cards show (about 15 KB).
      const pics = townPictures(canvas, render, [
        { width: 640, quality: 0.78 },
        { width: 320, quality: 0.7 },
      ]);
      return pics ? { full: pics[0]!, thumb: pics[1] ?? null } : null;
    },
    visit: visitPost,
  },
  newIsland(seed) {
    if (consoleMode) sendConsole('replace', { town: encodeTown(game.world) });
    decorNow?.clear();
    leaving();
    keeper.detach();
    leaveSpecialTown();
    // A seed found for a kind of island (src/terrain/kinds.ts) was found on the newest generator.
    open(seed === undefined ? freshIsland(newSeed()) : freshIsland(seed, NEW_ISLAND_GEN));
    if (consoleMode) autosave.schedule();
  },
  openTown(world) {
    if (consoleMode) sendConsole('replace', { town: encodeTown(game.world) });
    decorNow?.clear();
    leaving();
    keeper.detach();
    leaveSpecialTown();
    open(townOf(world));
    autosave.schedule();
    ui?.feedback.toast(t('Town opened. It is in My towns now too.'));
  },
  growing(name, regrow) {
    // Grown over a town built by hand: that town stays as it was in My towns, and this is a new one.
    if (!regrow && autosave.enabled && game.world !== grownWorld && isTown(game.world)) {
      leaving();
      keeper.detach();
    }
    keeper.suggestName(name);
  },
  grown() {
    grownWorld = game.world;
  },
  ...(consoleMode ? {} : { towns: {
    async list() {
      leaving();
      const towns = await keeper.list();
      return { towns, current: autosave.enabled ? keeper.current : null };
    },
    open(id) {
      leaving();
      const result = keeper.open(id);
      if (!result.ok) return result.reason;
      leaveSpecialTown();
      open(townOf(result.world));
      return null;
    },
    rename: (id, name) => keeper.rename(id, name),
    remove: (id) => keeper.remove(id),
    download(id) {
      void keeper.list().then((all) => {
        const town = all.find((t) => t.id === id);
        if (town) download(new Blob([town.code], { type: 'text/plain' }), fileName(town.name));
      });
    },
  } }),
});
// minest: the School City's learner (a figure in the town that wears what is learned) and its sheet.
let schoolPanel: SchoolPanel | null = null;
// In My World the answers are Minest's; the rest of the learner is this frame's, merged with the account's copy first.
const schoolAnswers = consoleMode ? consoleAnswers(asked?.answers ?? null) : storage();
await linkLearner(learnerAsked, storage(), schoolAnswers);
const placesFound = readPlaces(storage());
setBonusXpSource(() => placesXp(placesFound));
const schoolLearner = () => learnerOfProgress(schoolPanel?.progress() ?? readProgress(storage()), placesXp(placesFound));
const hero = createHero({
  view,
  ui,
  storage: storage(),
  learner: schoolLearner,
  found: placesFound,
  reducedMotion: () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches,
});
schoolPanel = mountSchoolPanel(ui.el, schoolAnswers, (x, y, z) => ui.glideTo([x, y, z], 5), {
  learned(outcome, from, onEnd) {
    heroPanel.refresh();
    hero.learned(outcome, from, () => {
      onEnd();
      heroPanel.refresh(true);
    });
  },
  goToSchool: (s) => hero.goToSchool(s),
  bonusXp: () => placesXp(placesFound),
  canEnter: (s) => interior?.can(s) === true,
  enterInterior: (s) => void interior?.open(s),
}, chooseLanguage); // minest: the 中文 / EN key, and in My World the answers are Minest's
const heroPanel = mountHeroPanel(schoolPanel.el, ui.el, hero, schoolLearner, placesFound, (x, y, z) => ui.glideTo([x, y, z], 5), {
  // minest: the backpack's skill cards (the shelf reads the journey; its buttons close the backpack first)
  journey: () => schools.journey(),
  learned: (id) => schools.progress()[id]?.done === true,
  play: (s, k) => (heroPanel.close(), schools.play(s, k)),
  take: (s, k) => (heroPanel.close(), quest ? quest.navigate(s, k) : schools.open(s.id)),
  system: (id) => (heroPanel.close(), schools.showCompass(id)),
});
hero.onTap = () => heroPanel.open();
hero.onDiscover = (found) => {
  heroPanel.refresh(true);
  schoolPanel?.found(found.map((p) => p.id)); // minest: 求学之旅 logs each Place found
};
const schools = schoolPanel;
// minest: walking into a school (src/school/interiors.ts lists which): its bubble and the sheet's 🚪; not in My World's console.
const interior: Interior | null = consoleMode ? null : mountInterior({
  host: ui.el,
  hero,
  lang: () => (currentLang() === 'zh' ? 'zh' : 'en'),
  rest,
  covered: () => schools.isOpen || heroPanel.isOpen || document.querySelector('.lc-bc-back, .lc-ch-back') !== null,
  flying: () => ui.fly.active,
  locateOn: (x, y, z) => ui.glideTo([x, y, z], 5),
  skill: (s, k) => schools.play(s, k),
  fallbackFocus: () => schools.button, // the sheet it was opened from is closed: back to its 🏫 key
});
// minest: 求学之旅 — the story's quest card, the ❓ over its schools and the character card (not in My World's console).
const quest: QuestUi | null = consoleMode ? null : mountQuestUi({
  host: ui.el,
  view,
  hero,
  lang: () => (currentLang() === 'zh' ? 'zh' : 'en'),
  store: storage(),
  journey: () => schools.journey(),
  saveJourney: () => schools.saveJourney(),
  learned: (id) => schools.progress()[id]?.done === true,
  play: (s, k) => schools.play(s, k),
  covered: () => schools.isOpen || heroPanel.isOpen || interior?.isOpen === true,
  locateOn: (x, y, z) => ui.glideTo([x, y, z], 5),
  fly: { active: () => ui.fly.active, enter: () => ui.fly.enter(), exit: () => ui.fly.exit({ instant: true }), key: (fn) => (ui.fly.extraKey = fn) },
  openSchool: (s) => schools.open(s.id),
  showGrowth: () => schools.showGrowth(),
});
schools.story.extra = (k) => quest?.transferFor(k) ?? null;
schools.story.changed = () => quest?.refresh();
schools.story.navigate = (s, k) => quest?.navigate(s, k);
schools.story.card = (k) => (schools.close(), heroPanel.openCard(k.id)); // minest: a result screen's 🃏 opens the card in the backpack
if (askedSkill && !consoleMode) heroPanel.openCard(askedSkill);
if (consoleMode) {
  decorNow = connectConsole({ ui, game, view, schools, flush: () => autosave.flush(), chooseLanguage, look: asked?.look ?? {}, decor: asked?.decor, hero, places: placesFound, air: { wind: (x, z) => signals.wind(x, z), night: () => signals.time.isNight }, sky: {
    state: () => ({ time: signals.holding, season: signals.seasonHolding, weather: signals.weatherHolding }),
    hold(what, value) {
      if (what === 'time') signals.hold(value as never);
      else if (what === 'season') signals.holdSeason(value as never);
      else signals.holdWeather(value as never);
      ui?.sync();
    },
  } }).decor;
  // A new town is the island's from the start, not only once something is built on it.
  if (!saved) autosave.schedule();
}
if (keeper.savedUnreadable) ui.feedback.toast(t('Your last town could not be opened by this version of Little City. It is kept safe in My towns.'));

// ── analytics (src/app/analytics.ts) ─────────────────────────────────────
const gpu = view.gpu?.() ?? '';
startAnalytics({ scenario: scn !== undefined, gpu });
track('town_opened', { how: shared?.ok ? (visiting ? 'shared_visiting' : 'shared') : saved ? 'saved' : 'new' });
townShown(game.shape, false);

// ── share links ──────────────────────────────────────────────────────────
if (shared && !shared.ok) {
  // A broken link: say so plainly and leave the player's own town as it is (plan Review Focus 2).
  ui.feedback.toast(shared.reason);
  history.replaceState(null, '', location.pathname + location.search);
} else if (shared?.ok && visiting) {
  ui.feedback.banner(t('This is a town someone shared with you.'), [
    {
      label: t('Keep it as mine'),
      primary: true,
      run() {
        track('shared_town_kept');
        keeper.detach();
        leaveSpecialTown();
        autosave.schedule();
      },
    },
    {
      label: t('Back to my town'),
      run() {
        track('shared_town_left');
        leaveSpecialTown();
        const mine = loadTown(storage());
        keeper.current = mine ? storage()?.getItem(ID_KEY) || null : null;
        open(mine ? townOf(mine) : freshIsland(newSeed()));
      },
    },
  ]);
} else if (shared?.ok) {
  // Nobody's town is at stake: the copy simply becomes the player's town.
  leaveSpecialTown();
  autosave.schedule();
}

// ── a Global Village post (?post=<id>, the link a post travels by): fetched, then visited ──
const postParam = params.get('post');
if (postParam !== null) {
  const url = new URL(location.href);
  url.searchParams.delete('post');
  history.replaceState(null, '', url.pathname + url.search + url.hash);
  if (postParam && !scn) ui.forum?.visitLink(postParam);
}

window.addEventListener('pagehide', () => autosave.flush());
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') leaving();
});

// ── how sharp ────────────────────────────────────────────────────────────
const qualityParam = params.get('quality');
const levelCount = view.quality?.().levels.length ?? 1;
const automated = (navigator as { webdriver?: boolean }).webdriver === true;
if (qualityParam !== null && qualityParam !== 'auto') view.setQuality?.(Number(qualityParam) | 0);
const governed = levelCount > 1 && (qualityParam === 'auto' || (qualityParam === null && !automated));
// Where it starts: a big screen that would be drawn at four times its pixels starts a step down
// (startLevel), a device that says it is a weak one lower (deviceLevel), and a browser that has been
// here before where it ended up last time (the governor tries a step up when frames are fast).
// ('lc:quality' remembered levels that a frame-rate cap or a passing stall had sent a device to: not read any more.)
const QUALITY_KEY = 'lc:quality.2';
const qualities = view.quality?.().levels ?? [];
/** Levels differ by screen: a level is remembered for this many of them at this pixel ratio. */
const qualityScreen = `${levelCount}@${window.devicePixelRatio}`;
function rememberedLevel(): number {
  const [screen, level] = (storage()?.getItem(QUALITY_KEY) ?? '').split(':');
  return screen === qualityScreen ? Number(level) | 0 : 0;
}
const firstLevel = governed
  ? Math.max(
      startLevel(qualities, canvas.clientWidth || window.innerWidth, canvas.clientHeight || window.innerHeight),
      deviceLevel(qualities, { gpu, memory: (navigator as { deviceMemory?: number }).deviceMemory }),
      rememberedLevel(),
    )
  : 0;
if (firstLevel > 0) view.setQuality?.(firstLevel);
if (qualities[firstLevel]?.rough) slowDevice();
setLifeLow(qualities[firstLevel]?.rough === true);
const governor = governed ? createGovernor(levelCount, firstLevel, (i) => qualities[i]?.rough === true) : null;
let lastPose = '';

// ── the frame loop ───────────────────────────────────────────────────────
let last = performance.now();
function frame(now: number): void {
  if (rest.on) {
    last = now; // minest
    requestAnimationFrame(frame);
    return;
  }
  const real = Math.min(0.1, Math.max(0, (now - last) / 1000));
  frameDrawn(now - last, governor?.level ?? 0);
  if (governor) {
    // A change of sharpness waits for the picture to be moving, where it does not show.
    const c = view.getCamera();
    const pose = `${c.yaw}|${c.pitch}|${c.zoom}|${c.target.join(',')}`;
    const moving = pose !== lastPose || (ui?.fly.active ?? false);
    lastPose = pose;
    const next = governor.frame(now - last, moving, busyFrames > 0, townWork);
    if (next !== null) {
      view.setQuality?.(next);
      if (qualities[next]?.rough) slowDevice();
      setLifeLow(qualities[next]?.rough === true);
      try {
        storage()?.setItem(QUALITY_KEY, `${qualityScreen}:${next}`);
      } catch {
        // Storage full or refused: it finds its level again next time.
      }
    }
  }
  townWork = 0;
  if (busyFrames > 0) busyFrames--;
  const dt = signals.advance((now - last) / 1000);
  last = now;
  // On a slow device the dressing waits for the piece to be drawn first, and takes only a share of the time;
  // and while a town grows it follows a few times a second, not after every piece.
  const dressFrom = performance.now();
  const ready = pace.due(dressFrom) && dressDue(now, lastDressed, (ui?.growth.active ?? false) || mischief.busy) ? game.poll() : null;
  if (ready) {
    lastDressed = now;
    busyFrames = BUSY_FRAMES;
    view.setDressing(ready.dressing);
    life.sync(ready);
    view.drawSeen?.();
    hero.setTown(ready.shape, ready.dressing); // minest
    ui?.dressed(ready.dressing, ready.shape);
    const t = performance.now();
    pace.done(t, t - dressFrom);
    townWork += t - dressFrom;
    // The ghost's shaders are linked once, while idle, not on the first hover over the town.
    if (!ghostQueued) {
      ghostQueued = true;
      const prepare = (): void => view.prepareGhost?.();
      const idle = (globalThis as { requestIdleCallback?: (fn: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
      if (idle) idle(prepare, { timeout: 4000 });
      else setTimeout(prepare, 1500);
    }
  }
  // Fly mode moves the eye on real time (it carries on when the town's clock is held).
  ui?.fly.frame(real);
  // Flames turn to whichever eye draws: fly mode's while flying (its pitch is above the horizon, the
  // orbit camera's below it).
  const eye = view.getEyeCamera();
  const cam = view.getCamera();
  mischief.camera = eye ? { yaw: eye.yaw, pitch: -eye.pitch } : { yaw: cam.yaw, pitch: cam.pitch };
  // A frame that dressed the town makes no mischief edit (the two heavy jobs do not share a frame).
  mischief.holdEdits = ready !== null;
  life.update(dt);
  mischief.flush();
  mischief.holdEdits = false;
  hero.frame(real); // minest
  quest?.frame(); // minest: the story's markers follow the camera
  interior?.frame(); // minest: 🚪 Go inside over the learner at a school that can be walked into
  ui?.beforeRender();
  // A frame that rebuilds what mischief left waiting says nothing of how fast the page draws either.
  if (view.pending() > 0) busyFrames = Math.max(busyFrames, 1);
  render();
  // The loading drawing goes when the dressed town is on screen (on Windows the view may still be waiting for its shaders).
  if (ready) loaderDue = true;
  if (loaderDue && view.started?.() !== false) {
    loaderDue = false;
    dismissLoader();
  }
  ui?.frame();
  decorNow?.frame(now); // minest
  // L57, L63: a note when a wedding, a beach day or another scene is on (one at a time, now and then).
  if (ui) (note ??= sceneNote(ui)).update(view.stage);
  // The strip at the top right: how many live here.
  if (ui && statsOn) {
    const v = statsWatch.update(performance.now());
    if (v) (statsStrip ??= createStatsStrip(ui.el)).show(v);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

declare global {
  interface Window {
    __lc?: unknown;
  }
}
window.__lc = {
  view,
  get signals() {
    return signals;
  },
  /** Applies an edit if it is legal; returns whether it was. */
  edit: (e: Edit): boolean => game.edit(e).ok,
  world: (): World => game.world,
  terrain: (): Terrain => game.terrain,
  shape: (): ShapePlan => game.shape,
  game,
  /** What is set out from the backpack (src/minest/decor.ts), with Minest's console. */
  decor: () => decorNow,
  ui,
  hero,
  autosave,
  keeper,
  mischief,
  /** The raid (src/life/raid): `raids.summon({ at, kind })`, `raids.current`. */
  raids: raidsOf(view.stage),
  music,
  /** How sharp the page is drawn: the level in use and the levels (src/render/quality.ts). */
  quality: () => view.quality?.() ?? null,
};
