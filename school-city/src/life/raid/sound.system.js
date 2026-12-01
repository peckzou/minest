import { defineSystem } from '../api.js';
import { noiseBuffer, strike } from '../sound/synth.js';
import { holdAudio, releaseAudio } from '../sound/context.js';
import { SOUND_VOLUME_DEFAULT, SOUND_VOLUME_EVENT, SOUND_VOLUME_KEY, readVolume, soundOn } from '../sound/volume.js';
import { raidsOf } from './raids.js';
const level = ()=>0.5 * readVolume(SOUND_VOLUME_KEY, SOUND_VOLUME_DEFAULT);
const VOICES = 4;
function room(st, t, len) {
    st.voices = st.voices.filter((e)=>e > t);
    if (st.voices.length >= VOICES) return false;
    st.voices.push(t + len);
    return true;
}
const hasAudio = ()=>typeof window !== 'undefined' && typeof window.AudioContext === 'function';
function start(st) {
    if (st.audio) {
        void st.audio.ac.resume();
        st.audio.master.gain.setTargetAtTime(level(), st.audio.ac.currentTime, 0.15);
        return;
    }
    const ac = holdAudio();
    const master = ac.createGain();
    master.gain.value = level();
    master.connect(ac.destination);
    st.audio = {
        ac,
        master,
        noise: noiseBuffer(ac, 0x7a1d)
    };
}
export function horn(a, long) {
    const { ac, master } = a;
    const t = ac.currentTime;
    const notes = long ? [
        [
            0,
            1.1,
            98
        ],
        [
            1.25,
            2.2,
            82
        ]
    ] : [
        [
            0,
            2.4,
            92
        ]
    ];
    for (const [at, len, f] of notes){
        const t0 = t + at;
        const osc = ac.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f * 0.94, t0);
        osc.frequency.linearRampToValueAtTime(f, t0 + 0.25);
        osc.frequency.linearRampToValueAtTime(f * 0.97, t0 + len);
        const lfo = ac.createOscillator();
        lfo.frequency.value = 5.2;
        const lg = ac.createGain();
        lg.gain.value = 1.6;
        lfo.connect(lg).connect(osc.frequency);
        const tone = ac.createBiquadFilter();
        tone.type = 'lowpass';
        tone.frequency.setValueAtTime(300, t0);
        tone.frequency.linearRampToValueAtTime(900, t0 + 0.4);
        tone.frequency.linearRampToValueAtTime(500, t0 + len);
        const g = ac.createGain();
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(0.16, t0 + 0.3);
        g.gain.setValueAtTime(0.16, t0 + len - 0.35);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + len);
        osc.connect(tone).connect(g).connect(master);
        osc.start(t0);
        lfo.start(t0);
        osc.stop(t0 + len + 0.05);
        lfo.stop(t0 + len + 0.05);
    }
}
function cry(a, n) {
    const { ac, master } = a;
    const t = ac.currentTime;
    const f = 150 + n % 4 * 22;
    const osc = ac.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(f, t);
    osc.frequency.linearRampToValueAtTime(f * 1.35, t + 0.18);
    osc.frequency.exponentialRampToValueAtTime(f * 0.8, t + 0.6);
    const formant = ac.createBiquadFilter();
    formant.type = 'bandpass';
    formant.frequency.value = 700 + n % 3 * 120;
    formant.Q.value = 2.5;
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.09, t + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);
    osc.connect(formant).connect(g).connect(master);
    osc.start(t);
    osc.stop(t + 0.7);
    const src = ac.createBufferSource();
    src.buffer = a.noise;
    const band = ac.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 1200;
    const ng = ac.createGain();
    ng.gain.setValueAtTime(0.0001, t);
    ng.gain.exponentialRampToValueAtTime(0.03, t + 0.05);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
    src.connect(band).connect(ng).connect(master);
    src.start(t, n % 7 * 0.13);
    src.stop(t + 0.55);
}
function splash(a, crunch, n) {
    const { ac, master } = a;
    const t = ac.currentTime;
    const src = ac.createBufferSource();
    src.buffer = a.noise;
    const f = ac.createBiquadFilter();
    f.type = crunch ? 'lowpass' : 'highpass';
    f.frequency.setValueAtTime(crunch ? 700 : 1400, t);
    f.frequency.exponentialRampToValueAtTime(crunch ? 150 : 600, t + (crunch ? 0.9 : 0.35));
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(crunch ? 0.2 : 0.06, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + (crunch ? 1 : 0.4));
    src.connect(f).connect(g).connect(master);
    src.start(t, n % 9 * 0.1);
    src.stop(t + 1.05);
}
export default defineSystem({
    id: 'raid.sound',
    order: 102,
    create (ctx) {
        const st = {
            wanted: false,
            audio: null,
            off: [],
            bellUntil: 0,
            bellAt: 0,
            n: 0,
            voices: [],
            hornUntil: 0
        };
        if (!hasAudio()) return st;
        st.wanted = soundOn();
        const gesture = ()=>{
            if (st.wanted && !st.audio) start(st);
        };
        const toggle = (e)=>{
            st.wanted = e.detail === true;
            if (st.wanted) start(st);
            else if (st.audio) st.audio.master.gain.setTargetAtTime(0, st.audio.ac.currentTime, 0.15);
        };
        const volume = (e)=>{
            const a = st.audio;
            if (a && st.wanted) a.master.gain.setTargetAtTime(0.5 * e.detail, a.ac.currentTime, 0.08);
        };
        window.addEventListener('pointerdown', gesture);
        window.addEventListener('keydown', gesture);
        window.addEventListener('lc:sound', toggle);
        window.addEventListener(SOUND_VOLUME_EVENT, volume);
        st.off.push(()=>window.removeEventListener('pointerdown', gesture), ()=>window.removeEventListener('keydown', gesture), ()=>window.removeEventListener('lc:sound', toggle), ()=>window.removeEventListener(SOUND_VOLUME_EVENT, volume), raidsOf(ctx.stage).on((e)=>{
            const a = st.audio;
            if (!a || !st.wanted) return;
            st.n++;
            const t = a.ac.currentTime;
            if (e.type === 'horn') {
                const len = e.long ? 3.5 : 2.4;
                if (t >= st.hornUntil && room(st, t, len)) {
                    st.hornUntil = t + len;
                    horn(a, e.long);
                }
            } else if (e.type === 'cry') {
                if (room(st, t, 0.7)) cry(a, st.n);
            } else if (e.type === 'splash') {
                if (room(st, t, 0.4)) splash(a, false, st.n);
            } else if (e.type === 'crash') {
                if (room(st, t, 1)) splash(a, true, st.n);
            } else if (e.type === 'bell') st.bellUntil = Math.max(st.bellUntil, t + 7);
        }));
        return st;
    },
    update (st) {
        const a = st.audio;
        if (!a || !st.wanted) return;
        const t = a.ac.currentTime;
        if (t < st.bellUntil && t >= st.bellAt) {
            st.bellAt = t + 0.3;
            strike(a.ac, a.master, st.n++ % 2 ? 784 : 988, 'bell', 0.06);
        }
    },
    dispose (st) {
        for (const off of st.off)off();
        if (st.audio) releaseAudio();
        st.audio = null;
    }
});
