import { currentLang } from '../i18n/index.js';
const KEY = ""?.trim();
const HOST = "https://us.i.posthog.com"?.trim() || 'https://us.i.posthog.com';
const BUILD = undefined ?? 'dev';
const PING = 30;
const IDLE = 180;
const SIZES = [
    10,
    25,
    50,
    100,
    250,
    500,
    1000
];
const ROLES_KEY = 'lc-analytics-roles';
const SIZE_KEY = 'lc-analytics-size';
let on = false;
let ph = null;
const queue = [];
const tallies = new Map();
let growing = ()=>false;
function storage() {
    try {
        return window.localStorage;
    } catch  {
        return null;
    }
}
function remember(key, value) {
    try {
        storage()?.setItem(key, value);
    } catch  {}
}
export function track(event, props) {
    if (!on) return;
    if (ph) ph.capture(event, props);
    else queue.push([
        event,
        props
    ]);
}
export function tally(name, n = 1) {
    if (on) tallies.set(name, (tallies.get(name) ?? 0) + n);
}
export function watchGrowth(isGrowing) {
    growing = isGrowing;
}
let slow = false;
export function slowDevice() {
    if (slow) return;
    slow = true;
    ph?.stopSessionRecording();
}
export function chip(gpu) {
    const angle = /^ANGLE \([^,]*, (?:ANGLE Metal Renderer: )?(.*?)(?: Direct3D| \(0x|, |\)$)/.exec(gpu);
    return (angle?.[1] ?? gpu).slice(0, 48);
}
const STEP = 4;
const frames = new Uint32Array(64);
let level = 0;
export function frameDrawn(gap, quality) {
    if (!on || gap > 2000) return;
    frames[Math.min(frames.length - 1, Math.max(0, Math.round(gap / STEP)))]++;
    level = quality;
}
function running() {
    let all = 0, long = 0;
    for(let i = 0; i < frames.length; i++){
        all += frames[i];
        if (i * STEP > 50) long += frames[i];
    }
    if (all < 30) return {};
    let half = 0, median = 0;
    while(half * 2 < all)half += frames[median++];
    frames.fill(0);
    return {
        fps: Math.round(1000 / Math.max(STEP, (median - 1) * STEP)),
        long_frames: Math.round(long / all * 100),
        quality: level
    };
}
let opened = 0;
let built = false;
let refusals = 0;
export function builtByHand(item) {
    if (built) return;
    built = true;
    track('first_build', {
        seconds: Math.round((performance.now() - opened) / 1000),
        item
    });
}
export function refused(reason, item) {
    if (refusals++ < 20) track('piece_refused', {
        reason,
        item
    });
}
export function startAnalytics(opts) {
    const asked = new URLSearchParams(location.search).get('analytics');
    const automated = navigator.webdriver === true;
    if (on || !KEY || asked === 'off' || opts.scenario) return;
    if (asked !== 'on' && (automated || !true)) return;
    on = true;
    opened = performance.now();
    startClock();
    const load = ()=>{
        import('posthog-js').then(({ default: posthog })=>{
            const desktop = window.matchMedia('(pointer: fine)').matches;
            posthog.init(KEY, {
                api_host: HOST,
                defaults: '2026-05-30',
                persistence: 'localStorage',
                person_profiles: 'always',
                respect_dnt: true,
                before_send: scrub,
                opt_out_useragent_filter: asked === 'on',
                disable_session_recording: !desktop || slow,
                session_recording: {
                    maskAllInputs: true,
                    captureCanvas: {
                        recordCanvas: true,
                        canvasFps: 2,
                        canvasQuality: '0.4'
                    }
                }
            });
            const nav = navigator;
            posthog.register({
                build: BUILD,
                lang: currentLang(),
                touch: !desktop,
                gpu: chip(opts.gpu ?? ''),
                cores: nav.hardwareConcurrency ?? 0,
                memory: nav.deviceMemory ?? 0
            });
            ph = posthog;
            for (const [event, props] of queue.splice(0))posthog.capture(event, props);
        }).catch(()=>{
            on = false;
            queue.length = 0;
        });
    };
    if ('requestIdleCallback' in window) window.requestIdleCallback(load, {
        timeout: 4000
    });
    else setTimeout(load, 1500);
}
function cut(v) {
    if (typeof v !== 'string') return v;
    const at = v.indexOf('#t=');
    return at < 0 ? v : v.slice(0, at);
}
export function scrub(r) {
    if (!r) return r;
    for (const bag of [
        r.properties,
        r.$set,
        r.$set_once
    ]){
        if (!bag) continue;
        for (const k of Object.keys(bag))bag[k] = cut(bag[k]);
    }
    return r;
}
let played = 0;
let lastInput = 0;
let lastTick = 0;
function startClock() {
    lastInput = lastTick = performance.now();
    const touched = ()=>{
        lastInput = performance.now();
    };
    for (const type of [
        'pointerdown',
        'pointermove',
        'keydown',
        'wheel'
    ])window.addEventListener(type, touched, {
        passive: true,
        capture: true
    });
    setInterval(()=>{
        const now = performance.now();
        const step = (now - lastTick) / 1000;
        lastTick = now;
        if (step > 15 || document.visibilityState !== 'visible' || now - lastInput > IDLE * 1000) return;
        played += step;
        if (played >= PING) ping(false);
    }, 1000);
    document.addEventListener('visibilitychange', ()=>{
        if (document.visibilityState === 'hidden') ping(true);
        else lastTick = performance.now();
    });
    window.addEventListener('pagehide', ()=>ping(true));
}
function ping(leaving) {
    const seconds = Math.round(played);
    if (seconds === 0 && tallies.size === 0) return;
    const props = {
        seconds,
        ...running(),
        ...Object.fromEntries(tallies)
    };
    played = 0;
    tallies.clear();
    if (ph) ph.capture('playtime', props, leaving ? {
        transport: 'sendBeacon'
    } : undefined);
    else queue.push([
        'playtime',
        props
    ]);
}
let seenRoles = null;
let biggest = -1;
export function townShown(shape, edited) {
    if (!on) return;
    const store = storage();
    if (seenRoles === null) {
        seenRoles = new Set(store?.getItem(ROLES_KEY)?.split(',').filter(Boolean) ?? []);
        biggest = Number(store?.getItem(SIZE_KEY)) || 0;
    }
    const grown = growing();
    let newRoles = false;
    for (const { role } of shape.roles.values()){
        if (seenRoles.has(role)) continue;
        seenRoles.add(role);
        newRoles = true;
        if (edited) track('building_earned', {
            role,
            grown
        });
    }
    if (newRoles) remember(ROLES_KEY, [
        ...seenRoles
    ].join(','));
    const blocks = shape.world.blocks.size;
    if (blocks > biggest) {
        if (edited) {
            for (const size of SIZES)if (size > biggest && size <= blocks) track('town_grew', {
                blocks: size,
                grown
            });
        }
        biggest = blocks;
        remember(SIZE_KEY, String(blocks));
    }
}
