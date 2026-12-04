import { sceneNote } from './scene-note.js';
import { createStatsStrip } from '../ui/stats/strip.js';
import { createStatsWatch } from '../ui/stats/watch.js';
import { hash } from '../core/rand.js';
import { createLife } from '../life/runtime.js';
import { mischiefOf } from '../life/mischief/director.js';
import { raidsOf } from '../life/raid/raids.js';
import { applyCalendar } from '../life/season.js';
import { createSignals } from '../life/signals.js';
import { createTownView } from '../render/index.js';
import { columnTops, fitTops } from '../render/camera.js';
import { createGovernor, deviceLevel, startLevel } from '../render/quality.js';
import { createPace } from './pace.js';
import { buildScenario, scenarioResolveOptions } from '../scenario/index.js';
import { generateTerrain, initialWorld, NEW_ISLAND_GEN, terrainOf } from '../terrain/terrain.js';
import { download, townFromHash, townPicture, townPictures } from '../ui/files.js';
import { dressDue, onlyStartingTrees } from '../ui/growth.js';
import { isPhone } from '../ui/dom.js';
import { createInterface } from '../ui/interface.js';
import { mountSchoolPanel } from '../ui/school/school-panel.js';
import { mountQuestUi } from '../ui/school/journey/quest-ui.js';
import { createHero } from '../ui/school/hero/hero.js';
import { mountInterior } from '../ui/school/interior.js';
import { mountHeroPanel } from '../ui/school/hero/hero-panel.js';
import { learnerOfProgress, readProgress, setBonusXpSource } from '../ui/school/progress.js';
import { placesXp, readPlaces } from '../school/places.js';
import { decodeTown, encodeTown, isTall, loadTown } from '../world/save.js';
import { SIZE_X } from '../core/grid.js';
import { frameDrawn, slowDevice, startAnalytics, track, townShown } from './analytics.js';
import { setLifeLow } from '../life/quality.js';
import { createAutosave } from './autosave.js';
import { createGame } from './game.js';
import { createMusic } from './music.js';
import { browserLibrary } from './library.js';
import { createKeeper, ID_KEY } from './towns.js';
import { dismissLoader } from './loader.js';
import { setBaseLook, setCoat } from '../style/coats.js';
import { setStyle } from '../core/style.js';
import { consoleAnswers, consoleHello, consoleLang, consoleMode, rest, sendConsole } from './console.js';
import { connectConsole } from '../ui/console-keys.js';
import { askLearner, linkLearner } from './learner-link.js';
import { currentLang, LANG_KEY, loadLanguage, pickLang, t } from '../i18n/index.js';
import { festivalStyleFor, setFestivalStyle } from '../style/festival-style.js';
function storage() {
    try {
        return window.localStorage;
    } catch  {
        return null;
    }
}
function freshIsland(seed, pinned) {
    const gen = pinned ?? (new URLSearchParams(location.search).get('gen') === '1' ? 1 : NEW_ISLAND_GEN);
    const terrain = generateTerrain(seed, gen);
    return {
        terrain,
        world: initialWorld(seed, terrain, gen)
    };
}
const townOf = (world)=>({
        world,
        terrain: terrainOf(world)
    });
const newSeed = ()=>hash(Date.now() | 0, 'island', Math.floor(Math.random() * 0x7fffffff)) | 0;
const learnerAsked = askLearner();
const askedSkill = ((s)=>s && /^[\w-]{1,80}$/.test(s) ? s : null)(new URLSearchParams(location.search).get('skill'));
const cardsOnly = new URLSearchParams(location.search).get('cards') === '1' && !consoleMode;
await loadLanguage(pickLang({
    param: new URLSearchParams(location.search).get('lang'),
    chosen: storage()?.getItem(LANG_KEY)
}));
setFestivalStyle(festivalStyleFor(currentLang()));
if (cardsOnly) {
    await (await import('./cards-page.js')).cardsPage(learnerAsked, currentLang() === 'zh' ? 'zh' : 'en');
    await new Promise(()=>{});
}
document.title = t('Little City: A hand-drawn city builder in your browser');
const params = new URLSearchParams(location.search);
const scenarioName = params.get('scenario');
const seedParam = params.get('seed');
let scn = scenarioName ? (await import('../scenario/discover.js')).findScenario(scenarioName) : undefined;
if (scenarioName && !scn) console.warn(`no scenario named '${scenarioName}'`);
let gameNow = null;
const isTown = (w)=>(w.terrainEdits?.size ?? 0) > 0 || !onlyStartingTrees(w, gameNow?.world === w ? gameNow.terrain : terrainOf(w));
const asked = await consoleHello();
const keeper = createKeeper({
    storage: consoleMode ? null : storage(),
    library: browserLibrary(storage()).then((r)=>r.library),
    worth: isTown,
    onTrouble: ()=>ui?.feedback.toast(t('My towns could not be written just now. The town you are on is still saved.'))
});
const given = asked?.town ? decodeTown(asked.town) : null;
const saved = consoleMode ? given?.ok ? given.world : null : scn || seedParam !== null ? null : loadTown(storage());
const shared = consoleMode ? null : townFromHash(location.hash);
let visiting = false;
let start;
let scenarioCamera;
let schoolLook = false;
if (shared?.ok) {
    start = townOf(shared.world);
    visiting = saved !== null;
    scn = undefined;
} else if (scn) {
    const built = buildScenario(scn);
    start = {
        world: built.world,
        terrain: built.terrain,
        resolve: scenarioResolveOptions(scn)
    };
    scenarioCamera = built.cameras[0];
    schoolLook = scn.name === 'school-city';
} else if (saved) {
    start = townOf(saved);
    schoolLook = true;
    keeper.current = keeper.savedId;
} else if (consoleMode && asked?.start === 'island') {
    start = freshIsland(newSeed());
} else if (seedParam === null && params.get('gen') === null) {
    const built = buildScenario((await import('../../scenarios/school-city/school-city.scenario.js')).default);
    start = townOf(built.world);
    scenarioCamera = built.cameras[0];
    schoolLook = true;
} else {
    start = freshIsland(seedParam !== null ? Number(seedParam) | 0 : newSeed());
}
if (schoolLook) {
    setBaseLook('inkOverview', 0.55);
    setBaseLook('inkOverviewStrength', 0.7);
    setStyle('look', 'inkOverview', 0.55);
    setStyle('look', 'inkOverviewStrength', 0.7);
}
const inkParam = params.get('ink');
setCoat(params.get('original') === '1' ? null : params.get('coat'));
const densityParam = Number(params.get('density'));
const density = densityParam === 1 || densityParam === 2 || densityParam === 3 ? densityParam : undefined;
const tiered = (s)=>density === undefined ? s : {
        ...s,
        resolve: {
            ...s.resolve,
            maxTier: density
        }
    };
let decorNow = null;
const canvas = document.getElementById('town');
const drawParam = params.get('draw');
const view = createTownView(canvas, {
    ink: inkParam === 'full' || inkParam === 'half' ? inkParam : 'auto',
    ...drawParam === 'packed' || drawParam === 'plain' ? {
        packed: drawParam === 'packed'
    } : {}
});
let signals = createSignals(start.world.seed);
applyCalendar(signals, params.get('season') ?? scn?.season, params.get('weather') ?? scn?.weather, params.get('settle') === '1' || scn !== undefined && (scn.season !== undefined || scn.weather !== undefined));
let life = createLife(view.stage, signals);
let ui = null;
let note = null;
const statsWatch = createStatsWatch({
    shape: ()=>game.shape
});
let statsStrip = null;
const STATS_KEY = 'little-city.stats';
let statsOn = (storage()?.getItem(STATS_KEY) ?? (isPhone() ? 'off' : 'on')) === 'on';
const autosave = createAutosave({
    storage: storage(),
    world: ()=>game.world,
    write: (w)=>{
        if (!consoleMode) return keeper.save(w);
        if (!asked) return false;
        sendConsole('save', {
            town: encodeTown(w)
        });
        return true;
    },
    onFail: ()=>ui?.feedback.toast(t('This browser will not let the town be saved, so it lasts only until you close the page.'))
});
autosave.enabled = !scn && !visiting;
if (given && !given.ok) {
    autosave.enabled = false;
    sendConsole('trouble', {
        what: 'unreadable'
    });
}
let busyFrames = 0;
let lastDressed = -Infinity;
let fromMischief = false;
let ghostQueued = false;
let loaderDue = false;
const BUSY_FRAMES = 3;
let townWork = 0;
const pace = createPace();
let forumVisit = null;
const game = createGame(tiered(start), {
    show (shape, landed, more) {
        const t = performance.now();
        busyFrames = BUSY_FRAMES;
        pace.shown();
        view.setTown(shape, null, {
            spread: fromMischief || (landed !== null ? 'waiting' : false)
        });
        life.sync({
            shape,
            dressing: null
        });
        townShown(shape, landed !== null);
        for (const e of landed ? [
            landed,
            ...more ?? []
        ] : []){
            if (e.type === 'placeBlock') signals.emit('blockLanded', e.cell);
            if (e.type === 'eraseBlock') signals.emit('blockRemoved', e.cell);
        }
        townWork += performance.now() - t;
    },
    changed () {
        ui?.sync();
        keepVisitedTown();
        autosave.schedule();
    }
});
gameNow = game;
const music = createMusic();
const mischief = mischiefOf(view.stage);
const spreading = (run)=>{
    fromMischief = true;
    try {
        run();
    } finally{
        fromMischief = false;
    }
};
mischief.connect({
    begin: ()=>game.begin(),
    apply: (edits)=>spreading(()=>game.editAll(edits)),
    end: ()=>game.end(),
    abort: ()=>void game.abort(),
    edit: (edits)=>spreading(()=>game.editAll(edits)),
    amend: (edits)=>spreading(()=>game.amend(edits))
});
function open(next) {
    const holding = signals.holding;
    mischief.detach();
    const { seasonHolding, weatherHolding } = signals;
    life.dispose();
    lastDressed = -Infinity;
    pace.reset();
    signals = createSignals(next.world.seed);
    signals.hold(holding);
    if (seasonHolding !== 'run') signals.holdSeason(seasonHolding);
    if (weatherHolding !== 'auto') signals.holdWeather(weatherHolding);
    life = createLife(view.stage, signals);
    game.restart(tiered(next));
}
function snap() {
    if (!autosave.enabled || keeper.current === null) return;
    const pic = townPicture(canvas, render);
    if (pic) keeper.thumb(pic);
}
function leaving() {
    if (!autosave.enabled) return;
    autosave.flush();
    if (consoleMode) return;
    snap();
}
let grownWorld = null;
const fileName = (name)=>`${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'my-town'}.littlecity`;
function leaveSpecialTown() {
    endForumVisit();
    scn = undefined;
    visiting = false;
    autosave.enabled = true;
    if (!consoleMode && (location.search || location.hash)) history.replaceState(null, '', location.pathname);
}
function endForumVisit() {
    forumVisit?.closeBanner();
    forumVisit = null;
}
function visitPost(post, then) {
    const read = decodeTown(post.code);
    if (!read.ok) return t('This town needs a newer Little City.');
    if (forumVisit) ui?.growth.stop();
    else ui?.growth.skip(true);
    const mine = forumVisit?.mine ?? (leaving(), {
        start: {
            world: game.world,
            terrain: game.terrain
        },
        current: keeper.current,
        autosave: autosave.enabled,
        visiting,
        camera: view.getCamera()
    });
    endForumVisit();
    visiting = true;
    autosave.enabled = false;
    keeper.current = null;
    open(townOf(read.world));
    view.setCamera(homeCamera());
    const closeBanner = ui.feedback.banner(t("This is {name}'s town.", {
        name: post.name
    }), [
        {
            label: t('Make a copy'),
            primary: true,
            run () {
                const why = copyPost(post);
                if (why) ui?.feedback.toast(why);
                else then.copied();
            }
        },
        {
            label: t('Back to my town'),
            run () {
                backFromVisit();
                then.back();
            }
        }
    ]);
    forumVisit = {
        post,
        mine,
        opened: game.world,
        copied: then.copied,
        closeBanner
    };
    return null;
}
function keepVisitedTown() {
    const v = forumVisit;
    if (!v || game.world === v.opened || autosave.failed) return;
    if (copyPost(v.post) === null) v.copied();
}
function backFromVisit() {
    const v = forumVisit;
    if (!v) return;
    ui?.growth.stop();
    endForumVisit();
    open(v.mine.start);
    view.setCamera(v.mine.camera);
    keeper.current = v.mine.current;
    visiting = v.mine.visiting;
    autosave.enabled = v.mine.autosave;
}
function copyPost(post) {
    const name = t("{name}'s town", {
        name: post.name
    });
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
    ui?.feedback.toast(t('{town} is yours now. It is in My towns.', {
        town: name
    }));
    return null;
}
function resize() {
    view.resize(canvas.clientWidth || window.innerWidth, canvas.clientHeight || window.innerHeight);
}
window.addEventListener('resize', resize);
resize();
const opening = view.getCamera();
function landView(c) {
    const h = game.terrain.height;
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for(let i = 0; i < h.length; i++){
        if (h[i] === 0) continue;
        const x = i % SIZE_X, z = i / SIZE_X | 0;
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (z < z0) z0 = z;
        if (z > z1) z1 = z;
    }
    if (x0 === Infinity) return c;
    const fits = 64 * SIZE_X / 84 * (1.6 / c.zoom), across = Math.max(x1 - x0, z1 - z0) + 1;
    return {
        ...c,
        zoom: across > fits ? c.zoom * fits / across : c.zoom,
        target: [
            (x0 + x1 + 1) / 2,
            c.target[1],
            (z0 + z1 + 1) / 2
        ]
    };
}
function homeCamera() {
    const c = landView(opening);
    const home = window.innerWidth < window.innerHeight ? {
        ...c,
        zoom: Math.max(0.7, c.zoom * Math.min(1, window.innerWidth / window.innerHeight * 1.05))
    } : c;
    return isTall(game.world) ? fitTops(home, columnTops(game.world.blocks.keys()), canvas.clientWidth || window.innerWidth, canvas.clientHeight || window.innerHeight) : home;
}
view.setCamera(scenarioCamera ?? homeCamera());
function render() {
    view.render(signals);
}
function chooseLanguage(lang) {
    try {
        storage()?.setItem(LANG_KEY, lang);
    } catch  {}
    autosave.flush();
    consoleLang(lang);
    const url = new URL(location.href);
    url.searchParams.set('lang', lang);
    if (!consoleMode && storage()?.getItem(LANG_KEY) === lang) url.searchParams.delete('lang');
    if (url.toString() === location.href) location.reload();
    else location.replace(url.toString());
}
ui = createInterface({
    view,
    game,
    visiting: ()=>visiting,
    language: {
        current: currentLang,
        choose: chooseLanguage
    },
    stats: {
        get on () {
            return statsOn;
        },
        set (on) {
            statsOn = on;
            statsStrip?.hide(!on);
            try {
                storage()?.setItem(STATS_KEY, on ? 'on' : 'off');
            } catch  {}
        }
    },
    time: {
        get holding () {
            return signals.holding;
        },
        hold: (mode)=>signals.hold(mode),
        get phase () {
            return signals.time.phase;
        },
        glide: (mode)=>signals.glideTime(mode),
        scrub: (phase)=>signals.scrubTime(phase)
    },
    seasons: {
        get seasonHolding () {
            return signals.seasonHolding;
        },
        holdSeason: (mode)=>signals.holdSeason(mode),
        get year () {
            return signals.season.year;
        },
        glideSeason: (mode)=>signals.glideSeason(mode),
        scrubYear: (year)=>signals.scrubYear(year),
        get weatherHolding () {
            return signals.weatherHolding;
        },
        holdWeather: (mode)=>signals.holdWeather(mode)
    },
    renderNow: render,
    homeCamera,
    forum: {
        town () {
            let code = '';
            try {
                code = encodeTown(game.world);
            } catch  {}
            return {
                code,
                worth: code !== '' && isTown(game.world),
                from: forumVisit ? null : keeper.from,
                visiting
            };
        },
        picture () {
            const pics = townPictures(canvas, render, [
                {
                    width: 640,
                    quality: 0.78
                },
                {
                    width: 320,
                    quality: 0.7
                }
            ]);
            return pics ? {
                full: pics[0],
                thumb: pics[1] ?? null
            } : null;
        },
        visit: visitPost
    },
    newIsland (seed) {
        if (consoleMode) sendConsole('replace', {
            town: encodeTown(game.world)
        });
        decorNow?.clear();
        leaving();
        keeper.detach();
        leaveSpecialTown();
        open(seed === undefined ? freshIsland(newSeed()) : freshIsland(seed, NEW_ISLAND_GEN));
        if (consoleMode) autosave.schedule();
    },
    openTown (world) {
        if (consoleMode) sendConsole('replace', {
            town: encodeTown(game.world)
        });
        decorNow?.clear();
        leaving();
        keeper.detach();
        leaveSpecialTown();
        open(townOf(world));
        autosave.schedule();
        ui?.feedback.toast(t('Town opened. It is in My towns now too.'));
    },
    growing (name, regrow) {
        if (!regrow && autosave.enabled && game.world !== grownWorld && isTown(game.world)) {
            leaving();
            keeper.detach();
        }
        keeper.suggestName(name);
    },
    grown () {
        grownWorld = game.world;
    },
    ...consoleMode ? {} : {
        towns: {
            async list () {
                leaving();
                const towns = await keeper.list();
                return {
                    towns,
                    current: autosave.enabled ? keeper.current : null
                };
            },
            open (id) {
                leaving();
                const result = keeper.open(id);
                if (!result.ok) return result.reason;
                leaveSpecialTown();
                open(townOf(result.world));
                return null;
            },
            rename: (id, name)=>keeper.rename(id, name),
            remove: (id)=>keeper.remove(id),
            download (id) {
                void keeper.list().then((all)=>{
                    const town = all.find((t)=>t.id === id);
                    if (town) download(new Blob([
                        town.code
                    ], {
                        type: 'text/plain'
                    }), fileName(town.name));
                });
            }
        }
    }
});
let schoolPanel = null;
const schoolAnswers = consoleMode ? consoleAnswers(asked?.answers ?? null) : storage();
await linkLearner(learnerAsked, storage(), schoolAnswers);
const placesFound = readPlaces(storage());
setBonusXpSource(()=>placesXp(placesFound));
const schoolLearner = ()=>learnerOfProgress(schoolPanel?.progress() ?? readProgress(storage()), placesXp(placesFound));
const hero = createHero({
    view,
    ui,
    storage: storage(),
    learner: schoolLearner,
    found: placesFound,
    reducedMotion: ()=>typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
});
schoolPanel = mountSchoolPanel(ui.el, schoolAnswers, (x, y, z)=>ui.glideTo([
        x,
        y,
        z
    ], 5), {
    learned (outcome, from, onEnd) {
        heroPanel.refresh();
        hero.learned(outcome, from, ()=>{
            onEnd();
            heroPanel.refresh(true);
        });
    },
    goToSchool: (s)=>hero.goToSchool(s),
    bonusXp: ()=>placesXp(placesFound),
    canEnter: (s)=>interior?.can(s) === true,
    enterInterior: (s)=>void interior?.open(s)
}, chooseLanguage);
const heroPanel = mountHeroPanel(schoolPanel.el, ui.el, hero, schoolLearner, placesFound, (x, y, z)=>ui.glideTo([
        x,
        y,
        z
    ], 5), {
    journey: ()=>schools.journey(),
    learned: (id)=>schools.progress()[id]?.done === true,
    play: (s, k)=>(heroPanel.close(), schools.play(s, k)),
    take: (s, k)=>(heroPanel.close(), quest ? quest.navigate(s, k) : schools.open(s.id)),
    system: (id)=>(heroPanel.close(), schools.showCompass(id))
});
hero.onTap = ()=>heroPanel.open();
hero.onDiscover = (found)=>{
    heroPanel.refresh(true);
    schoolPanel?.found(found.map((p)=>p.id));
};
const schools = schoolPanel;
const interior = consoleMode ? null : mountInterior({
    host: ui.el,
    hero,
    lang: ()=>currentLang() === 'zh' ? 'zh' : 'en',
    rest,
    covered: ()=>schools.isOpen || heroPanel.isOpen || document.querySelector('.lc-bc-back, .lc-ch-back') !== null,
    flying: ()=>ui.fly.active,
    locateOn: (x, y, z)=>ui.glideTo([
            x,
            y,
            z
        ], 5),
    skill: (s, k)=>schools.play(s, k),
    fallbackFocus: ()=>schools.button
});
const quest = consoleMode ? null : mountQuestUi({
    host: ui.el,
    view,
    hero,
    lang: ()=>currentLang() === 'zh' ? 'zh' : 'en',
    store: storage(),
    journey: ()=>schools.journey(),
    saveJourney: ()=>schools.saveJourney(),
    learned: (id)=>schools.progress()[id]?.done === true,
    play: (s, k)=>schools.play(s, k),
    covered: ()=>schools.isOpen || heroPanel.isOpen || interior?.isOpen === true,
    locateOn: (x, y, z)=>ui.glideTo([
            x,
            y,
            z
        ], 5),
    fly: {
        active: ()=>ui.fly.active,
        enter: ()=>ui.fly.enter(),
        exit: ()=>ui.fly.exit({
                instant: true
            }),
        key: (fn)=>ui.fly.extraKey = fn
    },
    openSchool: (s)=>schools.open(s.id),
    showGrowth: ()=>schools.showGrowth()
});
schools.story.extra = (k)=>quest?.transferFor(k) ?? null;
schools.story.changed = ()=>quest?.refresh();
schools.story.navigate = (s, k)=>quest?.navigate(s, k);
schools.story.card = (k)=>(schools.close(), heroPanel.openCard(k.id));
if (askedSkill && !consoleMode) heroPanel.openCard(askedSkill);
if (consoleMode) {
    decorNow = connectConsole({
        ui,
        game,
        view,
        schools,
        flush: ()=>autosave.flush(),
        chooseLanguage,
        look: asked?.look ?? {},
        decor: asked?.decor,
        hero,
        places: placesFound,
        air: {
            wind: (x, z)=>signals.wind(x, z),
            night: ()=>signals.time.isNight
        },
        sky: {
            state: ()=>({
                    time: signals.holding,
                    season: signals.seasonHolding,
                    weather: signals.weatherHolding
                }),
            hold (what, value) {
                if (what === 'time') signals.hold(value);
                else if (what === 'season') signals.holdSeason(value);
                else signals.holdWeather(value);
                ui?.sync();
            }
        }
    }).decor;
    if (!saved) autosave.schedule();
}
if (keeper.savedUnreadable) ui.feedback.toast(t('Your last town could not be opened by this version of Little City. It is kept safe in My towns.'));
const gpu = view.gpu?.() ?? '';
startAnalytics({
    scenario: scn !== undefined,
    gpu
});
track('town_opened', {
    how: shared?.ok ? visiting ? 'shared_visiting' : 'shared' : saved ? 'saved' : 'new'
});
townShown(game.shape, false);
if (shared && !shared.ok) {
    ui.feedback.toast(shared.reason);
    history.replaceState(null, '', location.pathname + location.search);
} else if (shared?.ok && visiting) {
    ui.feedback.banner(t('This is a town someone shared with you.'), [
        {
            label: t('Keep it as mine'),
            primary: true,
            run () {
                track('shared_town_kept');
                keeper.detach();
                leaveSpecialTown();
                autosave.schedule();
            }
        },
        {
            label: t('Back to my town'),
            run () {
                track('shared_town_left');
                leaveSpecialTown();
                const mine = loadTown(storage());
                keeper.current = mine ? storage()?.getItem(ID_KEY) || null : null;
                open(mine ? townOf(mine) : freshIsland(newSeed()));
            }
        }
    ]);
} else if (shared?.ok) {
    leaveSpecialTown();
    autosave.schedule();
}
const postParam = params.get('post');
if (postParam !== null) {
    const url = new URL(location.href);
    url.searchParams.delete('post');
    history.replaceState(null, '', url.pathname + url.search + url.hash);
    if (postParam && !scn) ui.forum?.visitLink(postParam);
}
window.addEventListener('pagehide', ()=>autosave.flush());
document.addEventListener('visibilitychange', ()=>{
    if (document.visibilityState === 'hidden') leaving();
});
const qualityParam = params.get('quality');
const levelCount = view.quality?.().levels.length ?? 1;
const automated = navigator.webdriver === true;
if (qualityParam !== null && qualityParam !== 'auto') view.setQuality?.(Number(qualityParam) | 0);
const governed = levelCount > 1 && (qualityParam === 'auto' || qualityParam === null && !automated);
const QUALITY_KEY = 'lc:quality.2';
const qualities = view.quality?.().levels ?? [];
const qualityScreen = `${levelCount}@${window.devicePixelRatio}`;
function rememberedLevel() {
    const [screen, level] = (storage()?.getItem(QUALITY_KEY) ?? '').split(':');
    return screen === qualityScreen ? Number(level) | 0 : 0;
}
const firstLevel = governed ? Math.max(startLevel(qualities, canvas.clientWidth || window.innerWidth, canvas.clientHeight || window.innerHeight), deviceLevel(qualities, {
    gpu,
    memory: navigator.deviceMemory
}), rememberedLevel()) : 0;
if (firstLevel > 0) view.setQuality?.(firstLevel);
if (qualities[firstLevel]?.rough) slowDevice();
setLifeLow(qualities[firstLevel]?.rough === true);
const governor = governed ? createGovernor(levelCount, firstLevel, (i)=>qualities[i]?.rough === true) : null;
let lastPose = '';
let last = performance.now();
function frame(now) {
    if (rest.on) {
        last = now;
        requestAnimationFrame(frame);
        return;
    }
    const real = Math.min(0.1, Math.max(0, (now - last) / 1000));
    frameDrawn(now - last, governor?.level ?? 0);
    if (governor) {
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
            } catch  {}
        }
    }
    townWork = 0;
    if (busyFrames > 0) busyFrames--;
    const dt = signals.advance((now - last) / 1000);
    last = now;
    const dressFrom = performance.now();
    const ready = pace.due(dressFrom) && dressDue(now, lastDressed, (ui?.growth.active ?? false) || mischief.busy) ? game.poll() : null;
    if (ready) {
        lastDressed = now;
        busyFrames = BUSY_FRAMES;
        view.setDressing(ready.dressing);
        life.sync(ready);
        view.drawSeen?.();
        hero.setTown(ready.shape, ready.dressing);
        ui?.dressed(ready.dressing, ready.shape);
        const t = performance.now();
        pace.done(t, t - dressFrom);
        townWork += t - dressFrom;
        if (!ghostQueued) {
            ghostQueued = true;
            const prepare = ()=>view.prepareGhost?.();
            const idle = globalThis.requestIdleCallback;
            if (idle) idle(prepare, {
                timeout: 4000
            });
            else setTimeout(prepare, 1500);
        }
    }
    ui?.fly.frame(real);
    const eye = view.getEyeCamera();
    const cam = view.getCamera();
    mischief.camera = eye ? {
        yaw: eye.yaw,
        pitch: -eye.pitch
    } : {
        yaw: cam.yaw,
        pitch: cam.pitch
    };
    mischief.holdEdits = ready !== null;
    life.update(dt);
    mischief.flush();
    mischief.holdEdits = false;
    hero.frame(real);
    quest?.frame();
    interior?.frame();
    ui?.beforeRender();
    if (view.pending() > 0) busyFrames = Math.max(busyFrames, 1);
    render();
    if (ready) loaderDue = true;
    if (loaderDue && view.started?.() !== false) {
        loaderDue = false;
        dismissLoader();
    }
    ui?.frame();
    decorNow?.frame(now);
    if (ui) (note ??= sceneNote(ui)).update(view.stage);
    if (ui && statsOn) {
        const v = statsWatch.update(performance.now());
        if (v) (statsStrip ??= createStatsStrip(ui.el)).show(v);
    }
    requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.__lc = {
    view,
    get signals () {
        return signals;
    },
    edit: (e)=>game.edit(e).ok,
    world: ()=>game.world,
    terrain: ()=>game.terrain,
    shape: ()=>game.shape,
    game,
    decor: ()=>decorNow,
    ui,
    hero,
    autosave,
    keeper,
    mischief,
    raids: raidsOf(view.stage),
    music,
    quality: ()=>view.quality?.() ?? null
};
