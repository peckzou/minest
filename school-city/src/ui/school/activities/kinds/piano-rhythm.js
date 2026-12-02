import { isNum } from '../../../../school/activity.js';
import { drawCaption, fitText } from '../controls.js';
import { clamp, easeOutBack, inkCircle, inkLine, inkRect, inkText, INK, PALETTE } from '../ink.js';
import { mountScene } from '../scene.js';
const SOLFEGE = [
    'do',
    're',
    'mi',
    'fa',
    'sol',
    'la',
    'si',
    'do'
];
const LETTER = [
    'C',
    'D',
    'E',
    'F',
    'G',
    'A',
    'B',
    'C'
];
const FREQ = [
    261.63,
    293.66,
    329.63,
    349.23,
    392,
    440,
    493.88,
    523.25
];
function validate(p) {
    if (!Array.isArray(p.melody) || p.melody.length < 4 || p.melody.length > 16) return 'melody: 4 to 16 notes';
    if (!p.melody.every((k)=>isNum(k, 0, 7) && Number.isInteger(k))) return 'notes are keys 0 to 7';
    return null;
}
function create(p) {
    const state = {
        pos: 0,
        misses: 0
    };
    return {
        state,
        get done () {
            return state.pos >= p.melody.length;
        },
        act (a) {
            if (a.type !== 'press' || !Number.isInteger(a.key) || a.key < 0 || a.key > 7 || state.pos >= p.melody.length) return 'ignored';
            if (a.key !== p.melody[state.pos]) {
                state.misses++;
                return 'miss';
            }
            state.pos++;
            return 'ok';
        }
    };
}
const solve = (p)=>p.melody.map((key)=>({
            type: 'press',
            key
        }));
const H = 292;
const KEY_H = 84;
let sharedAudio;
export function sharedAudioContext() {
    if (sharedAudio === undefined) {
        const Ctor = globalThis.AudioContext;
        try {
            sharedAudio = Ctor ? new Ctor() : null;
        } catch  {
            sharedAudio = null;
        }
    }
    return sharedAudio;
}
function mount(host, p, ctx) {
    const cap = p.caption ?? '按下落下来的音符';
    const beep = (key)=>{
        try {
            const audio = sharedAudioContext();
            if (!audio) return;
            const o = audio.createOscillator();
            const g = audio.createGain();
            const now = audio.currentTime;
            o.type = 'triangle';
            o.frequency.value = FREQ[key];
            g.gain.setValueAtTime(0.0001, now);
            g.gain.exponentialRampToValueAtTime(0.25, now + 0.02);
            g.gain.exponentialRampToValueAtTime(0.0001, now + 0.5);
            o.connect(g);
            g.connect(audio.destination);
            o.start(now);
            o.stop(now + 0.55);
        } catch  {}
    };
    return mountScene(host, H, cap, ctx, (api)=>{
        const session = create(p);
        const down = new Array(8).fill(0);
        const bad = new Array(8).fill(0);
        const ring = [];
        let scroll = 0;
        let bounce = 1;
        const keyBox = (w, k)=>{
            const kw = (w - 16) / 8;
            return {
                x: 8 + k * kw,
                y: H - KEY_H - 6,
                w: kw,
                h: KEY_H
            };
        };
        const hitY = H - KEY_H - 36;
        return {
            draw (c, w, _h, dt, t) {
                drawCaption(c, cap, w, INK);
                const st = session.state;
                for(let i = 0; i < 8; i++){
                    const k = 0.5 + 0.5 * Math.sin(t * 4 - i * 0.5);
                    inkLine(c, 8 + i * ((w - 16) / 8) + (w - 16) / 16, 58, 8 + i * ((w - 16) / 8) + (w - 16) / 16, 58 + 6 + k * 8, {
                        width: 4,
                        color: 'rgba(58,47,42,0.18)',
                        seed: i,
                        wobble: 0.2
                    });
                }
                for(let k = 1; k < 8; k++){
                    const x = 8 + k * ((w - 16) / 8);
                    inkLine(c, x, 82, x, hitY + 20, {
                        width: 1,
                        color: 'rgba(58,47,42,0.1)',
                        seed: k,
                        wobble: 0.1
                    });
                }
                c.save();
                c.setLineDash([
                    6,
                    5
                ]);
                c.strokeStyle = PALETTE.redDark;
                c.lineWidth = 1.8;
                c.beginPath();
                c.moveTo(8, hitY + 18);
                c.lineTo(w - 8, hitY + 18);
                c.stroke();
                c.restore();
                scroll += (st.pos - scroll) * clamp(dt * 9, 0, 1);
                bounce = Math.min(1, bounce + dt * 3);
                const kw = (w - 16) / 8;
                for(let i = Math.max(0, st.pos - 1); i < Math.min(p.melody.length, st.pos + 4); i++){
                    const key = p.melody[i];
                    const y = hitY - (i - scroll) * 44;
                    if (y < 76 || y > hitY + 40) continue;
                    const x = 8 + (key + 0.5) * kw;
                    const now = i === st.pos;
                    const sq = now ? 1 + Math.sin(t * 8) * 0.06 : 1;
                    if (now) {
                        c.globalAlpha = 0.25 + 0.15 * Math.sin(t * 6);
                        inkCircle(c, x, y, 24, {
                            fill: PALETTE.yellow,
                            width: 0,
                            seed: 1,
                            color: PALETTE.yellow
                        });
                        c.globalAlpha = 1;
                    }
                    c.globalAlpha = now ? 1 : clamp(1 - (i - st.pos) * 0.22, 0.3, 1);
                    inkCircle(c, x, y, 15 * sq * (i === st.pos - 1 ? easeOutBack(bounce) : 1), {
                        fill: now ? PALETTE.yellow : PALETTE.white,
                        width: 2.2,
                        seed: i + 4
                    });
                    inkText(c, SOLFEGE[key], x, y + 1, {
                        size: 12
                    });
                    c.globalAlpha = 1;
                }
                for(let k = 0; k < 8; k++){
                    down[k] = Math.max(0, down[k] - dt * 5);
                    bad[k] = Math.max(0, bad[k] - dt * 2.5);
                    const b = keyBox(w, k);
                    const dy = down[k] * 5;
                    const shake = Math.sin(bad[k] * 30) * bad[k] * 4;
                    c.fillStyle = bad[k] > 0 ? '#f6c9c0' : down[k] > 0 ? PALETTE.yellow : PALETTE.white;
                    c.beginPath();
                    c.roundRect(b.x + shake, b.y + dy, b.w, b.h - dy, 5);
                    c.fill();
                    inkRect(c, b.x + shake, b.y + dy, b.w, b.h - dy, {
                        width: 1.8,
                        seed: k + 40,
                        wobble: 0.8
                    });
                    inkText(c, String(k === 7 ? 8 : k + 1), b.x + b.w / 2 + shake, b.y + b.h - 32 + dy, {
                        size: 14
                    });
                    inkText(c, LETTER[k], b.x + b.w / 2 + shake, b.y + b.h - 14 + dy, {
                        size: 11,
                        color: 'rgba(58,47,42,0.6)'
                    });
                }
                for (const k of [
                    0,
                    1,
                    3,
                    4,
                    5
                ]){
                    const b = keyBox(w, k);
                    c.fillStyle = INK;
                    c.beginPath();
                    c.roundRect(b.x + b.w - b.w * 0.3, b.y, b.w * 0.6, b.h * 0.55, 3);
                    c.fill();
                }
                for (const r of ring){
                    r.age += dt;
                    c.globalAlpha = Math.max(0, 1 - r.age * 2);
                    inkCircle(c, r.x, r.y, 10 + r.age * 60, {
                        width: 2,
                        color: PALETTE.leafDark,
                        seed: 3
                    });
                    c.globalAlpha = 1;
                }
                while(ring.length && ring[0].age > 0.5)ring.shift();
                fitText(c, `${Math.min(st.pos, p.melody.length)} / ${p.melody.length}`, w - 34, 64, 60, {
                    size: 13
                });
            },
            pointer: {
                down (x, y) {
                    if (session.done) return false;
                    const w = api.stage.w;
                    for(let k = 0; k < 8; k++){
                        const b = keyBox(w, k);
                        if (x >= b.x && x < b.x + b.w && y >= b.y && y <= b.y + b.h) {
                            const r = session.act({
                                type: 'press',
                                key: k
                            });
                            down[k] = 1;
                            beep(k);
                            if (r === 'ok') {
                                bounce = 0;
                                ring.push({
                                    x: b.x + b.w / 2,
                                    y: hitY,
                                    age: 0
                                });
                                if (session.done) api.win(b.x + b.w / 2, hitY);
                            } else if (r === 'miss') {
                                bad[k] = 1;
                                api.miss();
                            }
                            return false;
                        }
                    }
                    return false;
                },
                move () {},
                up () {}
            }
        };
    });
}
export const pianoRhythm = {
    id: 'piano-rhythm',
    validate,
    create,
    solve,
    mount
};
