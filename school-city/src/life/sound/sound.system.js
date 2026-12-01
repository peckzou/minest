import { keyY, SIZE_X, SIZE_Z } from '../../core/grid.js';
import { rand } from '../../core/rand.js';
import { defineSystem } from '../api.js';
import { eveningSeconds } from '../dusk/evening.js';
import { shipSoundsOf } from '../ships/news.js';
import { SOUND_VOLUME_DEFAULT, SOUND_VOLUME_EVENT, SOUND_VOLUME_KEY, readVolume, soundOn } from './volume.js';
import { pealAt } from '../mechanisms/peal.js';
import { gullCall, noiseBuffer, noteFor, pop, scuffleSound, strike, timbreFor } from './synth.js';
import { holdAudio, releaseAudio } from './context.js';
const MASTER = 0.5;
const level = ()=>MASTER * readVolume(SOUND_VOLUME_KEY, SOUND_VOLUME_DEFAULT);
export function bellNow(prev, now) {
    return prev !== null && eveningSeconds(prev) === 0 && eveningSeconds(now) > 0;
}
export function gullGap(seed, n) {
    return 9 + 16 * rand(seed, 'gull-call', n);
}
export function pealStrokes(rounds = 4) {
    const scale = [
        784,
        698.5,
        659.3,
        587.3,
        523.3,
        392
    ];
    const out = [];
    for(let r = 0; r < rounds; r++)scale.forEach((freq, i)=>out.push({
            at: r * (scale.length * 0.3 + 0.3) + i * 0.3,
            freq
        }));
    return out;
}
const hasAudio = ()=>typeof window !== 'undefined' && typeof window.AudioContext === 'function';
function readWanted() {
    return soundOn();
}
function start(state, seed) {
    if (state.audio) {
        void state.audio.ac.resume();
        state.audio.master.gain.setTargetAtTime(level(), state.audio.ac.currentTime, 0.2);
        return;
    }
    const ac = holdAudio();
    const master = ac.createGain();
    master.gain.value = 0;
    master.gain.setTargetAtTime(level(), ac.currentTime, 0.4);
    master.connect(ac.destination);
    const noise = noiseBuffer(ac, seed);
    const seaSrc = ac.createBufferSource();
    seaSrc.buffer = noise;
    seaSrc.loop = true;
    const seaLow = ac.createBiquadFilter();
    seaLow.type = 'lowpass';
    seaLow.frequency.value = 420;
    const sea = ac.createGain();
    sea.gain.value = 0.05;
    const swell = ac.createOscillator();
    swell.frequency.value = 0.11;
    const swellDepth = ac.createGain();
    swellDepth.gain.value = 0.025;
    swell.connect(swellDepth).connect(sea.gain);
    seaSrc.connect(seaLow).connect(sea).connect(master);
    seaSrc.start();
    swell.start();
    const windSrc = ac.createBufferSource();
    windSrc.buffer = noise;
    windSrc.loop = true;
    windSrc.playbackRate.value = 1.7;
    const windBand = ac.createBiquadFilter();
    windBand.type = 'bandpass';
    windBand.frequency.value = 700;
    windBand.Q.value = 0.7;
    const wind = ac.createGain();
    wind.gain.value = 0;
    windSrc.connect(windBand).connect(wind).connect(master);
    windSrc.start(0, 0.9);
    state.audio = {
        ac,
        master,
        noise,
        wind,
        sea
    };
}
function stop(state) {
    if (!state.audio) return;
    const { ac, master } = state.audio;
    master.gain.setTargetAtTime(0, ac.currentTime, 0.15);
    setTimeout(()=>{
        if (!state.wanted && state.audio) void state.audio.ac.suspend();
    }, 600);
}
export default defineSystem({
    id: 'sound',
    order: 100,
    create (ctx) {
        const state = {
            wanted: false,
            audio: null,
            shape: null,
            prev: null,
            gullIn: gullGap(ctx.seed, 0),
            gulls: 0,
            pops: 0,
            lastNote: -1,
            windAt: 0,
            peal: null,
            off: []
        };
        if (!hasAudio()) return state;
        state.wanted = readWanted();
        const gesture = ()=>{
            if (state.wanted && !state.audio) start(state, ctx.seed);
        };
        const toggle = (e)=>{
            state.wanted = e.detail === true;
            if (state.wanted) start(state, ctx.seed);
            else stop(state);
        };
        window.addEventListener('pointerdown', gesture);
        window.addEventListener('keydown', gesture);
        const volume = (e)=>{
            const a = state.audio;
            if (a && state.wanted) a.master.gain.setTargetAtTime(MASTER * e.detail, a.ac.currentTime, 0.08);
        };
        window.addEventListener('lc:sound', toggle);
        window.addEventListener(SOUND_VOLUME_EVENT, volume);
        state.off.push(()=>window.removeEventListener(SOUND_VOLUME_EVENT, volume), ()=>window.removeEventListener('pointerdown', gesture), ()=>window.removeEventListener('keydown', gesture), ()=>window.removeEventListener('lc:sound', toggle), ctx.signals.on('blockLanded', (cell)=>{
            const a = state.audio;
            if (!a || !state.wanted) return;
            if (a.ac.currentTime - state.lastNote < 0.06) return;
            state.lastNote = a.ac.currentTime;
            strike(a.ac, a.master, noteFor(keyY(cell)), timbreFor(state.shape?.kinds.get(cell)), 0.11);
        }), ctx.signals.on('scuffle', ({ what, x, z })=>{
            const a = state.audio;
            if (!a || !state.wanted || what !== 'start') return;
            scuffleSound(a.ac, a.master, a.noise, 0.05, 4.5, Math.abs(Math.round(x * 31 + z * 17)));
        }), ctx.signals.on('blockRemoved', ()=>{
            const a = state.audio;
            if (!a || !state.wanted) return;
            pop(a.ac, a.master, a.noise, 0.09, state.pops++ % 7 * 0.21);
        }));
        return state;
    },
    sync (state, next) {
        state.shape = next.shape;
        state.gulls = next.dressing ? next.dressing.actors.filter((x)=>x.type === 'gull').length : state.gulls;
    },
    update (state, dt, signals, ctx) {
        const a = state.audio;
        const time = signals.time;
        const bell = bellNow(state.prev, time);
        state.prev = time;
        const ship = shipSoundsOf(ctx.stage);
        if (!a || !state.wanted) return;
        for (const s of ship){
            if (s.kind === 'bell') {
                strike(a.ac, a.master, 784, 'bell', 0.05);
                strike(a.ac, a.master, 784, 'bell', 0.045, a.ac.currentTime + 0.42);
            } else strike(a.ac, a.master, 92, 'plank', 0.08);
        }
        if (bell) strike(a.ac, a.master, 392, 'bell', 0.09);
        const peal = pealAt(ctx.stage);
        if (peal !== null && peal !== state.peal) {
            state.peal = peal;
            const now = a.ac.currentTime;
            if (time.seconds - peal < 2) for (const s of pealStrokes())strike(a.ac, a.master, s.freq, 'bell', 0.05, now + s.at);
        }
        state.windAt -= dt;
        if (state.windAt <= 0) {
            state.windAt = 0.15;
            const w = signals.wind(SIZE_X / 2, SIZE_Z / 2).strength;
            a.wind.gain.setTargetAtTime(0.012 + 0.05 * w * w, a.ac.currentTime, 0.25);
        }
        state.gullIn -= dt;
        if (state.gullIn <= 0) {
            const n = Math.floor(time.seconds);
            state.gullIn = gullGap(ctx.seed, n);
            if (state.gulls > 0 && (time.isDay || time.isDawn)) gullCall(a.ac, a.master, 0.018, 2 + Math.floor(rand(ctx.seed, 'cries', n) * 2));
        }
    },
    dispose (state) {
        for (const off of state.off)off();
        if (state.audio) releaseAudio();
        state.audio = null;
    }
});
