import { isNum, isStrings } from '../../../../school/activity.js';
import { clamp, GOOD, inkCircle, inkLine, inkText, INK, lerp, PALETTE } from '../ink.js';
import { mountScene } from '../scene.js';
const SHAPES = [
    'wave',
    'line',
    'bars'
];
export const snap = (d, v)=>{
    const k = Math.round((clamp(v, d.min, d.max) - d.min) / d.step);
    return Math.min(d.max, Number((d.min + k * d.step).toFixed(6)));
};
const tolOf = (p)=>p.tolerance ?? Math.min(...p.sliders.map((d)=>d.step)) / 2;
const matched = (p, values)=>p.target.every((t, i)=>Math.abs((values[i] ?? NaN) - t) <= tolOf(p) + 1e-9);
export function curveAt(shape, values, x, phase) {
    if (shape === 'wave') return (values[0] ?? 0) * Math.sin((values[1] ?? 1) * x * Math.PI * 2 + phase);
    return (values[0] ?? 0) * x * 10 + (values[1] ?? 0);
}
function validate(p) {
    if (!SHAPES.includes(p.shape)) return 'shape must be wave, line or bars';
    if (!Array.isArray(p.sliders) || p.sliders.length < 1 || p.sliders.length > 4) return 'sliders must be 1 to 4';
    if (!Array.isArray(p.target) || p.target.length !== p.sliders.length) return 'target needs one value per slider';
    if (p.shape === 'wave' && p.sliders.length < 2) return 'wave needs 2 sliders';
    for (const [i, d] of p.sliders.entries()){
        if (!isStrings([
            d.label
        ]) || !isNum(d.min) || !isNum(d.max) || !isNum(d.step) || !isNum(d.start)) return `slider ${i} is incomplete`;
        if (d.min >= d.max || d.step <= 0 || d.step > d.max - d.min) return `slider ${i} has a bad range`;
        if (d.start < d.min || d.start > d.max) return `slider ${i} starts outside its range`;
        const t = p.target[i];
        if (!isNum(t, d.min, d.max)) return `target ${i} is outside the slider`;
        if (Math.abs(snap(d, t) - t) > tolOf(p) + 1e-9) return `target ${i} is not reachable on the steps`;
    }
    if (matched(p, p.sliders.map((d)=>snap(d, d.start)))) return 'the sliders start on the target';
    return null;
}
function create(p) {
    const state = {
        values: p.sliders.map((d)=>snap(d, d.start))
    };
    return {
        state,
        get done () {
            return matched(p, state.values);
        },
        act (a) {
            const d = p.sliders[a.i];
            if (a.type !== 'set' || !d || !Number.isFinite(a.v)) return 'ignored';
            state.values[a.i] = snap(d, a.v);
            return 'ok';
        }
    };
}
function solve(p) {
    return p.sliders.map((d, i)=>({
            type: 'set',
            i,
            v: p.target[i] ?? d.start
        }));
}
const fmt = (v)=>String(Number(v.toFixed(2)));
const PLOT_H = 150;
function mount(host, p, ctx) {
    const n = p.sliders.length;
    return mountScene(host, PLOT_H + 14 + n * 38, p.caption ?? p.shape, ctx, (api)=>{
        const session = create(p);
        const shown = session.state.values.slice();
        let drag = -1;
        let hover = -1;
        const trackX = (w)=>[
                Math.min(130, w * 0.34),
                w - 34
            ];
        const rowY = (i)=>PLOT_H + 28 + i * 38;
        const knobX = (w, i)=>{
            const d = p.sliders[i];
            const [x0, x1] = trackX(w);
            return lerp(x0, x1, (session.state.values[i] - d.min) / (d.max - d.min));
        };
        const setFrom = (i, x)=>{
            const d = p.sliders[i];
            const [x0, x1] = trackX(api.stage.w);
            session.act({
                type: 'set',
                i,
                v: d.min + clamp((x - x0) / (x1 - x0), 0, 1) * (d.max - d.min)
            });
            if (session.done) api.win(api.stage.w / 2, PLOT_H / 2);
        };
        const yRange = ()=>{
            if (p.shape === 'wave') {
                const a = p.sliders[0].max;
                return [
                    -a,
                    a
                ];
            }
            let lo = 0;
            let hi = 0;
            for (const m of [
                0,
                1
            ]){
                const vs = p.sliders.map((d)=>m ? d.max : d.min);
                for (const x of [
                    0,
                    1
                ]){
                    const y = curveAt('line', vs, x, 0);
                    lo = Math.min(lo, y);
                    hi = Math.max(hi, y);
                }
            }
            return [
                lo,
                hi || 1
            ];
        };
        const plotCurve = (c, w, values, phase, color, width, dash)=>{
            const [lo, hi] = yRange();
            const left = 16;
            const right = w - 16;
            const toY = (v)=>PLOT_H - 14 - (v - lo) / (hi - lo) * (PLOT_H - 28);
            c.beginPath();
            for(let i = 0; i <= 80; i++){
                const x = i / 80;
                const y = toY(curveAt(p.shape, values, x, phase));
                if (i === 0) c.moveTo(left + x * (right - left), y);
                else c.lineTo(left + x * (right - left), y);
            }
            c.setLineDash(dash);
            c.strokeStyle = color;
            c.lineWidth = width;
            c.lineJoin = 'round';
            c.lineCap = 'round';
            c.stroke();
            c.setLineDash([]);
        };
        return {
            draw (c, w, _h, dt, t) {
                for(let i = 0; i < n; i++)shown[i] = lerp(shown[i], session.state.values[i], 1 - Math.pow(0.0005, dt));
                inkLine(c, 12, PLOT_H - 2, w - 12, PLOT_H - 2, {
                    seed: 3,
                    width: 1.4,
                    color: 'rgba(58,47,42,0.5)'
                });
                const phase = api.ctx.reduceMotion ? 0 : t * 2.2;
                if (p.shape === 'bars') {
                    const top = Math.max(...p.sliders.map((d)=>d.max));
                    const bw = Math.min(46, (w - 60) / n - 10);
                    for(let i = 0; i < n; i++){
                        const cx = 30 + (w - 60) * (i + 0.5) / n;
                        const hh = (v)=>(PLOT_H - 30) * v / top;
                        const tgt = hh(p.target[i]);
                        const cur = hh(shown[i]);
                        c.fillStyle = PALETTE.glass;
                        c.globalAlpha = 0.85;
                        c.fillRect(cx - bw / 2, PLOT_H - 4 - cur, bw, cur);
                        c.globalAlpha = 1;
                        c.strokeStyle = INK;
                        c.lineWidth = 2;
                        c.strokeRect(cx - bw / 2, PLOT_H - 4 - cur, bw, cur);
                        c.setLineDash([
                            5,
                            4
                        ]);
                        c.beginPath();
                        c.moveTo(cx - bw / 2 - 8, PLOT_H - 4 - tgt);
                        c.lineTo(cx + bw / 2 + 8, PLOT_H - 4 - tgt);
                        c.strokeStyle = PALETTE.red;
                        c.lineWidth = 2.4;
                        c.stroke();
                        c.setLineDash([]);
                    }
                } else {
                    plotCurve(c, w, p.target, phase, PALETTE.red, 2.6, [
                        7,
                        6
                    ]);
                    plotCurve(c, w, shown, phase, PALETTE.glass, 3.6, []);
                }
                if (p.caption) inkText(c, p.caption, 14, 14, {
                    size: 12,
                    align: 'left',
                    weight: 600,
                    color: 'rgba(58,47,42,0.75)'
                });
                const [x0, x1] = trackX(w);
                for(let i = 0; i < n; i++){
                    const d = p.sliders[i];
                    const y = rowY(i);
                    inkText(c, d.label, 14, y, {
                        size: 13,
                        align: 'left'
                    });
                    inkLine(c, x0, y, x1, y, {
                        seed: 40 + i,
                        width: 3,
                        color: INK
                    });
                    const kx = knobX(api.stage.w, i);
                    const near = Math.abs((session.state.values[i] ?? 0) - (p.target[i] ?? 0)) <= tolOf(p) + 1e-9;
                    inkCircle(c, kx, y, drag === i || hover === i ? 13 : 11, {
                        seed: 90 + i,
                        fill: near && api.won ? GOOD : PALETTE.yellow,
                        width: 2.2
                    });
                    inkText(c, fmt(session.state.values[i]), kx, y - 24, {
                        size: 12
                    });
                }
            },
            pointer: {
                down (x, y) {
                    for(let i = 0; i < n; i++){
                        if (Math.abs(y - rowY(i)) < 19 && x > 90) {
                            drag = i;
                            setFrom(i, x);
                            return true;
                        }
                    }
                    return false;
                },
                move (x, y, dragging) {
                    if (dragging && drag >= 0) setFrom(drag, x);
                    else hover = p.sliders.findIndex((_, i)=>Math.abs(y - rowY(i)) < 19 && x > 90);
                },
                up () {
                    drag = -1;
                }
            }
        };
    });
}
export const sliderMatch = {
    id: 'slider-match',
    validate,
    create,
    solve,
    mount
};
