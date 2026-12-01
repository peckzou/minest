import { MUSIC_VOLUME_DEFAULT, MUSIC_VOLUME_EVENT, MUSIC_VOLUME_KEY, SOUND_EVENT, readVolume, soundOn } from '../life/sound/volume.js';
const PIECES = [
    'little-city-piano',
    'little-city-piano-2',
    'little-city-piano-3'
];
const GAP = 24;
const FADE = 1.6;
export function nextRound(previous, count, random = Math.random) {
    const order = Array.from({
        length: Math.max(0, count)
    }, (_, i)=>i);
    const swap = (a, b)=>{
        const held = order[a];
        order[a] = order[b];
        order[b] = held;
    };
    const pick = (lo, hi)=>Math.min(hi, lo + Math.floor(random() * (hi - lo + 1)));
    for(let i = order.length - 1; i > 0; i--)swap(i, pick(0, i));
    if (previous !== null && order.length > 1 && order[0] === previous) swap(0, pick(1, order.length - 1));
    return order;
}
export function createMusic(urls = PIECES.map((name)=>`${"./"}music/${name}.mp3`), random = Math.random) {
    let level = readVolume(MUSIC_VOLUME_KEY, MUSIC_VOLUME_DEFAULT);
    let muted = !soundOn();
    let volume = muted ? 0 : level;
    let element = null;
    let gain = null;
    let context = null;
    let again = null;
    let resting = false;
    let missing = false;
    let gestured = false;
    const round = nextRound(null, urls.length, random);
    let track = round.shift() ?? 0;
    const setLevel = (seconds)=>{
        if (gain && context) gain.gain.setTargetAtTime(volume, context.currentTime, seconds / 3);
        else if (element) element.volume = volume;
    };
    const play = ()=>{
        if (!element || volume <= 0 || document.hidden || resting) return;
        void context?.resume();
        void element.play().catch(()=>undefined);
    };
    const rest = ()=>{
        if (!element) return;
        resting = true;
        missing = false;
        if (round.length === 0) round.push(...nextRound(track, urls.length, random));
        track = round.shift() ?? 0;
        element.src = urls[track];
        again = setTimeout(()=>{
            again = null;
            if (missing) return rest();
            resting = false;
            play();
        }, GAP * 1000);
    };
    const failed = ()=>{
        if (resting) missing = true;
        else rest();
    };
    const start = ()=>{
        if (element || volume <= 0 || urls.length === 0) return;
        try {
            element = new Audio();
            element.preload = 'auto';
            element.src = urls[track];
            const Ctx = window.AudioContext;
            if (typeof Ctx === 'function') {
                context = new Ctx();
                gain = context.createGain();
                gain.gain.value = 0;
                context.createMediaElementSource(element).connect(gain).connect(context.destination);
            } else element.volume = 0;
            element.addEventListener('ended', rest);
            element.addEventListener('error', failed);
        } catch  {
            element = null;
            gain = null;
            context = null;
            return;
        }
        setLevel(FADE);
        play();
    };
    const gesture = ()=>{
        gestured = true;
        if (!element) start();
        else if (element.paused) play();
    };
    const apply = ()=>{
        const was = volume;
        volume = muted ? 0 : level;
        if (volume <= 0) {
            setLevel(0.2);
            element?.pause();
            return;
        }
        if (!element) {
            if (gestured) start();
            return;
        }
        setLevel(was <= 0 ? FADE : 0.1);
        if (element.paused) play();
    };
    const changed = (e)=>{
        level = Math.min(1, Math.max(0, e.detail));
        apply();
    };
    const switched = (e)=>{
        muted = e.detail === false;
        apply();
    };
    const visibility = ()=>{
        if (document.hidden) element?.pause();
        else play();
    };
    window.addEventListener('pointerdown', gesture);
    window.addEventListener('keydown', gesture);
    window.addEventListener(MUSIC_VOLUME_EVENT, changed);
    window.addEventListener(SOUND_EVENT, switched);
    document.addEventListener('visibilitychange', visibility);
    return {
        get volume () {
            return volume;
        },
        get started () {
            return element !== null;
        },
        get track () {
            return track;
        },
        dispose () {
            window.removeEventListener('pointerdown', gesture);
            window.removeEventListener('keydown', gesture);
            window.removeEventListener(MUSIC_VOLUME_EVENT, changed);
            window.removeEventListener(SOUND_EVENT, switched);
            document.removeEventListener('visibilitychange', visibility);
            if (again !== null) clearTimeout(again);
            element?.pause();
            element = null;
            void context?.close();
        }
    };
}
