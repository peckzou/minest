const SCALE = [
    261.63,
    293.66,
    329.63,
    392.0,
    440.0,
    523.25,
    587.33,
    659.25,
    783.99,
    880.0,
    1046.5,
    1174.66
];
export function noteFor(level) {
    return SCALE[Math.max(0, Math.min(SCALE.length - 1, Math.round(level)))];
}
export function timbreFor(kind) {
    switch(kind){
        case 'house':
        case 'stairs':
        case 'fence':
            return 'wood';
        case 'tower':
        case 'lighthouse':
        case 'windmill':
            return 'bell';
        case 'marble':
        case 'arch':
        case 'pillar':
        case 'wall':
        case 'fountain':
            return 'stone';
        case 'tree':
            return 'leaf';
        case 'dock':
        case 'stall':
            return 'plank';
        default:
            return 'soft';
    }
}
const PARTIALS = {
    wood: [
        [
            1,
            1,
            0.45
        ],
        [
            2,
            0.35,
            0.2
        ],
        [
            3.01,
            0.12,
            0.1
        ]
    ],
    bell: [
        [
            1,
            1,
            1.4
        ],
        [
            2.0,
            0.4,
            0.9
        ],
        [
            2.76,
            0.32,
            0.7
        ],
        [
            5.4,
            0.12,
            0.35
        ]
    ],
    stone: [
        [
            1,
            1,
            0.28
        ],
        [
            2.32,
            0.3,
            0.12
        ],
        [
            4.1,
            0.15,
            0.06
        ]
    ],
    leaf: [
        [
            1,
            0.8,
            0.35
        ],
        [
            2,
            0.2,
            0.15
        ]
    ],
    plank: [
        [
            0.5,
            0.9,
            0.35
        ],
        [
            1,
            0.6,
            0.25
        ],
        [
            1.51,
            0.2,
            0.12
        ]
    ],
    soft: [
        [
            1,
            1,
            0.5
        ],
        [
            2,
            0.2,
            0.2
        ]
    ]
};
export function partialsOf(t) {
    return PARTIALS[t];
}
export function strike(ac, out, freq, timbre, gain, when = ac.currentTime) {
    for (const [ratio, g, decay] of PARTIALS[timbre]){
        const osc = ac.createOscillator();
        osc.type = timbre === 'leaf' ? 'triangle' : 'sine';
        osc.frequency.value = freq * ratio;
        const env = ac.createGain();
        env.gain.setValueAtTime(0, when);
        env.gain.linearRampToValueAtTime(gain * g, when + 0.006);
        env.gain.exponentialRampToValueAtTime(0.0001, when + decay);
        osc.connect(env).connect(out);
        osc.start(when);
        osc.stop(when + decay + 0.05);
    }
}
export function pop(ac, out, noise, gain, offset) {
    const t = ac.currentTime;
    const osc = ac.createOscillator();
    osc.frequency.setValueAtTime(620, t);
    osc.frequency.exponentialRampToValueAtTime(180, t + 0.09);
    const env = ac.createGain();
    env.gain.setValueAtTime(gain, t);
    env.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    osc.connect(env).connect(out);
    osc.start(t);
    osc.stop(t + 0.15);
    const src = ac.createBufferSource();
    src.buffer = noise;
    const bp = ac.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1800;
    const ng = ac.createGain();
    ng.gain.setValueAtTime(gain * 0.5, t);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
    src.connect(bp).connect(ng).connect(out);
    src.start(t, offset, 0.1);
}
export function gullCall(ac, out, gain, cries) {
    let t = ac.currentTime;
    for(let i = 0; i < cries; i++){
        const osc = ac.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(1500, t);
        osc.frequency.linearRampToValueAtTime(1050, t + 0.18);
        osc.frequency.linearRampToValueAtTime(1250, t + 0.3);
        const env = ac.createGain();
        env.gain.setValueAtTime(0, t);
        env.gain.linearRampToValueAtTime(gain, t + 0.03);
        env.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
        osc.connect(env).connect(out);
        osc.start(t);
        osc.stop(t + 0.35);
        t += 0.38;
    }
}
export function scuffleSound(ac, out, noise, gain, seconds, seed) {
    const t0 = ac.currentTime;
    for(let k = 0; k * 0.14 < seconds; k++){
        const t = t0 + k * 0.14 + (seed + k * 37) % 9 / 9 * 0.05;
        const src = ac.createBufferSource();
        src.buffer = noise;
        const lp = ac.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 380 + (seed + k * 13) % 5 * 60;
        const g = ac.createGain();
        g.gain.setValueAtTime(gain * 0.9, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
        src.connect(lp).connect(g).connect(out);
        src.start(t, (seed + k) % 17 * 0.1, 0.14);
    }
    for(let k = 0; k < Math.max(1, Math.floor(seconds / 1.6)); k++){
        const t = t0 + 0.3 + k * 1.6 + (seed + k * 7) % 5 * 0.12;
        const osc = ac.createOscillator();
        osc.type = 'triangle';
        const f = 300 + (seed + k * 11) % 4 * 60;
        osc.frequency.setValueAtTime(f, t);
        for(let i = 1; i <= 6; i++)osc.frequency.linearRampToValueAtTime(f * (i % 2 === 0 ? 1.6 : 0.7) * (1 - i * 0.06), t + i * 0.05);
        const env = ac.createGain();
        env.gain.setValueAtTime(0, t);
        env.gain.linearRampToValueAtTime(gain * 0.6, t + 0.01);
        env.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
        osc.connect(env).connect(out);
        osc.start(t);
        osc.stop(t + 0.36);
    }
}
export function noiseBuffer(ac, seed) {
    const n = ac.sampleRate * 2;
    const buf = ac.createBuffer(1, n, ac.sampleRate);
    const d = buf.getChannelData(0);
    let s = seed >>> 0 || 1, last = 0;
    for(let i = 0; i < n; i++){
        s ^= s << 13;
        s ^= s >>> 17;
        s ^= s << 5;
        const white = (s >>> 0) / 0xffffffff * 2 - 1;
        last = (last + 0.06 * white) / 1.06;
        d[i] = last * 3.2;
    }
    return buf;
}
