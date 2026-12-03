import { MUSIC_VOLUME_DEFAULT, MUSIC_VOLUME_EVENT, MUSIC_VOLUME_KEY, SOUND_KEY, SOUND_VOLUME_DEFAULT, SOUND_VOLUME_EVENT, SOUND_VOLUME_KEY, readVolume, soundOn, writeVolume } from '../life/sound/volume.js';
import { maybeWelcome } from './welcome.js';
import { CELL_H, columnIndex, edgeOf, inColumnBounds, key, keyX, keyY, keyZ, NO_CELL, SIZE_X, SIZE_Z } from '../core/grid.js';
import { celebrate } from '../life/feedback/celebrate.js';
import { holdYear } from '../life/season.js';
import { partPhases } from '../life/signals.js';
import { createSlider } from './slider.js';
import { builtByHand, refused, tally, track, watchGrowth } from '../app/analytics.js';
import { brushAt, copyLook, landColumn, levelSteps, lineCells, planErase, planUse, treeSwap } from './actions.js';
import { el, iconButton, installTheme, isCoarsePointer, isPhone, PHONE_QUERY, setIcon } from './dom.js';
import { icon } from './icons.js';
import { createFeedback, wiggle } from './feedback.js';
import { createFly } from './fly.js';
import { createGrowth, onlyStartingTrees } from './growth.js';
import { planTown } from '../townmaker/index.js';
import { CHARACTERS } from '../townmaker/character.js';
import { findIslandForTown, kindWeights, MAY_FALL_BACK, planKind } from '../townmaker/kinds.js';
import { findIsland } from '../terrain/kinds.js';
import { hash } from '../core/rand.js';
import { copyText, download, downloadTown, makePostcard, readTownFile, shareLink } from './files.js';
import { createGhostPace, ghostFor, ghostForLand, ghostForRun } from './ghost.js';
import { createGuide } from './guide.js';
import { clampLength, createScrollSteps, growthOf, maxLengthOf, planRun } from './length.js';
import { createMarkers } from './markers.js';
import { COFFEE_URL, createMenu } from './menu.js';
import { createTownsSheet } from './towns.js';
import { createForumButton, FORUM_URL, forumGuideSection } from './forum-button.js';
import { faceZone, pickCell } from './pick.js';
import { allPieceIds, DRAWER_IDS, drawerItems, isLandTool, isMischiefTool, isToolId, paintsRuns, trayItem } from './pieces.js';
import { createMischiefTools, HINTS_KEY as MISCHIEF_HINTS_KEY } from './mischief.js';
import { createHand } from './hand.js';
import { createCollector, createUnlockNotes, topOf } from './unlock.js';
import { createTutorial } from './tutorial.js';
import { createDots } from './dots.js';
import { mischiefOf } from '../life/mischief/director.js';
import { raidsOf } from '../life/raid/raids.js';
import { attachPointer } from './pointer.js';
import { createStepper } from './stepper.js';
import { createTray } from './tray.js';
import { INPUT } from '../style/input.js';
import { FEEDBACK } from '../style/animation.js';
import { setKindNames, t } from '../i18n/index.js';
const timeStops = ()=>[
        {
            id: 'run',
            label: t('Running'),
            icon: 'time-run'
        },
        {
            id: 'dawn',
            label: t('Dawn'),
            icon: 'time-dawn'
        },
        {
            id: 'day',
            label: t('Day'),
            icon: 'time-day'
        },
        {
            id: 'dusk',
            label: t('Dusk'),
            icon: 'time-dusk'
        },
        {
            id: 'night',
            label: t('Night'),
            icon: 'time-night'
        }
    ];
const seasonStops = ()=>[
        {
            id: 'run',
            label: t('Running'),
            icon: 'season-run'
        },
        {
            id: 'spring',
            label: t('Spring'),
            icon: 'season-spring'
        },
        {
            id: 'summer',
            label: t('Summer'),
            icon: 'season-summer'
        },
        {
            id: 'autumn',
            label: t('Autumn'),
            icon: 'season-autumn'
        },
        {
            id: 'winter',
            label: t('Winter'),
            icon: 'season-winter'
        },
        {
            id: 'festival',
            label: t('Festival'),
            icon: 'season-festival'
        }
    ];
const weatherStops = ()=>[
        {
            id: 'auto',
            label: t('Auto'),
            icon: 'weather-auto'
        },
        {
            id: 'clear',
            label: t('Clear'),
            icon: 'weather-clear'
        },
        {
            id: 'cloudy',
            label: t('Cloudy'),
            icon: 'weather-cloudy'
        },
        {
            id: 'wind',
            label: t('Wind'),
            icon: 'weather-wind'
        },
        {
            id: 'fog',
            label: t('Mist'),
            icon: 'weather-fog'
        },
        {
            id: 'rain',
            label: t('Rain'),
            icon: 'weather-rain'
        },
        {
            id: 'storm',
            label: t('Storm'),
            icon: 'weather-storm'
        },
        {
            id: 'snow',
            label: t('Snow'),
            icon: 'weather-snow'
        }
    ];
const heldTips = ()=>({
        dawn: t('Time of day: holding dawn'),
        day: t('Time of day: holding day'),
        dusk: t('Time of day: holding dusk'),
        night: t('Time of day: holding night'),
        spring: t('Season: holding spring'),
        summer: t('Season: holding summer'),
        autumn: t('Season: holding autumn'),
        winter: t('Season: holding winter'),
        festival: t('Season: holding festival'),
        clear: t('Weather: holding clear'),
        cloudy: t('Weather: holding cloudy'),
        wind: t('Weather: holding wind'),
        fog: t('Weather: holding mist'),
        rain: t('Weather: holding rain'),
        storm: t('Weather: holding storm'),
        snow: t('Weather: holding snow')
    });
const grownNames = ()=>({
        harbour: [
            t('A harbour town'),
            t('A harbour town is growing.')
        ],
        marble: [
            t('A marble city'),
            t('A marble city is growing.')
        ],
        castle: [
            t('A castle town'),
            t('A castle town is growing.')
        ],
        market: [
            t('A market town'),
            t('A market town is growing.')
        ],
        river: [
            t('A river town'),
            t('A river town is growing.')
        ],
        farming: [
            t('A farming village'),
            t('A farming village is growing.')
        ],
        hill: [
            t('A hill town'),
            t('A hill town is growing.')
        ],
        gardens: [
            t('A garden town'),
            t('A garden town is growing.')
        ]
    });
function along(value, marks) {
    const n = marks.length;
    let best = 0, bestD = Infinity;
    for(let i = 0; i < n - 1; i++){
        const span = ((marks[i + 1] - marks[i]) % 1 + 1) % 1;
        const into = ((value - marks[i]) % 1 + 1) % 1;
        if (into <= span) return i + into / Math.max(1e-6, span);
    }
    for (const [i, m] of [
        [
            0,
            marks[0]
        ],
        [
            n - 1,
            marks[n - 1]
        ]
    ]){
        const d = Math.min(((value - m) % 1 + 1) % 1, ((m - value) % 1 + 1) % 1);
        if (d < bestD) {
            bestD = d;
            best = i;
        }
    }
    return best;
}
function valueAt(pos, marks) {
    const i = Math.min(marks.length - 2, Math.max(0, Math.floor(pos)));
    const span = ((marks[i + 1] - marks[i]) % 1 + 1) % 1;
    return (marks[i] + span * Math.min(1, Math.max(0, pos - i))) % 1;
}
function inSlices(search, signal, sliceMs = 12) {
    return new Promise((resolve)=>{
        const work = ()=>{
            if (signal.aborted) return resolve(null);
            const t0 = performance.now();
            for(;;){
                const r = search.next();
                if (r.done) return resolve(r.value);
                if (performance.now() - t0 > sliceMs) break;
            }
            setTimeout(work, 0);
        };
        work();
    });
}
const STAR_PX = 24;
const REBUILD_KEY = 'little-city.rebuild';
const RAIDERS_KEY = 'little-city.raiders';
const LAND_HINT_KEY = 'little-city.land-hint';
const LENGTH_HINT_KEY = 'little-city.length-hint';
const LENGTH_HINT_TIMES = 3;
const LENGTH_HINT_MS = 9000;
export function lengthHint(growth, touch) {
    if (growth === 'up') return touch ? t('Tap − and + to make it taller or shorter') : t('Scroll to make it taller or shorter');
    if (growth === 'brush') return touch ? t('Tap − and + to make the brush wider or narrower') : t('Scroll to make the brush wider or narrower');
    return touch ? t('Tap − and + to make it longer or shorter') : t('Scroll to make it longer or shorter');
}
export const landHint = ()=>t('Drag the land to shape it. Drag the sea to turn the view.');
function readSound() {
    return soundOn();
}
export function createInterface(host) {
    const { view, game } = host;
    const canvas = view.canvas;
    installTheme();
    setKindNames((kind)=>allPieceIds().includes(kind) ? trayItem(kind).label : kind);
    const root = el('div', {
        class: 'lc-ui',
        attrs: {
            'data-ui': 'root'
        }
    });
    const tray = createTray();
    const markers = createMarkers(view);
    const feedback = createFeedback(root);
    const count = el('div', {
        class: 'lc-count',
        attrs: {
            'data-ui': 'run-count',
            'aria-hidden': 'true',
            hidden: ''
        }
    });
    let sound = readSound();
    let lastUse = {
        x: 0,
        y: 0,
        shift: false
    };
    const mischief = createMischiefTools({
        view,
        game,
        feedback,
        director: mischiefOf(view.stage),
        root,
        refuse: (reason)=>refuse(reason, lastUse.x, lastUse.y)
    });
    const offMischief = mischiefOf(view.stage).on(()=>api.sync());
    const hand = createHand(view, (x, y)=>{
        const pick = pickCell(view.screenToRay(x, y), game.world, game.terrain);
        if (!pick || pick.hit !== 'block') return null;
        const kind = game.shape.kinds.get(pick.cell);
        if (!kind || ![
            'house',
            'tower',
            'lighthouse',
            'windmill',
            'marble',
            'stall'
        ].includes(kind)) return null;
        return game.shape.structureAt.get(pick.cell) ?? null;
    });
    const coarse = ()=>typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
    let handRun = false;
    const handHeld = ()=>!tray.state.idle && tray.state.item === 'hand' && !growth.active;
    const syncers = [];
    let taker = null;
    const undoNow = ()=>{
        tally('undo');
        if (!mischief.undo() && game.undo()) tutorial.undone();
    };
    let growingNote = null;
    const growth = createGrowth(game, {
        onHurry () {
            if (!growingNote) return;
            growingNote();
            growingNote = feedback.banner(t('Finishing the town…'), []);
        },
        onDone () {
            growingNote?.();
            growingNote = null;
            welcome?.grown();
            host.grown?.();
            api.sync();
        }
    });
    watchGrowth(()=>growth.active);
    let shown = [];
    const grow = (avoid = [], chosen, quiet = false)=>{
        mischief.undo();
        mischiefOf(view.stage).reset();
        const regrow = growth.active;
        growth.stop();
        setGhost(null, '');
        const plan = chosen ?? planTown(game.terrain, game.world.seed, {
            avoid
        });
        shown = shown.includes(plan.character) ? [
            plan.character
        ] : [
            ...shown,
            plan.character
        ];
        const [name, growingLine] = grownNames()[plan.character];
        host.growing?.(name, regrow);
        growth.start(plan.edits);
        if (growth.active && !quiet) growingNote = feedback.banner(growingLine, [
            {
                label: t('Finish now'),
                primary: true,
                run: ()=>growth.skip()
            }
        ]);
    };
    let here = null;
    let kindsReady = null;
    const kindsHere = ()=>{
        const terrain = game.terrain;
        const seed = game.world.seed;
        if (here && here.terrain === terrain && here.seed === seed) return here;
        const weights = kindWeights(terrain);
        const can = {};
        for (const kind of CHARACTERS)can[kind] = !(weights[kind] > 0) ? false : MAY_FALL_BACK.includes(kind) ? null : true;
        const k = {
            terrain,
            seed,
            weights,
            can,
            plans: {}
        };
        here = k;
        const ask = (left)=>{
            const kind = left[0];
            if (!kind || here !== k) return;
            if (k.can[kind] === null) {
                const plan = planKind(terrain, seed, kind, weights);
                k.can[kind] = plan !== null;
                if (plan) k.plans[kind] = plan;
                kindsReady?.(kind, plan !== null);
            }
            setTimeout(()=>ask(left.slice(1)), 0);
        };
        setTimeout(()=>ask([
                ...MAY_FALL_BACK
            ]), 0);
        return k;
    };
    const searchStart = ()=>hash(Date.now() | 0, 'kind', Math.floor(Math.random() * 0x7fffffff)) | 0;
    const leaveForNewIsland = (seed)=>{
        mischief.undo();
        growth.stop();
        host.newIsland(seed);
    };
    const townsHost = host.towns;
    const towns = townsHost ? createTownsSheet({
        ...townsHost,
        open (id) {
            mischief.undo();
            growth.stop();
            return townsHost.open(id);
        },
        newIsland: ()=>leaveForNewIsland(),
        ...host.forum && FORUM_URL ? {
            post (id, here) {
                if (!here) {
                    mischief.undo();
                    growth.stop();
                    const reason = townsHost.open(id);
                    if (reason) return feedback.toast(reason);
                }
                towns?.close();
                if (here) forum?.publish();
                else whenDressed(()=>forum?.publish());
            }
        } : {}
    }, (text)=>feedback.toast(text)) : null;
    const menu = createMenu({
        growTown (kind) {
            track('town_grown', {
                new_island: false,
                kind: kind ?? 'any'
            });
            if (!kind) return grow(shown);
            const k = kindsHere();
            const plan = k.plans[kind] ?? planKind(k.terrain, k.seed, kind, k.weights);
            if (plan) grow(shown, plan);
        },
        growNewIsland (kind, signal) {
            track('town_grown', {
                new_island: true,
                kind: kind ?? 'any'
            });
            if (!kind) {
                leaveForNewIsland();
                grow(shown);
                return;
            }
            return inSlices(findIslandForTown(kind, searchStart()), signal).then((found)=>{
                if (!found) return;
                leaveForNewIsland(found.seed);
                grow(shown, found.plan);
            });
        },
        townKindsHere (ready) {
            kindsReady = ready;
            return {
                ...kindsHere().can
            };
        },
        hasTown: ()=>(game.world.terrainEdits?.size ?? 0) > 0 || !onlyStartingTrees(game.world, game.terrain),
        newIsland (kind, signal) {
            track('new_island', {
                kind: kind ?? 'any'
            });
            if (!kind) return leaveForNewIsland();
            return inSlices(findIsland(kind, searchStart()), signal).then((found)=>{
                if (found) leaveForNewIsland(found.seed);
            });
        },
        ...host.language ? {
            language: host.language
        } : {},
        ...towns ? {
            myTowns: ()=>void towns.open()
        } : {},
        shareLink: ()=>void share(),
        postcard: ()=>void postcard(),
        downloadTown: ()=>{
            track('town_downloaded');
            downloadTown(game.world);
        },
        openTownFile: (file)=>void openFile(file),
        sound: ()=>sound,
        setSound (on) {
            sound = on;
            try {
                localStorage.setItem(SOUND_KEY, on ? 'on' : 'off');
            } catch  {}
            window.dispatchEvent(new CustomEvent('lc:sound', {
                detail: on
            }));
        },
        musicVolume: ()=>readVolume(MUSIC_VOLUME_KEY, MUSIC_VOLUME_DEFAULT),
        setMusicVolume: (v)=>void writeVolume(MUSIC_VOLUME_KEY, MUSIC_VOLUME_EVENT, v),
        soundVolume: ()=>readVolume(SOUND_VOLUME_KEY, SOUND_VOLUME_DEFAULT),
        setSoundVolume: (v)=>void writeVolume(SOUND_VOLUME_KEY, SOUND_VOLUME_EVENT, v),
        raiders: ()=>raidsOf(view.stage).auto,
        setRaiders (on) {
            raidsOf(view.stage).auto = on;
            try {
                localStorage.setItem(RAIDERS_KEY, on ? 'on' : 'off');
            } catch  {}
        },
        guide: ()=>guide.toggle(),
        showGuide: isPhone,
        dot: (row)=>row === 'grow' ? dots.showing('grow') : row === 'guide' ? dots.showing('almanac') : false,
        tried: (row)=>void (row === 'grow' && dots.used('grow')),
        ...host.stats ? {
            stats: ()=>host.stats.on,
            setStats: (on)=>host.stats.set(on)
        } : {},
        rebuild: ()=>mischiefOf(view.stage).rebuild,
        setRebuild (on) {
            mischiefOf(view.stage).rebuild = on;
            try {
                localStorage.setItem(REBUILD_KEY, on ? 'on' : 'off');
            } catch  {}
        }
    });
    try {
        raidsOf(view.stage).auto = localStorage.getItem(RAIDERS_KEY) === 'on';
    } catch  {
        raidsOf(view.stage).auto = false;
    }
    try {
        mischiefOf(view.stage).rebuild = localStorage.getItem(REBUILD_KEY) !== 'off';
    } catch  {}
    const guide = createGuide({
        shape: ()=>game.shape,
        built: ()=>collector.built
    });
    const page = new URLSearchParams(location.search);
    const scenarioPage = page.has('scenario');
    const store = (()=>{
        try {
            return window.localStorage;
        } catch  {
            return null;
        }
    })();
    let handAt = null;
    const unlockNotes = createUnlockNotes(view, (id)=>{
        closeAll();
        guide.openAt(id);
    });
    const unlocked = (made)=>{
        for (const m of made){
            const top = m.structure === null ? null : topOf(game.shape, m.structure);
            const at = top?.at ?? handAt;
            if (!at) continue;
            const [ax, ay] = view.worldToScreen(at);
            const [bx, by] = view.worldToScreen([
                at[0] + 1,
                at[1],
                at[2]
            ]);
            const [cx, cy] = view.worldToScreen([
                at[0],
                at[1],
                at[2] + 1
            ]);
            const perUnit = Math.max(1, (Math.hypot(bx - ax, by - ay) + Math.hypot(cx - ax, cy - ay)) / 2);
            const scale = STAR_PX / (perUnit * FEEDBACK.unlockStarSize);
            celebrate(view.stage, {
                ...top && m.structure !== null ? {
                    structure: m.structure
                } : {},
                at,
                size: top?.size ?? 1,
                scale
            });
            unlockNotes.show(m.entry, at);
            track('building_unlocked', {
                entry: m.entry.id,
                role: 'role' in m.entry.proof ? m.entry.proof.role : m.entry.id,
                group: m.entry.group,
                built: collector.built.size
            });
        }
        guide.collectionChanged();
        if (made.length > 0 && !guide.isOpen) dots.unlocked();
    };
    const collector = createCollector({
        storage: store,
        shape: game.shape,
        enabled: !scenarioPage,
        unlocked
    });
    if (page.get('almanac') === 'reset') collector.reset();
    const fly = createFly({
        view,
        shape: ()=>game.shape,
        changed (flying) {
            root.classList.toggle('lc-flying', flying);
            if (!flying) return;
            recentre = null;
            closeAll();
            hoverAt = null;
            shownRun = null;
            setGhost(null, '');
            showCount();
        }
    });
    const timeButton = iconButton('time-run', t('Time of day'), {
        class: 'lc-round',
        attrs: {
            'data-ui': 'time',
            'aria-haspopup': 'true',
            'aria-expanded': 'false'
        }
    });
    const seasonButton = iconButton('season-run', t('Season'), {
        class: 'lc-round',
        attrs: {
            'data-ui': 'season',
            'aria-haspopup': 'true',
            'aria-expanded': 'false'
        }
    });
    const weatherButton = iconButton('weather-auto', t('Weather'), {
        class: 'lc-round',
        attrs: {
            'data-ui': 'weather',
            'aria-haspopup': 'true',
            'aria-expanded': 'false'
        }
    });
    const TIME_STOPS = timeStops(), SEASON_STOPS = seasonStops(), WEATHER_STOPS = weatherStops();
    const dayMarks = ()=>{
        const ph = partPhases();
        return [
            ph.dawn.mid,
            ph.day.mid,
            ph.dusk.mid,
            ph.night.mid
        ];
    };
    const timeSlider = createSlider({
        name: 'time',
        label: t('Time of day'),
        stops: TIME_STOPS,
        position: ()=>host.time.holding === 'run' ? 0 : 1 + (host.time.phase === undefined ? Math.max(0, TIME_STOPS.findIndex((s)=>s.id === host.time.holding) - 1) : along(host.time.phase, dayMarks())),
        scrub (pos) {
            if (pos < 0.5) return;
            if (host.time.scrub) host.time.scrub(valueAt(pos - 1, dayMarks()));
            else host.time.hold(TIME_STOPS[Math.round(pos)].id);
            showTime();
        },
        choose (i) {
            const mode = TIME_STOPS[i].id;
            (host.time.glide ?? host.time.hold)(mode);
            showTime();
        }
    });
    const yearMarks = ()=>[
            'spring',
            'summer',
            'autumn',
            'winter',
            'festival'
        ].map((s)=>holdYear(s));
    const seasonSlider = createSlider({
        name: 'season',
        label: t('Season'),
        stops: SEASON_STOPS,
        position: ()=>{
            const s = host.seasons;
            if (!s || s.seasonHolding === 'run') return 0;
            return 1 + (s.year === undefined ? Math.max(0, SEASON_STOPS.findIndex((x)=>x.id === s.seasonHolding) - 1) : along(s.year, yearMarks()));
        },
        scrub (pos) {
            const s = host.seasons;
            if (!s || pos < 0.5) return;
            if (s.scrubYear) s.scrubYear(valueAt(pos - 1, yearMarks()));
            else s.holdSeason(SEASON_STOPS[Math.round(pos)].id);
            showSeasons();
        },
        choose (i) {
            const s = host.seasons;
            if (!s) return;
            const mode = SEASON_STOPS[i].id;
            if (s.glideSeason) s.glideSeason(mode);
            else s.holdSeason(mode);
            showSeasons();
        }
    });
    const weatherSlider = createSlider({
        name: 'weather',
        label: t('Weather'),
        stops: WEATHER_STOPS,
        position: ()=>Math.max(0, WEATHER_STOPS.findIndex((x)=>x.id === host.seasons?.weatherHolding)),
        scrub (pos) {
            const k = Math.round(pos);
            if (k > 0 && host.seasons && WEATHER_STOPS[k].id !== host.seasons.weatherHolding) {
                host.seasons.holdWeather(WEATHER_STOPS[k].id);
                showSeasons();
            }
        },
        choose (i) {
            host.seasons?.holdWeather(WEATHER_STOPS[i].id);
            showSeasons();
        }
    });
    const sliders = [
        timeSlider,
        seasonSlider,
        weatherSlider
    ];
    const openSlider = (which, button)=>{
        for (const s of sliders)if (s !== which) s.close();
        which.toggle(button);
    };
    const undoButton = iconButton('undo', t('Undo'), {
        class: 'lc-round',
        title: t('Undo (⌘Z)'),
        attrs: {
            'data-ui': 'undo'
        }
    });
    const redoButton = iconButton('redo', t('Redo'), {
        class: 'lc-round',
        title: t('Redo (⇧⌘Z)'),
        attrs: {
            'data-ui': 'redo'
        }
    });
    const skyButton = iconButton('time-run', t('Time, season and weather'), {
        class: 'lc-round lc-sky',
        attrs: {
            'data-ui': 'sky',
            'aria-expanded': 'false'
        }
    });
    const corner = el('div', {
        class: 'lc-card lc-corner lc-corner-right'
    }, [
        fly.button,
        timeButton,
        ...host.seasons ? [
            seasonButton,
            weatherButton
        ] : [],
        undoButton,
        redoButton,
        skyButton
    ]);
    const openSky = (open)=>{
        corner.classList.toggle('lc-sky-open', open);
        skyButton.setAttribute('aria-expanded', String(open));
        setIcon(skyButton, open ? 'close' : 'time-run');
        skyButton.setAttribute('aria-label', open ? t('Close') : t('Time, season and weather'));
        if (!open) for (const s of sliders)s.close();
    };
    skyButton.addEventListener('click', ()=>openSky(!corner.classList.contains('lc-sky-open')));
    const phones = window.matchMedia(PHONE_QUERY);
    const fitPhone = ()=>void root.classList.toggle('lc-phone', phones.matches);
    fitPhone();
    phones.addEventListener('change', fitPhone);
    root.append(markers.el, el('div', {
        class: 'lc-card lc-corner lc-corner-left'
    }, [
        menu.button
    ]), el('div', {
        class: 'lc-card lc-corner lc-corner-left lc-corner-guide'
    }, [
        guide.button
    ]), corner, tray.el, count, menu.el, menu.file, feedback.el, guide.el, ...sliders.map((s)=>s.el), fly.el, ...towns ? [
        towns.el
    ] : []);
    const forum = host.forum && FORUM_URL && !scenarioPage ? createForumButton({
        base: FORUM_URL,
        app: host.forum,
        storage: store,
        parent: root,
        say: (text)=>feedback.toast(text),
        linkBox: (text, link)=>feedback.linkBox(text, link),
        changed: (open)=>void root.classList.toggle('lc-forum-open', open)
    }) : null;
    const NUDGE_KEY = 'lc:forum-nudge-towns';
    const NUDGE_AFTER = 10;
    const NUDGE_KEEP = 200;
    let nudgedTowns = (()=>{
        try {
            const v = JSON.parse(store?.getItem(NUDGE_KEY) ?? '[]');
            return Array.isArray(v) ? v.filter((x)=>typeof x === 'string').slice(-NUDGE_KEEP) : [];
        } catch  {
            return [];
        }
    })();
    let handTown = '';
    let handPieces = 0;
    const forumNudge = ()=>{
        if (!forum) return;
        const town = String(host.game.world.seed);
        if (town !== handTown) {
            handTown = town;
            handPieces = 0;
        }
        if (nudgedTowns.includes(town) || ++handPieces < NUDGE_AFTER) return;
        if ((host.visiting?.() ?? false) || growth.active || fly.active || forum.isOpen || (towns?.isOpen ?? false)) return;
        nudgedTowns = [
            ...nudgedTowns,
            town
        ].slice(-NUDGE_KEEP);
        try {
            store?.setItem(NUDGE_KEY, JSON.stringify(nudgedTowns));
        } catch  {}
        track('forum_nudge', {
            action: 'shown'
        });
        feedback.banner(t('Nice town! Share it with Global Village?'), [
            {
                label: t('Post my town'),
                primary: true,
                run () {
                    track('forum_nudge', {
                        action: 'post'
                    });
                    forum.publish();
                }
            },
            {
                label: t('Maybe later'),
                run: ()=>track('forum_nudge', {
                        action: 'later'
                    })
            }
        ]);
    };
    if (forum) {
        root.classList.add('lc-has-forum');
        root.append(forum.el);
        guide.el.querySelector('.lc-guide-pages')?.append(forumGuideSection());
    }
    let dressedWaiters = [];
    const whenDressed = (run)=>{
        let done = false;
        const once = ()=>{
            if (done) return;
            done = true;
            run();
        };
        dressedWaiters.push(()=>requestAnimationFrame(()=>requestAnimationFrame(once)));
        setTimeout(once, 3000);
    };
    const mac = /Mac|iPhone|iPad/.test(navigator.platform ?? '');
    const keyHint = (k, what)=>el('span', {
            class: 'lc-key'
        }, [
            el('kbd', {
                text: k
            }),
            el('span', {
                text: what
            })
        ]);
    root.append(el('div', {
        class: 'lc-keys',
        attrs: {
            'data-ui': 'keys',
            'aria-hidden': 'true'
        }
    }, [
        keyHint('F', t('fly')),
        keyHint('Esc', t('reset view')),
        keyHint(mac ? '\u2318Z' : 'Ctrl Z', t('undo'))
    ]));
    const coffee = el('a', {
        class: 'lc-coffee',
        html: icon('coffee'),
        attrs: {
            href: COFFEE_URL,
            target: '_blank',
            rel: 'noopener',
            'data-ui': 'coffee'
        },
        on: {
            click: ()=>track('coffee_clicked', {
                    from: 'corner'
                })
        }
    });
    coffee.append(el('span', {
        text: t('Buy me a coffee')
    }));
    root.append(coffee);
    const slots = Math.max(...DRAWER_IDS.map((d)=>drawerItems(d).length));
    tray.el.style.setProperty('--lc-slots', String(slots));
    (host.parent ?? document.body).append(root);
    const showTime = ()=>{
        const mode = host.time.holding;
        setIcon(timeButton, `time-${mode}`);
        const title = mode === 'run' ? t('Time of day: passing') : heldTips()[mode] ?? t('Time of day: holding dawn');
        timeButton.title = title;
        timeButton.setAttribute('aria-label', title);
        timeButton.setAttribute('data-time', mode);
    };
    timeButton.addEventListener('click', ()=>openSlider(timeSlider, timeButton));
    let shownSeason = '', shownWeather = '';
    const showSeasons = ()=>{
        const s = host.seasons;
        if (!s) return;
        const season = s.seasonHolding, weather = s.weatherHolding;
        if (season !== shownSeason) {
            shownSeason = season;
            setIcon(seasonButton, `season-${season}`);
            const tip = season === 'run' ? t('Season: the year is turning') : heldTips()[season];
            seasonButton.title = tip;
            seasonButton.setAttribute('aria-label', tip);
            seasonButton.setAttribute('data-season', season);
        }
        if (weather !== shownWeather) {
            shownWeather = weather;
            setIcon(weatherButton, `weather-${weather}`);
            const tip = weather === 'auto' ? t('Weather: comes and goes') : heldTips()[weather];
            weatherButton.title = tip;
            weatherButton.setAttribute('aria-label', tip);
            weatherButton.setAttribute('data-weather', weather);
        }
    };
    seasonButton.addEventListener('click', ()=>openSlider(seasonSlider, seasonButton));
    weatherButton.addEventListener('click', ()=>openSlider(weatherSlider, weatherButton));
    showSeasons();
    undoButton.addEventListener('click', undoNow);
    redoButton.addEventListener('click', ()=>game.redo());
    const tool = ()=>({
            item: tray.state.item,
            swatch: tray.state.swatch,
            style: tray.state.style,
            ...isLandTool(tray.state.item) ? {
                brush: heldLength() ?? 1
            } : {}
        });
    const look = (x, y, world = game.world)=>{
        const ray = view.screenToRay(x, y);
        const pick = pickCell(ray, world, game.terrain);
        return pick ? {
            pick,
            ctx: {
                world: game.world,
                terrain: game.terrain,
                kinds: game.shape.kinds,
                rayDir: ray.dir
            }
        } : null;
    };
    const refuse = (reason, x, y)=>{
        const r = canvas.getBoundingClientRect();
        feedback.refuse(reason, x + r.left, y + r.top);
        refused(reason, tray.state.idle ? 'hand' : tray.state.item);
        tray.shake();
    };
    const perform = (plan, x, y)=>{
        if (plan.tries.length === 0) {
            if (plan.wiggle) {
                const structure = game.shape.structureAt.get(plan.at);
                if (structure !== undefined) wiggle(view.stage, structure, plan.at);
            } else if (plan.refusal) refuse(plan.refusal, x, y);
            return false;
        }
        if (plan.steps && plan.steps.length > 1) {
            if (game.editAll(plan.steps) > 0) return true;
        }
        let reason = '';
        for (const edit of plan.tries){
            const verdict = game.edit(edit);
            if (verdict.ok) return true;
            reason ||= verdict.reason;
        }
        refuse(reason, x, y);
        return false;
    };
    let hoverAt = null;
    let ghostKey = '';
    let ghost = null;
    let worldVersion = 0;
    let ghostCost = 0;
    let ghostDone = -Infinity;
    let ghostTimer = 0;
    const GHOST_CHEAP = 12;
    const GHOST_REST = 2;
    const ghostNow = (make, key)=>{
        const t = performance.now();
        const wait = ghostCost < GHOST_CHEAP ? 0 : ghostDone + ghostCost * GHOST_REST - t;
        window.clearTimeout(ghostTimer);
        if (wait > 0) {
            ghostTimer = window.setTimeout(()=>ghostPace.want(), wait);
            return;
        }
        setGhost(make(), key);
        ghostDone = performance.now();
        const took = ghostDone - t;
        ghostCost = took > ghostCost ? took : ghostCost + (took - ghostCost) * 0.3;
    };
    const setGhost = (next, key)=>{
        ghostKey = key;
        if (next === null && ghost === null) return;
        ghost = next;
        view.setGhost(next);
    };
    let shownRun = null;
    const showCount = ()=>{
        const n = shownRun?.edits.length ?? 0;
        count.toggleAttribute('hidden', !hoverAt || n === 0);
        if (!hoverAt || n === 0) return;
        const length = heldLength();
        count.textContent = n < (length ?? 0) ? t('{got} of {all}', {
            got: n,
            all: length
        }) : String(n);
        const r = canvas.getBoundingClientRect();
        count.style.transform = `translate(${Math.round(hoverAt.x + r.left + 16)}px, ${Math.round(hoverAt.y + r.top + 14)}px)`;
    };
    const ghostPace = createGhostPace();
    let dressedThisFrame = false;
    const updateGhost = ()=>{
        if (placingRun) return;
        if (growth.active) return setGhost(null, '');
        const ghostOf = ()=>{
            if (tray.state.idle) return setGhost(null, '');
            if (!hoverAt || isToolId(tray.state.item)) return setGhost(null, '');
            const seen = look(hoverAt.x, hoverAt.y);
            if (!seen) return setGhost(null, '');
            if (isLandTool(tray.state.item)) {
                const plan = planUse(tool(), seen.pick, seen.ctx);
                const key = `${worldVersion}|${tray.state.item}|${heldLength()}|${plan.at}|${JSON.stringify(plan.tries[0] ?? null)}`;
                if (key === ghostKey) return;
                return ghostNow(()=>ghostForLand(plan, game), key);
            }
            const length = heldLength();
            if (length !== null && length > 1) {
                const run = planRun(tool(), seen.pick, seen.ctx, length);
                shownRun = run;
                const key = `${worldVersion}|${tray.state.item}|${tray.state.swatch}|${tray.state.style}|${length}|${run.at}|${run.dir}|${JSON.stringify(run.edits[0] ?? run.refusal)}`;
                if (key === ghostKey) return;
                return ghostNow(()=>ghostForRun(run, game), key);
            }
            const plan = planUse(tool(), seen.pick, seen.ctx);
            const key = `${worldVersion}|${tray.state.item}|${tray.state.swatch}|${tray.state.style}|${plan.at}|${JSON.stringify(plan.tries[0] ?? plan.refusal ?? null)}`;
            if (key === ghostKey) return;
            ghostNow(()=>ghostFor(plan, game), key);
        };
        shownRun = null;
        ghostOf();
        showCount();
    };
    const lengths = new Map();
    const lengthKey = (item)=>isLandTool(item) ? 'brush' : item;
    const heldLength = ()=>tray.state.idle || growthOf(tray.state.item) === null ? null : lengths.get(lengthKey(tray.state.item)) ?? 1;
    const showStepper = ()=>stepper.show(heldLength(), maxLengthOf(tray.state.item), isLandTool(tray.state.item) ? 'Brush' : 'Length');
    const stepper = createStepper((by)=>changeLength(by));
    tray.el.append(stepper.el);
    tray.avoid(stepper.el);
    const scrollSteps = createScrollSteps();
    let placingRun = false;
    const changeLength = (by)=>{
        const length = heldLength();
        if (length === null) return;
        const next = clampLength(length + by, maxLengthOf(tray.state.item));
        if (next === length) return;
        lengths.set(lengthKey(tray.state.item), next);
        showStepper();
        updateGhost();
        lengthLearned();
    };
    let lengthHintsLeft = LENGTH_HINT_TIMES;
    try {
        const seen = localStorage.getItem(LENGTH_HINT_KEY);
        lengthHintsLeft = seen === 'learned' ? 0 : Math.max(0, LENGTH_HINT_TIMES - (Number(seen) || 0));
    } catch  {}
    let lengthHintTimer = 0;
    let lengthHintFor = null;
    const hideLengthHint = ()=>{
        window.clearTimeout(lengthHintTimer);
        lengthHintFor = null;
        stepper.hint(null);
    };
    const rememberLengthHint = (value)=>{
        try {
            localStorage.setItem(LENGTH_HINT_KEY, value);
        } catch  {}
    };
    const lengthLearned = ()=>{
        if (lengthHintsLeft > 0) rememberLengthHint('learned');
        lengthHintsLeft = 0;
        hideLengthHint();
    };
    const offerLengthHint = ()=>{
        const growth = tray.state.idle ? null : growthOf(tray.state.item);
        if (growth === null || lengthHintsLeft <= 0) return hideLengthHint();
        if (lengthHintFor === tray.state.item) return;
        window.clearTimeout(lengthHintTimer);
        lengthHintFor = tray.state.item;
        lengthHintsLeft--;
        rememberLengthHint(String(LENGTH_HINT_TIMES - lengthHintsLeft));
        stepper.hint(lengthHint(growth, isCoarsePointer()));
        lengthHintTimer = window.setTimeout(hideLengthHint, LENGTH_HINT_MS);
    };
    const scrollLength = (dy, notch, x, y)=>{
        if (heldLength() === null) return false;
        const seen = look(x, y);
        if (!seen || !planUse(tool(), seen.pick, seen.ctx).tries.some((e)=>game.can(e).ok)) {
            scrollSteps.reset();
            return false;
        }
        const steps = scrollSteps.feed(dy, notch);
        if (steps !== 0) changeLength(steps);
        return true;
    };
    const placeRun = (x, y, seen, length)=>{
        const run = planRun(tool(), seen.pick, seen.ctx, length);
        if (run.edits.length === 0) {
            if (run.refusal) refuse(run.refusal, x, y);
            return;
        }
        placingRun = true;
        game.begin();
        try {
            for (const edit of run.edits)if (!game.edit(edit).ok) break;
        } finally{
            game.end();
            placingRun = false;
        }
        if (hoverAt) updateGhost();
    };
    let run = null;
    const runStep = (x, y)=>{
        if (!run) return;
        const seen = look(x, y, run.world0);
        if (!seen) return;
        const first = run.first;
        if (first.type === 'placeEdge') {
            const side = faceZone(seen.pick);
            if (side === null || seen.pick.target === NO_CELL || keyY(seen.pick.target) !== run.level) return;
            const edge = edgeOf(seen.pick.target, side);
            if (edge === NO_CELL || run.done.has(edge)) return;
            run.done.add(edge);
            game.edit({
                type: 'placeEdge',
                edge,
                kind: first.kind
            });
            return;
        }
        const sample = planUse(tool(), seen.pick, {
            ...seen.ctx,
            world: run.world0
        }).tries[0];
        const cell = sample && 'cell' in sample ? sample.cell : NO_CELL;
        if (cell === NO_CELL || cell === run.last || keyY(cell) !== run.level) return;
        for (const c of lineCells(run.last, cell)){
            if (run.done.has(c)) continue;
            run.done.add(c);
            if (first.type === 'placeFloor') game.edit({
                type: 'placeFloor',
                cell: c,
                floor: first.floor
            });
            else if (first.type === 'placeBlock') {
                const place = {
                    type: 'placeBlock',
                    cell: c,
                    kind: first.kind,
                    color: run.color,
                    from: null
                };
                const swap = treeSwap(game.world, game.terrain, place);
                if (swap) game.editAll(swap);
                else game.edit(place);
            }
        }
        run.last = cell;
    };
    let landTo = null;
    let stroke = null;
    const strokeAt = (x, y)=>stroke ? pickCell(view.screenToRay(x, y), stroke.world0, stroke.terrain0) : null;
    const strokeAdd = (cols)=>{
        if (!stroke) return;
        for (const c of cols){
            if (stroke.done.has(c)) continue;
            stroke.done.add(c);
            stroke.pending.push(c);
        }
    };
    const flushStroke = ()=>collector.hand(flushStrokeNow);
    const flushStrokeNow = ()=>{
        if (!stroke || stroke.pending.length === 0) return;
        const cols = stroke.pending;
        stroke.pending = [];
        if (stroke.item === 'level') {
            const level = levelSteps(game.world, game.terrain, cols, stroke.levelTo);
            if (level.edits.length > 0) game.editAll(level.edits);
            const h = game.terrain.height;
            if (cols.some((c)=>h[c] !== stroke.levelTo)) stroke.refused ||= level.reason;
            return;
        }
        const e = stroke.item === 'raise' ? {
            type: 'land',
            up: cols,
            down: []
        } : {
            type: 'land',
            up: [],
            down: cols
        };
        const v = game.edit(e);
        if (!v.ok) stroke.refused ||= v.reason;
    };
    const strokeStart = (x, y)=>{
        const seen = look(x, y);
        if (!seen) return false;
        const { x: cx, z: cz } = landColumn(seen.pick);
        const brush = heldLength() ?? 1;
        const levelTo = landTo ?? game.terrain.height[columnIndex(cx, cz)];
        setGhost(null, '');
        game.begin();
        stroke = {
            item: tray.state.item,
            world0: game.world,
            terrain0: game.terrain,
            levelTo,
            brush,
            done: new Set(),
            pending: [],
            last: {
                x: cx,
                z: cz
            },
            refused: '',
            at: [
                x,
                y
            ]
        };
        strokeAdd(brushAt(seen.pick, brush));
        flushStroke();
        return true;
    };
    const strokeMove = (x, y)=>{
        if (!stroke) return;
        const pick = strokeAt(x, y);
        if (!pick) return;
        const { x: tx, z: tz } = landColumn(pick);
        const from = key(stroke.last.x, 0, stroke.last.z);
        const steps = tx === stroke.last.x && tz === stroke.last.z ? [] : lineCells(from, key(tx, 0, tz));
        for (const c of steps){
            const at = {
                ...pick,
                cell: key(keyX(c), keyY(pick.cell), keyZ(c)),
                point: [
                    keyX(c) + (pick.point[0] - tx),
                    pick.point[1],
                    keyZ(c) + (pick.point[2] - tz)
                ]
            };
            strokeAdd(brushAt(at, stroke.brush));
        }
        strokeAdd(brushAt(pick, stroke.brush));
        stroke.last = {
            x: tx,
            z: tz
        };
        stroke.at = [
            x,
            y
        ];
    };
    const strokeEnd = ()=>{
        flushStroke();
        const told = stroke?.refused;
        const at = stroke?.at;
        stroke = null;
        game.end();
        if (told && at) refuse(told, at[0], at[1]);
    };
    let dismissing = false;
    let copying = false;
    const closePopups = ()=>{
        const menuWasOpen = menu.isOpen;
        menu.close();
        return tray.closePopups() || menuWasOpen;
    };
    const closeAll = ()=>{
        let any = false;
        for (const s of sliders){
            any ||= s.isOpen;
            s.close();
        }
        any = closePopups() || any;
        return guide.close() || any;
    };
    const onCanvasDown = (e)=>{
        recentre = null;
        dismissing = closePopups();
        copying = e.altKey && e.pointerType === 'mouse' && e.button === 0;
        lastUse.shift = e.shiftKey;
    };
    const copyAt = (x, y)=>{
        const seen = look(x, y);
        const copied = seen && copyLook(seen.pick, seen.ctx);
        if (!copied) return;
        tray.select(copied.item);
        tray.setSwatch(copied.swatch);
        tray.setStyle(copied.style);
    };
    canvas.addEventListener('pointerdown', onCanvasDown, {
        capture: true
    });
    const sink = {
        use (x, y) {
            if (dismissing) return;
            if (growth.active) return growth.skip();
            if (taker) return taker(look(x, y)?.pick ?? null, view.screenToRay(x, y));
            if (copying) return copyAt(x, y);
            if (tray.state.idle) return;
            const item = tray.state.item;
            if (isMischiefTool(item)) {
                lastUse = {
                    ...lastUse,
                    x,
                    y
                };
                if (mischief.use(item, look(x, y)?.pick ?? null, {
                    shift: lastUse.shift
                })) tally(`mischief_${item}`);
                return;
            }
            const seen = look(x, y);
            if (!seen) return;
            const length = heldLength();
            handAt = [
                seen.pick.point[0],
                seen.pick.point[1],
                seen.pick.point[2]
            ];
            const done = collector.hand(()=>{
                if (length !== null && length > 1 && !isLandTool(item)) {
                    placeRun(x, y, seen, length);
                    return true;
                }
                return perform(planUse(tool(), seen.pick, seen.ctx), x, y);
            });
            if (!done) return;
            tally('uses');
            tally(`use_${item}`);
            if (!isToolId(item)) builtByHand(item);
            if (!isToolId(item) && !isLandTool(item)) {
                tutorial.placed(pieceTop(seen.pick.target));
                dots.placed();
                forumNudge();
            }
            if (item === 'erase') tutorial.undone();
        },
        erase (x, y) {
            if (dismissing || taker) return;
            if (growth.active) return growth.skip();
            if (tray.state.idle) return;
            const seen = look(x, y);
            if (seen && collector.hand(()=>perform(planErase(seen.pick, seen.ctx), x, y))) {
                navigator.vibrate?.(12);
                tally('erased');
                tutorial.undone();
            }
        },
        orbit (dx, dy) {
            recentre = null;
            view.orbit(-dx * INPUT.orbitYaw, dy * INPUT.orbitPitch);
        },
        pan (dx, dy) {
            recentre = null;
            view.pan(dx, dy);
        },
        zoom (factor, x, y) {
            recentre = null;
            view.zoomBy(factor, x, y);
            if (hoverAt) ghostPace.want();
        },
        scroll: scrollLength,
        hover (x, y) {
            hoverAt = {
                x,
                y
            };
            if (handHeld()) canvas.style.cursor = hand.hover(x, y) ? 'grab' : '';
            ghostPace.want();
        },
        hoverEnd () {
            hand.hoverEnd();
            hoverAt = null;
            shownRun = null;
            setGhost(null, '');
            showCount();
        },
        dragPaints (x, y) {
            if (tray.state.idle || !isLandTool(tray.state.item) || growth.active || dismissing || copying) return false;
            const seen = look(x, y);
            return seen !== null && seen.pick.hit !== 'water';
        },
        runStart (x, y) {
            if (dismissing || growth.active || copying || tray.state.idle || !paintsRuns(tray.state.item)) return false;
            if (isLandTool(tray.state.item)) return strokeStart(x, y);
            const seen = look(x, y);
            if (!seen) return false;
            const plan = planUse(tool(), seen.pick, seen.ctx);
            const first = plan.steps?.at(-1) ?? plan.tries[0];
            if (!first) return false;
            game.begin();
            handAt = [
                seen.pick.point[0],
                seen.pick.point[1],
                seen.pick.point[2]
            ];
            const placed = collector.hand(()=>perform(plan, x, y));
            if (placed && !isToolId(tray.state.item)) {
                tutorial.placed(pieceTop(seen.pick.target));
                dots.placed();
                forumNudge();
            }
            const cell = 'cell' in first ? first.cell : NO_CELL;
            run = {
                world0: seen.ctx.world,
                level: keyY(first.type === 'placeEdge' ? seen.pick.target : cell),
                first,
                last: cell,
                color: (placed && first.type === 'placeBlock' ? game.world.blocks.get(cell)?.color : undefined) ?? tray.state.swatch,
                done: new Set(first.type === 'placeEdge' ? [
                    first.edge
                ] : [
                    cell
                ])
            };
            return true;
        },
        grab (x, y) {
            if (dismissing || copying || !handHeld()) return false;
            if (!hand.grab(x, y, coarse())) return false;
            canvas.style.cursor = 'grabbing';
            handRun = true;
            tally('mischief_hand');
            return true;
        },
        runMove (x, y) {
            if (handRun) return hand.move(x, y);
            if (stroke) strokeMove(x, y);
            else collector.hand(()=>runStep(x, y));
        },
        runEnd () {
            if (handRun) {
                handRun = false;
                if (hand.holding) hand.release();
                canvas.style.cursor = '';
                return;
            }
            if (stroke) return strokeEnd();
            run = null;
            game.end();
        },
        dragging (on) {
            canvas.style.cursor = on ? 'grabbing' : '';
        }
    };
    const detachPointer = attachPointer(canvas, sink);
    let recentre = null;
    const RECENTRE_SECONDS = 0.8;
    const startRecentre = (to)=>{
        const home = to ?? host.homeCamera?.();
        if (!home) return;
        const from = view.getCamera();
        const yaw = from.yaw + ((home.yaw - from.yaw + 180) % 360 + 360) % 360 - 180;
        recentre = {
            from,
            to: {
                ...home,
                yaw
            },
            t: 0,
            at: performance.now()
        };
    };
    const stepRecentre = ()=>{
        if (!recentre) return;
        const now = performance.now();
        recentre.t = Math.min(1, recentre.t + Math.min(0.1, (now - recentre.at) / 1000) / RECENTRE_SECONDS);
        recentre.at = now;
        const { from, to } = recentre;
        const k = recentre.t * recentre.t * (3 - 2 * recentre.t);
        const mix = (a, b)=>a + (b - a) * k;
        view.setCamera({
            yaw: mix(from.yaw, to.yaw),
            pitch: mix(from.pitch, to.pitch),
            zoom: Math.exp(mix(Math.log(from.zoom), Math.log(to.zoom))),
            target: [
                mix(from.target[0], to.target[0]),
                mix(from.target[1], to.target[1]),
                mix(from.target[2], to.target[2])
            ]
        });
        if (recentre.t >= 1) recentre = null;
    };
    let buttons = 0;
    const onButtons = (e)=>{
        if (e.pointerType === 'mouse') buttons = e.buttons;
    };
    window.addEventListener('pointerdown', onButtons, true);
    window.addEventListener('pointerup', onButtons, true);
    const typing = (e)=>{
        const target = e.target;
        return !!target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
    };
    const onEscape = (e)=>{
        if (e.key !== 'Escape' || typing(e) || growth.active || fly.active) return;
        if (forum?.isOpen) {
            e.stopPropagation();
            forum.back();
            return;
        }
        if (hand.holding) {
            hand.drop();
            canvas.style.cursor = '';
            return;
        }
        if (!closeAll()) startRecentre();
    };
    window.addEventListener('keydown', onEscape, true);
    const onKey = (e)=>{
        if (typing(e) || fly.active || forum?.isOpen) return;
        const key = e.key.toLowerCase();
        if (key === 'f' && !e.metaKey && !e.ctrlKey && !e.altKey && !e.repeat) {
            if (buttons !== 0) return;
            e.preventDefault();
            fly.enter();
            return;
        }
        if (growth.active && ![
            'shift',
            'control',
            'alt',
            'meta'
        ].includes(key)) {
            e.preventDefault();
            growth.skip();
            return;
        }
        if (e.metaKey || e.ctrlKey) {
            if (key === 'z') {
                e.preventDefault();
                if (e.shiftKey) game.redo();
                else undoNow();
            } else if (key === 'y') {
                e.preventDefault();
                game.redo();
            }
            return;
        }
        if (e.altKey) return;
        if (/^[0-9]$/.test(e.key)) tray.pickNumber(Number(e.key));
    };
    window.addEventListener('keydown', onKey);
    const noPageZoom = (e)=>{
        if (e.type !== 'wheel' || e.ctrlKey) e.preventDefault();
    };
    window.addEventListener('wheel', noPageZoom, {
        passive: false
    });
    window.addEventListener('gesturestart', noPageZoom);
    const share = async ()=>{
        const link = shareLink(game.world);
        if (link === null) {
            track('town_shared', {
                via: 'file'
            });
            downloadTown(game.world);
            feedback.toast(t('This town is too big for a link, so here it is as a file.'));
        } else if (await copyText(link)) {
            track('town_shared', {
                via: 'link'
            });
            feedback.toast(t('Link copied. Anyone who opens it gets a copy of this town.'));
        } else {
            track('town_shared', {
                via: 'link_box'
            });
            feedback.linkBox(t('Copy this link to share your town:'), link);
        }
    };
    const postcard = async ()=>{
        const blob = await makePostcard(canvas, host.renderNow);
        if (blob) {
            track('postcard_saved');
            download(blob, 'little-city-postcard.png');
        } else feedback.toast(t('The postcard could not be made.'));
    };
    const openFile = async (file)=>{
        const result = await readTownFile(file);
        if (result.ok) growth.stop();
        if (result.ok) track('town_file_opened');
        if (result.ok) host.openTown(result.world);
        else feedback.toast(result.reason);
    };
    const onDragOver = (e)=>{
        if (e.dataTransfer?.types.includes('Files')) e.preventDefault();
    };
    const onDrop = (e)=>{
        const file = e.dataTransfer?.files[0];
        if (!file) return;
        e.preventDefault();
        void openFile(file);
    };
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('drop', onDrop);
    let landHintShown = false;
    try {
        landHintShown = localStorage.getItem(LAND_HINT_KEY) === 'seen';
    } catch  {}
    let toldIdle = false;
    tray.onChange((state)=>{
        if (state.idle || state.item !== 'hand') {
            hand.drop();
            hand.hoverEnd();
        }
        if (state.idle && !toldIdle) {
            toldIdle = true;
            feedback.toast(t('Nothing in hand: just look around. Pick a piece to build again.'));
        }
        if (!state.idle && isLandTool(tray.state.item) && !landHintShown) {
            landHintShown = true;
            feedback.toast(landHint());
            try {
                localStorage.setItem(LAND_HINT_KEY, 'seen');
            } catch  {}
        }
        ghostKey = '';
        scrollSteps.reset();
        showStepper();
        offerLengthHint();
        updateGhost();
    });
    showStepper();
    const firstVisit = (()=>{
        const q = new URLSearchParams(location.search);
        return !q.has('scenario') && !q.has('mischief') && !q.has('post') && !q.has('console') && !location.hash.startsWith('#t=');
    })();
    const welcome = firstVisit ? maybeWelcome(root, {
        hasTown: ()=>!onlyStartingTrees(game.world, game.terrain),
        growTown: ()=>grow([], undefined, isPhone()),
        growing: ()=>growth.active,
        compact: ()=>isPhone() ? tray.el : null,
        skip: ()=>growth.skip(),
        emptyIsland () {
            growth.stop();
            game.undo();
        }
    }) : {
        waiting: false,
        townChanged () {},
        grown () {},
        dispose () {}
    };
    const pieceTop = (cell)=>cell === NO_CELL ? handAt ?? [
            SIZE_X / 2,
            1,
            SIZE_Z / 2
        ] : [
            keyX(cell) + 0.5,
            (keyY(cell) + (game.world.blocks.has(cell) ? 0.85 : 0)) * CELL_H,
            keyZ(cell) + 0.5
        ];
    const roomy = (x, y)=>{
        const w = canvas.clientWidth, h = canvas.clientHeight;
        const trayTop = tray.el.getBoundingClientRect().top || h;
        if (x < 40 || x > w - 40 || y < 150 || y > Math.min(h - 40, trayTop - 30)) return false;
        return [
            0,
            50,
            100
        ].every((up)=>document.elementFromPoint(x, y - up) === canvas);
    };
    const goodSpot = (x, z)=>{
        const world = game.world, terrain = game.terrain;
        if (!inColumnBounds(x, z)) return null;
        const h = terrain.height[columnIndex(x, z)] ?? 0;
        if (h <= 0) return null;
        for(let dz = -1; dz <= 1; dz++){
            for(let dx = -1; dx <= 1; dx++){
                if (!inColumnBounds(x + dx, z + dz)) return null;
                const nh = terrain.height[columnIndex(x + dx, z + dz)] ?? 0;
                if (nh <= 0) return null;
                const c = key(x + dx, nh, z + dz);
                if (world.blocks.has(c) || world.floors.has(c)) return null;
            }
        }
        const at = [
            x + 0.5,
            h * CELL_H,
            z + 0.5
        ];
        const [sx, sy] = view.worldToScreen(at);
        if (!roomy(sx, sy)) return null;
        const seen = look(sx, sy);
        if (!seen || seen.pick.hit !== 'terrain' || seen.pick.target !== key(x, h, z)) return null;
        return planUse(tool(), seen.pick, seen.ctx).tries.some((e)=>game.can(e).ok) ? at : null;
    };
    const findSpot = ()=>{
        let cx = 0, cz = 0, n = 0;
        for (const [cell, b] of game.world.blocks){
            if (b.kind === 'tree') continue;
            cx += keyX(cell);
            cz += keyZ(cell);
            n++;
        }
        if (n > 0) {
            cx = Math.round(cx / n);
            cz = Math.round(cz / n);
        } else {
            const mid = look(canvas.clientWidth / 2, canvas.clientHeight / 2);
            if (!mid) return null;
            cx = keyX(mid.pick.cell);
            cz = keyZ(mid.pick.cell);
        }
        for(let r = 1; r <= 14; r++){
            const ring = [];
            for(let dz = -r; dz <= r; dz++){
                for(let dx = -r; dx <= r; dx++){
                    if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
                    ring.push([
                        cx + dx,
                        cz + dz,
                        view.worldToScreen([
                            cx + dx + 0.5,
                            0,
                            cz + dz + 0.5
                        ])[1]
                    ]);
                }
            }
            ring.sort((a, b)=>b[2] - a[2]);
            for (const [x, z] of ring){
                const at = goodSpot(x, z);
                if (at) return at;
            }
        }
        return null;
    };
    const tutorialParam = page.get('tutorial');
    const automatedPage = navigator.webdriver === true;
    const tutorial = createTutorial({
        view,
        storage: store,
        enabled: !scenarioPage && (!automatedPage || tutorialParam === 'on') && tutorialParam !== 'off',
        forced: tutorialParam === 'on',
        free: ()=>!(host.visiting?.() ?? false) && !growth.active && !welcome.waiting && !fly.active && !menu.isOpen && !guide.isOpen && !(towns?.isOpen ?? false) && !sliders.some((s)=>s.isOpen) && !tray.popupOpen && !hand.holding && !root.classList.contains('lc-flying'),
        canPlace: ()=>!tray.state.idle && !isToolId(tray.state.item) && !isLandTool(tray.state.item),
        canRemove: ()=>!tray.state.idle,
        spot: findSpot,
        stillGood: (at)=>goodSpot(Math.floor(at[0]), Math.floor(at[2])) !== null,
        undoButton: ()=>undoButton.disabled || undoButton.offsetParent === null ? null : undoButton,
        touch: isCoarsePointer
    });
    root.append(unlockNotes.el, tutorial.el);
    const dotsParam = page.get('dots');
    const dots = createDots({
        storage: store,
        enabled: dotsParam !== 'off' && (dotsParam === 'on' || dotsParam === 'reset' || !scenarioPage && !automatedPage),
        reset: dotsParam === 'reset',
        known: {
            placed: tutorial.step !== 'place' || collector.built.size > 0,
            mischief: (()=>{
                try {
                    const hints = JSON.parse(store?.getItem(MISCHIEF_HINTS_KEY) ?? '{}');
                    return typeof hints === 'object' && hints !== null && Object.keys(hints).length > 0;
                } catch  {
                    return false;
                }
            })()
        },
        buttons: {
            almanac: guide.button,
            fly: fly.button,
            mischief: tray.el.querySelector('.lc-tab[data-drawer="mischief"]'),
            menu: menu.button,
            forum: forum?.button ?? null
        },
        hidden: ()=>growth.active || welcome.waiting || tutorial.showing || fly.active || root.classList.contains('lc-flying'),
        almanacInMenu: ()=>phones.matches,
        inUse: ()=>({
                almanac: guide.isOpen,
                fly: fly.active,
                mischief: tray.state.drawer === 'mischief',
                forum: forum?.isOpen ?? false
            }),
        placed: ()=>tutorial.step !== 'place'
    });
    let lastFrame = performance.now();
    const openMischief = ()=>{
        if (!new URLSearchParams(location.search).has('mischief')) return;
        if (!welcomeHasTown()) {
            grow();
            growth.skip(true);
        }
        tray.select('torch');
    };
    const welcomeHasTown = ()=>!onlyStartingTrees(game.world, game.terrain);
    const api = {
        el: root,
        tray,
        feedback,
        growth,
        guide,
        fly,
        forum,
        dressed (dressing, shape) {
            collector.dressed(shape ?? game.shape, dressing);
            guide.dressed(dressing);
            fly.dressed(dressing);
            ghostPace.heavy();
            dressedThisFrame = true;
            const waiting = dressedWaiters;
            dressedWaiters = [];
            for (const run of waiting)run();
        },
        glideTo (target, zoom) {
            const now = view.getCamera();
            startRecentre({
                ...now,
                target: [
                    target[0],
                    target[1],
                    target[2]
                ],
                zoom: Math.max(now.zoom, zoom ?? 0)
            });
        },
        beforeRender () {
            ghostPace.frame(updateGhost);
        },
        frame () {
            stepRecentre();
            for (const s of sliders)s.refresh();
            flushStroke();
            if (!dressedThisFrame) growth.tick(performance.now());
            dressedThisFrame = false;
            markers.update(tray.state.item === 'change' && !tray.state.idle, game.world, game.terrain);
            const now = performance.now();
            tutorial.frame(Math.min(0.25, (now - lastFrame) / 1000));
            lastFrame = now;
            dots.frame();
            root.classList.toggle('lc-visiting', host.visiting?.() ?? false);
            forum?.frame();
            unlockNotes.frame();
        },
        keys: {
            length: heldLength,
            maxLength: ()=>maxLengthOf(tray.state.item),
            changeLength,
            canUndo: ()=>game.canUndo || mischief.active,
            canRedo: ()=>game.canRedo,
            undo: undoNow,
            redo: ()=>void game.redo(),
            home: ()=>startRecentre(),
            onSync: (fn)=>void syncers.push(fn),
            onUse: (fn)=>void (taker = fn),
            levelTo: (h)=>void (landTo = h),
            stamp: (edits)=>collector.hand(()=>{
                    game.begin();
                    const n = game.editRun(edits);
                    game.end();
                    return n > 0;
                })
        },
        sync () {
            for (const fn of syncers)fn();
            worldVersion++;
            undoButton.disabled = !game.canUndo && !mischief.active;
            redoButton.disabled = !game.canRedo;
            showTime();
            showSeasons();
            collector.changed(game.shape);
            guide.townChanged();
            welcome.townChanged();
            if (hoverAt) ghostPace.want();
        },
        debug: ()=>({
                item: tray.state.item,
                drawer: tray.state.drawer,
                swatch: tray.state.swatch,
                style: tray.state.style,
                styles: tray.styles.isOpen,
                time: host.time.holding,
                season: host.seasons?.seasonHolding ?? null,
                weather: host.seasons?.weatherHolding ?? null,
                ghost: ghost ? {
                    show: [
                        ...ghost.show
                    ],
                    shimmer: [
                        ...ghost.shimmer ?? []
                    ],
                    refuse: ghost.refuse ?? null
                } : null,
                markers: markers.cells(),
                sound,
                length: heldLength(),
                run: shownRun && ghost ? shownRun.edits.length : null,
                guide: guide.isOpen,
                fly: fly.phase,
                recentring: recentre !== null,
                built: [
                    ...collector.built
                ],
                unlocks: unlockNotes.showing(),
                tutorial: tutorial.debug(),
                dots: dots.debug()
            }),
        dispose () {
            window.clearTimeout(lengthHintTimer);
            window.clearTimeout(ghostTimer);
            phones.removeEventListener('change', fitPhone);
            offMischief();
            mischief.dispose();
            growth.stop();
            fly.dispose();
            tray.styles.dispose();
            guide.dispose();
            welcome.dispose();
            detachPointer();
            canvas.removeEventListener('pointerdown', onCanvasDown, {
                capture: true
            });
            window.removeEventListener('keydown', onKey);
            window.removeEventListener('keydown', onEscape, true);
            window.removeEventListener('pointerdown', onButtons, true);
            window.removeEventListener('pointerup', onButtons, true);
            window.removeEventListener('wheel', noPageZoom);
            window.removeEventListener('gesturestart', noPageZoom);
            window.removeEventListener('dragover', onDragOver);
            window.removeEventListener('drop', onDrop);
            view.setGhost(null);
            root.remove();
        }
    };
    api.sync();
    openMischief();
    return api;
}
