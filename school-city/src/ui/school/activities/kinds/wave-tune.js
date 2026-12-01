import { isNum } from '../../../../school/activity.js';
import { clamp, GOOD, inkCircle, inkText, INK, PALETTE } from '../ink.js';
import { mountScene } from '../scene.js';
import { Spring } from '../widgets.js';
import { L } from '../../../../school/i18n-en.js';
const waveOk = (w, ampMax, freqMax)=>isNum(w?.amp, 1, ampMax) && isNum(w?.freq, 1, freqMax) && Number.isInteger(w.amp) && Number.isInteger(w.freq);
function validate(p) {
    if (!isNum(p.ampMax, 2, 4) || !isNum(p.freqMax, 2, 6) || !Number.isInteger(p.ampMax) || !Number.isInteger(p.freqMax)) return 'ampMax is 2 to 4 and freqMax 2 to 6';
    if (!waveOk(p.a, p.ampMax, p.freqMax) || !waveOk(p.target, p.ampMax, p.freqMax) || !waveOk(p.start, p.ampMax, p.freqMax)) return 'waves need whole amp and freq in range';
    if (p.start.amp === p.target.amp && p.start.freq === p.target.freq) return 'it starts on the target';
    return null;
}
function create(p) {
    const state = {
        b: {
            ...p.start
        }
    };
    return {
        state,
        get done () {
            return state.b.amp === p.target.amp && state.b.freq === p.target.freq;
        },
        act (a) {
            if (a.type !== 'set' || !waveOk({
                amp: a.amp,
                freq: a.freq
            }, p.ampMax, p.freqMax)) return 'ignored';
            state.b = {
                amp: a.amp,
                freq: a.freq
            };
            return 'ok';
        }
    };
}
function solve(p) {
    return [
        {
            type: 'set',
            amp: p.target.amp,
            freq: p.target.freq
        }
    ];
}
const H = 268;
const TAU = Math.PI * 2;
function mount(host, p, ctx) {
    return mountScene(host, H, p.caption ?? '波的叠加', ctx, (api)=>{
        const session = create(p);
        const ampS = new Spring(p.start.amp);
        const freqS = new Spring(p.start.freq);
        let drag = null;
        let hover = null;
        const plot = (w)=>({
                l: 24,
                r: w - 24,
                mid: 112,
                unit: 80 / (p.a.amp + p.ampMax)
            });
        const handlePos = (w, which)=>{
            const g = plot(w);
            const f = freqS.v;
            if (which === 'amp') {
                return [
                    g.l + (g.r - g.l) / (4 * f),
                    g.mid - ampS.v * g.unit
                ];
            }
            return [
                g.l + (g.r - g.l) / f,
                g.mid
            ];
        };
        return {
            draw (c, w, _h, dt, t) {
                const g = plot(w);
                const b = session.state.b;
                ampS.step(b.amp, dt, 200, 16);
                freqS.step(b.freq, dt, 200, 16);
                const ok = session.done;
                const ph = api.ctx.reduceMotion ? 0 : -t * 2.4;
                const yOf = (v)=>g.mid - v * g.unit;
                const wave = (amp, freq, x)=>amp * Math.sin(TAU * freq * x + ph);
                c.fillStyle = 'rgba(255,255,255,0.55)';
                c.fillRect(g.l - 8, 30, g.r - g.l + 16, 164);
                c.strokeStyle = 'rgba(58,47,42,0.35)';
                c.lineWidth = 1.2;
                c.beginPath();
                c.moveTo(g.l - 8, g.mid);
                c.lineTo(g.r + 8, g.mid);
                c.stroke();
                const draw = (f, color, width, dash, alpha = 1)=>{
                    c.save();
                    c.beginPath();
                    c.rect(g.l - 8, 30, g.r - g.l + 16, 164);
                    c.clip();
                    c.globalAlpha = alpha;
                    c.beginPath();
                    for(let i = 0; i <= 160; i++){
                        const x = i / 160;
                        const px = g.l + x * (g.r - g.l);
                        const y = yOf(f(x));
                        if (i === 0) c.moveTo(px, y);
                        else c.lineTo(px, y);
                    }
                    c.setLineDash(dash);
                    c.strokeStyle = color;
                    c.lineWidth = width;
                    c.lineJoin = 'round';
                    c.lineCap = 'round';
                    c.stroke();
                    c.restore();
                };
                draw((x)=>wave(p.target.amp, p.target.freq, x) + wave(p.a.amp, p.a.freq, x), PALETTE.red, 2.6, [
                    7,
                    6
                ]);
                draw((x)=>wave(p.a.amp, p.a.freq, x), PALETTE.glass, 2, [], 0.8);
                draw((x)=>wave(ampS.v, freqS.v, x), PALETTE.yellow, 2.6, [], 0.95);
                draw((x)=>wave(ampS.v, freqS.v, x) + wave(p.a.amp, p.a.freq, x), ok ? GOOD : INK, 3.8, []);
                for (const which of [
                    'amp',
                    'freq'
                ]){
                    const [hx, hy] = handlePos(w, which);
                    const on = drag === which || hover === which;
                    inkCircle(c, hx, hy, on ? 12 : 10 + Math.sin(t * 3 + (which === 'amp' ? 0 : 2)) * 0.8, {
                        seed: which === 'amp' ? 3 : 4,
                        fill: which === 'amp' ? PALETTE.yellow : PALETTE.pink,
                        width: 2.2
                    });
                    inkText(c, which === 'amp' ? '↕' : '↔', hx, hy + 1, {
                        size: 12
                    });
                }
                const lg = [
                    [
                        PALETTE.glass,
                        '波 A（固定）'
                    ],
                    [
                        PALETTE.yellow,
                        '波 B（你来调）'
                    ],
                    [
                        INK,
                        'A + B'
                    ],
                    [
                        PALETTE.red,
                        '目标'
                    ]
                ];
                const cw = Math.min(110, (w - 20) / 4);
                lg.forEach(([col, name], i)=>{
                    const x = 14 + i * cw;
                    c.fillStyle = col;
                    c.fillRect(x, 213, 14, 5);
                    inkText(c, name, x + 18, 216, {
                        size: 11,
                        align: 'left'
                    });
                });
                inkText(c, L(`B：振幅 ${b.amp}  频率 ${b.freq}`, `B: amplitude ${b.amp}  frequency ${b.freq}`), w / 2, 244, {
                    size: 13,
                    color: ok ? GOOD : INK
                });
                inkText(c, '拖黄点调高低，拖粉点调疏密', w / 2, 14, {
                    size: 12,
                    color: 'rgba(58,47,42,0.7)'
                });
            },
            pointer: {
                down (x, y) {
                    const w = api.stage.w;
                    let best = null;
                    let bd = 26;
                    for (const which of [
                        'amp',
                        'freq'
                    ]){
                        const [hx, hy] = handlePos(w, which);
                        const d = Math.hypot(x - hx, y - hy);
                        if (d < bd) {
                            bd = d;
                            best = which;
                        }
                    }
                    drag = best;
                    return best !== null;
                },
                move (x, y, dragging) {
                    const w = api.stage.w;
                    const g = plot(w);
                    const b = session.state.b;
                    if (dragging && drag === 'amp') {
                        session.act({
                            type: 'set',
                            amp: clamp(Math.round((g.mid - y) / g.unit), 1, p.ampMax),
                            freq: b.freq
                        });
                    } else if (dragging && drag === 'freq') {
                        const f = Math.round((g.r - g.l) / Math.max(10, x - g.l));
                        session.act({
                            type: 'set',
                            amp: b.amp,
                            freq: clamp(f, 1, p.freqMax)
                        });
                    } else {
                        hover = null;
                        for (const which of [
                            'amp',
                            'freq'
                        ]){
                            const [hx, hy] = handlePos(w, which);
                            if (Math.hypot(x - hx, y - hy) < 20) hover = which;
                        }
                    }
                },
                up () {
                    drag = null;
                    if (session.done) api.win(api.stage.w / 2, 112);
                }
            }
        };
    });
}
export const waveTune = {
    id: 'wave-tune',
    validate,
    create,
    solve,
    mount
};
