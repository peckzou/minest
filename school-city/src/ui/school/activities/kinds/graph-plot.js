import { isNum } from '../../../../school/activity.js';
import { clamp, GOOD, inkCircle, inkLine, inkText, INK, PALETTE } from '../ink.js';
import { mountScene } from '../scene.js';
import { Spring } from '../widgets.js';
import { L } from '../../../../school/i18n-en.js';
const near = (a, b)=>Math.abs(a - b) < 1e-9;
export function lineOf(h) {
    const [p, q] = h;
    if (p[0] === q[0]) return null;
    const m = (q[1] - p[1]) / (q[0] - p[0]);
    return {
        m,
        b: p[1] - m * p[0]
    };
}
export function parabolaOf(h) {
    const [v, w] = h;
    if (v[0] === w[0]) return null;
    return {
        a: (w[1] - v[1]) / (w[0] - v[0]) ** 2,
        h: v[0],
        k: v[1]
    };
}
function reached(p, h) {
    if (p.mode === 'line') {
        const l = lineOf(h);
        return !!l && near(l.m, p.target?.m ?? NaN) && near(l.b, p.target?.b ?? NaN);
    }
    if (p.mode === 'parabola') {
        const q = parabolaOf(h);
        return !!q && near(q.h, p.target?.h ?? NaN) && near(q.k, p.target?.k ?? NaN) && near(q.a, p.target?.a ?? NaN);
    }
    const [a, b] = h;
    if (a[0] === b[0]) return false;
    return (p.points ?? []).every(([x, y])=>(b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]) === 0);
}
const inRange = (p, pt)=>pt.every((v)=>Number.isInteger(v) && Math.abs(v) <= p.range);
function validate(p) {
    if (![
        'line',
        'points',
        'parabola'
    ].includes(p.mode)) return 'unknown mode';
    if (!isNum(p.range, 3, 6) || !Number.isInteger(p.range)) return 'range must be 3 to 6';
    if (!Array.isArray(p.start) || p.start.length !== 2 || !p.start.every((s)=>Array.isArray(s) && inRange(p, s))) return 'start must be two grid points in range';
    if (p.mode === 'points' && (!Array.isArray(p.points) || p.points.length < 2 || p.points.length > 4 || !p.points.every((s)=>inRange(p, s)))) return 'points must be 2 to 4 grid points';
    if (p.mode === 'line' && !(isNum(p.target?.m) && isNum(p.target?.b))) return 'line needs target m and b';
    if (p.mode === 'parabola' && !(isNum(p.target?.a) && isNum(p.target?.h) && isNum(p.target?.k))) return 'parabola needs target a, h and k';
    if (reached(p, p.start)) return 'it starts on the target';
    return solve(p).length ? null : 'no handles reach the target';
}
function create(p) {
    const state = {
        handles: [
            [
                ...p.start[0]
            ],
            [
                ...p.start[1]
            ]
        ]
    };
    return {
        state,
        get done () {
            return reached(p, state.handles);
        },
        act (a) {
            if (a.i !== 0 && a.i !== 1 || !inRange(p, [
                a.x,
                a.y
            ])) return 'ignored';
            state.handles[a.i] = [
                a.x,
                a.y
            ];
            return 'ok';
        }
    };
}
function solve(p) {
    const R = p.range;
    const pts = [];
    for(let x = -R; x <= R; x++)for(let y = -R; y <= R; y++)pts.push([
        x,
        y
    ]);
    let best = null;
    let cost = Infinity;
    for (const a of pts){
        for (const b of pts){
            if (!reached(p, [
                a,
                b
            ])) continue;
            const moves = (a[0] !== p.start[0][0] || a[1] !== p.start[0][1] ? 1 : 0) + (b[0] !== p.start[1][0] || b[1] !== p.start[1][1] ? 1 : 0);
            const dist = Math.abs(a[0] - p.start[0][0]) + Math.abs(a[1] - p.start[0][1]) + Math.abs(b[0] - p.start[1][0]) + Math.abs(b[1] - p.start[1][1]);
            const c = moves * 1000 + dist;
            if (c < cost) {
                cost = c;
                best = [
                    a,
                    b
                ];
            }
        }
    }
    if (!best) return [];
    const out = [];
    best.forEach((pt, i)=>{
        if (pt[0] !== p.start[i][0] || pt[1] !== p.start[i][1]) out.push({
            type: 'move',
            i,
            x: pt[0],
            y: pt[1]
        });
    });
    return out;
}
const num = (v)=>String(Number(v.toFixed(2)));
export function equationText(p, h) {
    if (p.mode === 'parabola') {
        const q = parabolaOf(h);
        if (!q) return '把两点分开';
        const hh = q.h === 0 ? 'x' : q.h > 0 ? `(x - ${q.h})` : `(x + ${-q.h})`;
        const kk = q.k === 0 ? '' : q.k > 0 ? ` + ${q.k}` : ` - ${-q.k}`;
        const aa = q.a === 1 ? '' : q.a === -1 ? '-' : num(q.a);
        return `y = ${aa}${hh}²${kk}`;
    }
    const l = lineOf(h);
    if (!l) return L('竖线：x = ' + h[0][0], 'Vertical line: x = ' + h[0][0]);
    if (l.m === 0) return `y = ${num(l.b)}`;
    const mm = l.m === 1 ? 'x' : l.m === -1 ? '-x' : `${num(l.m)}x`;
    const bb = l.b === 0 ? '' : l.b > 0 ? ` + ${num(l.b)}` : ` - ${num(-l.b)}`;
    return `y = ${mm}${bb}`;
}
function mount(host, p, ctx) {
    const R = p.range;
    const cell = (w)=>Math.floor(Math.min(22, (w - 24) / (2 * R)));
    const H = 2 * R * 22 + 50;
    return mountScene(host, H, p.caption ?? '坐标系', ctx, (api)=>{
        const session = create(p);
        const sx = [
            new Spring(p.start[0][0]),
            new Spring(p.start[1][0])
        ];
        const sy = [
            new Spring(p.start[0][1]),
            new Spring(p.start[1][1])
        ];
        let drag = -1;
        let hover = -1;
        const geo = ()=>{
            const cs = cell(api.stage.w);
            return {
                ox: api.stage.w / 2,
                oy: 34 + R * 22,
                cs
            };
        };
        const toGrid = (x, y)=>{
            const g = geo();
            return [
                clamp(Math.round((x - g.ox) / g.cs), -R, R),
                clamp(Math.round((g.oy - y) / g.cs), -R, R)
            ];
        };
        const hitHandle = (x, y)=>{
            const g = geo();
            let best = -1;
            let bd = 22;
            session.state.handles.forEach((h, i)=>{
                const d = Math.hypot(x - (g.ox + sx[i].v * g.cs), y - (g.oy - sy[i].v * g.cs));
                if (d < bd) {
                    bd = d;
                    best = i;
                }
            });
            return best;
        };
        const curveY = (x)=>{
            const hs = session.state.handles;
            if (p.mode === 'parabola') {
                const q = parabolaOf(hs);
                return q ? q.a * (x - q.h) ** 2 + q.k : null;
            }
            const l = lineOf(hs);
            return l ? l.m * x + l.b : null;
        };
        let ball = 0;
        return {
            draw (c, w, _h, dt, t) {
                const g = geo();
                const hs = session.state.handles;
                for(let i = 0; i < 2; i++){
                    sx[i].step(hs[i][0], dt, 260, 20);
                    sy[i].step(hs[i][1], dt, 260, 20);
                }
                const left = g.ox - R * g.cs;
                const top = g.oy - R * g.cs;
                c.fillStyle = 'rgba(255,255,255,0.55)';
                c.fillRect(left, top, 2 * R * g.cs, 2 * R * g.cs);
                for(let i = -R; i <= R; i++){
                    c.strokeStyle = i === 0 ? INK : 'rgba(58,47,42,0.16)';
                    c.lineWidth = i === 0 ? 2 : 1;
                    c.beginPath();
                    c.moveTo(g.ox + i * g.cs, top);
                    c.lineTo(g.ox + i * g.cs, top + 2 * R * g.cs);
                    c.moveTo(left, g.oy - i * g.cs);
                    c.lineTo(left + 2 * R * g.cs, g.oy - i * g.cs);
                    c.stroke();
                    if (i !== 0 && i % 2 === 0) {
                        inkText(c, String(i), g.ox + i * g.cs, g.oy + 9, {
                            size: 10,
                            color: 'rgba(58,47,42,0.6)'
                        });
                        inkText(c, String(i), g.ox - 9, g.oy - i * g.cs, {
                            size: 10,
                            color: 'rgba(58,47,42,0.6)'
                        });
                    }
                }
                const ok = session.done;
                for (const [i, pt] of (p.mode === 'points' ? p.points ?? [] : []).entries()){
                    const [a, b] = hs;
                    const on = a[0] !== b[0] && (b[0] - a[0]) * (pt[1] - a[1]) - (b[1] - a[1]) * (pt[0] - a[0]) === 0;
                    const x = g.ox + pt[0] * g.cs;
                    const y = g.oy - pt[1] * g.cs;
                    const s = 7 + (on ? 2 + Math.sin(t * 6 + i) * 1.2 : 0);
                    c.fillStyle = on ? PALETTE.yellow : PALETTE.white;
                    c.beginPath();
                    for(let k = 0; k < 10; k++){
                        const an = -Math.PI / 2 + k * Math.PI / 5;
                        const rr = k % 2 ? s * 0.45 : s;
                        c.lineTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr);
                    }
                    c.closePath();
                    c.fill();
                    c.strokeStyle = INK;
                    c.lineWidth = 1.8;
                    c.stroke();
                }
                c.save();
                c.beginPath();
                c.rect(left, top, 2 * R * g.cs, 2 * R * g.cs);
                c.clip();
                const l = p.mode === 'parabola' ? null : lineOf(hs);
                c.strokeStyle = ok ? GOOD : PALETTE.glass;
                c.lineWidth = 3.4;
                c.lineCap = 'round';
                c.lineJoin = 'round';
                c.beginPath();
                if (p.mode !== 'parabola' && !l) {
                    c.moveTo(g.ox + hs[0][0] * g.cs, top);
                    c.lineTo(g.ox + hs[0][0] * g.cs, top + 2 * R * g.cs);
                } else {
                    for(let i = 0; i <= 120; i++){
                        const x = -R + i / 120 * 2 * R;
                        const y = curveY(x);
                        if (y === null) break;
                        if (i === 0) c.moveTo(g.ox + x * g.cs, g.oy - y * g.cs);
                        else c.lineTo(g.ox + x * g.cs, g.oy - y * g.cs);
                    }
                }
                c.stroke();
                const yy = curveY(0);
                if (yy !== null && !(p.mode !== 'parabola' && !l)) {
                    ball += dt * (api.ctx.reduceMotion ? 0 : 0.5);
                    const bx = -R + (Math.sin(ball) + 1) / 2 * 2 * R;
                    const by = curveY(bx);
                    inkCircle(c, g.ox + bx * g.cs, g.oy - by * g.cs - 5, 5, {
                        seed: 5,
                        fill: PALETTE.red,
                        width: 1.6
                    });
                }
                c.restore();
                hs.forEach((h, i)=>{
                    const x = g.ox + sx[i].v * g.cs;
                    const y = g.oy - sy[i].v * g.cs;
                    if (drag === i) {
                        c.strokeStyle = 'rgba(58,47,42,0.35)';
                        c.setLineDash([
                            3,
                            4
                        ]);
                        c.beginPath();
                        c.moveTo(x, g.oy);
                        c.lineTo(x, y);
                        c.lineTo(g.ox, y);
                        c.stroke();
                        c.setLineDash([]);
                    }
                    const r = drag === i || hover === i ? 10 : 8 + Math.sin(t * 3 + i) * 0.8;
                    inkCircle(c, x, y, r, {
                        seed: 11 + i,
                        fill: i === 0 ? PALETTE.yellow : PALETTE.pink,
                        width: 2.2
                    });
                    inkText(c, `(${h[0]}, ${h[1]})`, x + (x > g.ox + R * g.cs - 40 ? -26 : 26), y - 14, {
                        size: 11
                    });
                });
                inkText(c, equationText(p, hs), w / 2, 14, {
                    size: 16,
                    color: ok ? GOOD : INK
                });
            },
            pointer: {
                down (x, y) {
                    const i = hitHandle(x, y);
                    if (i < 0) return false;
                    drag = i;
                    return true;
                },
                move (x, y, dragging) {
                    if (dragging && drag >= 0) {
                        const [gx, gy] = toGrid(x, y);
                        session.act({
                            type: 'move',
                            i: drag,
                            x: gx,
                            y: gy
                        });
                    } else hover = hitHandle(x, y);
                },
                up () {
                    drag = -1;
                    if (session.done) api.win(api.stage.w / 2, geo().oy);
                }
            }
        };
    });
}
export const graphPlot = {
    id: 'graph-plot',
    validate,
    create,
    solve,
    mount
};
