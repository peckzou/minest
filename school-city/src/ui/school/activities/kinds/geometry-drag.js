import { isNum } from '../../../../school/activity.js';
import { clamp, GOOD, inkCircle, inkLine, inkText, INK, PALETTE } from '../ink.js';
import { mountScene } from '../scene.js';
import { Spring } from '../widgets.js';
import { L } from '../../../../school/i18n-en.js';
const d2 = (a, b)=>(a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
const cross = (t)=>(t[1][0] - t[0][0]) * (t[2][1] - t[0][1]) - (t[1][1] - t[0][1]) * (t[2][0] - t[0][0]);
export function angleAt(t, i) {
    const a = t[i];
    const b = t[(i + 1) % 3];
    const c = t[(i + 2) % 3];
    const u = [
        b[0] - a[0],
        b[1] - a[1]
    ];
    const v = [
        c[0] - a[0],
        c[1] - a[1]
    ];
    const cos = (u[0] * v[0] + u[1] * v[1]) / (Math.hypot(u[0], u[1]) * Math.hypot(v[0], v[1]));
    return Math.acos(clamp(cos, -1, 1)) * 180 / Math.PI;
}
function holds(g, t) {
    const s = [
        d2(t[0], t[1]),
        d2(t[1], t[2]),
        d2(t[2], t[0])
    ];
    if (g.type === 'right') return [
        0,
        1,
        2
    ].some((i)=>Math.abs(angleAt(t, i) - 90) < 1e-6);
    if (g.type === 'isosceles') return s[0] === s[1] || s[1] === s[2] || s[0] === s[2];
    if (g.type === 'area') return Math.abs(cross(t)) === 2 * g.n;
    if (g.type === 'sides') {
        const a = [
            ...s
        ].sort((x, y)=>x - y);
        const b = [
            ...g.sq
        ].sort((x, y)=>x - y);
        return a.every((v, i)=>v === b[i]);
    }
    return Math.abs(angleAt(t, g.vertex) - g.deg) <= 0.5;
}
const reached = (p, t)=>cross(t) !== 0 && p.goals.every((g)=>holds(g, t));
function validate(p) {
    if (!isNum(p.cols, 4, 12) || !isNum(p.rows, 3, 7) || !Number.isInteger(p.cols) || !Number.isInteger(p.rows)) return 'the grid is 4 to 12 by 3 to 7';
    const inGrid = (q)=>Array.isArray(q) && Number.isInteger(q[0]) && Number.isInteger(q[1]) && q[0] >= 0 && q[0] <= p.cols && q[1] >= 0 && q[1] <= p.rows;
    if (!Array.isArray(p.start) || p.start.length !== 3 || !p.start.every(inGrid)) return 'start must be three grid points';
    if (!Array.isArray(p.goals) || p.goals.length < 1) return 'goals are empty';
    for (const g of p.goals){
        if (![
            'right',
            'isosceles',
            'area',
            'sides',
            'angle'
        ].includes(g.type)) return 'unknown goal';
        if (g.type === 'area' && !isNum(g.n, 1, 60)) return 'area needs n';
        if (g.type === 'sides' && !(Array.isArray(g.sq) && g.sq.length === 3 && g.sq.every((v)=>isNum(v, 1, 400)))) return 'sides needs three squares';
        if (g.type === 'angle' && !(isNum(g.deg, 5, 175) && [
            0,
            1,
            2
        ].includes(g.vertex))) return 'angle needs vertex and deg';
    }
    if (cross(p.start) !== 0 && reached(p, p.start)) return 'it starts on the goal';
    return solve(p).length ? null : 'no triangle on the grid meets the goals';
}
function create(p) {
    const state = {
        tri: [
            [
                ...p.start[0]
            ],
            [
                ...p.start[1]
            ],
            [
                ...p.start[2]
            ]
        ]
    };
    return {
        state,
        get done () {
            return reached(p, state.tri);
        },
        act (a) {
            if (![
                0,
                1,
                2
            ].includes(a.i) || (p.fixed ?? []).includes(a.i)) return 'ignored';
            if (!Number.isInteger(a.x) || !Number.isInteger(a.y) || a.x < 0 || a.x > p.cols || a.y < 0 || a.y > p.rows) return 'ignored';
            state.tri[a.i] = [
                a.x,
                a.y
            ];
            return 'ok';
        }
    };
}
function solve(p) {
    const pts = [];
    for(let x = 0; x <= p.cols; x++)for(let y = 0; y <= p.rows; y++)pts.push([
        x,
        y
    ]);
    const fixed = p.fixed ?? [];
    const opts = (i)=>fixed.includes(i) ? [
            p.start[i]
        ] : pts;
    let best = null;
    let cost = Infinity;
    for (const a of opts(0)){
        for (const b of opts(1)){
            for (const c of opts(2)){
                const t = [
                    a,
                    b,
                    c
                ];
                if (!reached(p, t)) continue;
                let k = 0;
                t.forEach((q, i)=>{
                    if (q[0] !== p.start[i][0] || q[1] !== p.start[i][1]) k += 1000 + Math.abs(q[0] - p.start[i][0]) + Math.abs(q[1] - p.start[i][1]);
                });
                if (k < cost) {
                    cost = k;
                    best = t;
                }
            }
        }
    }
    if (!best) return [];
    const out = [];
    best.forEach((q, i)=>{
        if (q[0] !== p.start[i][0] || q[1] !== p.start[i][1]) out.push({
            type: 'move',
            i,
            x: q[0],
            y: q[1]
        });
    });
    return out;
}
const len = (sq)=>Number.isInteger(Math.sqrt(sq)) ? String(Math.sqrt(sq)) : `√${sq}`;
const NAMES = [
    'A',
    'B',
    'C'
];
function mount(host, p, ctx) {
    const cs0 = 34;
    const H = p.rows * cs0 + 70;
    return mountScene(host, H, p.caption, ctx, (api)=>{
        const session = create(p);
        const sx = p.start.map((q)=>new Spring(q[0]));
        const sy = p.start.map((q)=>new Spring(q[1]));
        let drag = -1;
        let hover = -1;
        const geo = ()=>{
            const cs = Math.floor(Math.min(cs0, (api.stage.w - 24) / p.cols));
            return {
                x0: (api.stage.w - p.cols * cs) / 2,
                y0: 34,
                cs
            };
        };
        const hit = (x, y)=>{
            const g = geo();
            let best = -1;
            let bd = 24;
            session.state.tri.forEach((_, i)=>{
                const d = Math.hypot(x - (g.x0 + sx[i].v * g.cs), y - (g.y0 + sy[i].v * g.cs));
                if (d < bd && !(p.fixed ?? []).includes(i)) {
                    bd = d;
                    best = i;
                }
            });
            return best;
        };
        return {
            draw (c, w, _h, dt, t) {
                const g = geo();
                const tri = session.state.tri;
                tri.forEach((q, i)=>{
                    sx[i].step(q[0], dt, 260, 20);
                    sy[i].step(q[1], dt, 260, 20);
                });
                const ok = session.done;
                inkText(c, p.caption, w / 2, 14, {
                    size: 14,
                    color: ok ? GOOD : INK
                });
                for(let i = 0; i <= p.cols; i++){
                    for(let j = 0; j <= p.rows; j++){
                        c.fillStyle = 'rgba(58,47,42,0.28)';
                        c.beginPath();
                        c.arc(g.x0 + i * g.cs, g.y0 + j * g.cs, 1.8, 0, Math.PI * 2);
                        c.fill();
                    }
                }
                const P = tri.map((_, i)=>[
                        g.x0 + sx[i].v * g.cs,
                        g.y0 + sy[i].v * g.cs
                    ]);
                c.beginPath();
                c.moveTo(P[0][0], P[0][1]);
                c.lineTo(P[1][0], P[1][1]);
                c.lineTo(P[2][0], P[2][1]);
                c.closePath();
                c.fillStyle = ok ? 'rgba(127,196,106,0.5)' : 'rgba(150,200,230,0.4)';
                c.fill();
                c.save();
                c.setLineDash(ok ? [] : [
                    9,
                    5
                ]);
                c.lineDashOffset = -t * 14;
                c.strokeStyle = ok ? GOOD : INK;
                c.lineWidth = 2.8;
                c.lineJoin = 'round';
                c.stroke();
                c.restore();
                for(let i = 0; i < 3; i++){
                    const a = P[i];
                    const b = P[(i + 1) % 3];
                    const d = P[(i + 2) % 3];
                    const ang = angleAt(tri, i);
                    if (cross(tri) !== 0) {
                        const a1 = Math.atan2(b[1] - a[1], b[0] - a[0]);
                        const a2 = Math.atan2(d[1] - a[1], d[0] - a[0]);
                        let diff = a2 - a1;
                        while(diff > Math.PI)diff -= Math.PI * 2;
                        while(diff < -Math.PI)diff += Math.PI * 2;
                        const r = 15;
                        if (Math.abs(ang - 90) < 1e-6) {
                            const ux = Math.cos(a1);
                            const uy = Math.sin(a1);
                            const vx = Math.cos(a2);
                            const vy = Math.sin(a2);
                            c.beginPath();
                            c.moveTo(a[0] + ux * 12, a[1] + uy * 12);
                            c.lineTo(a[0] + (ux + vx) * 12, a[1] + (uy + vy) * 12);
                            c.lineTo(a[0] + vx * 12, a[1] + vy * 12);
                            c.strokeStyle = PALETTE.red;
                            c.lineWidth = 2;
                            c.stroke();
                        } else {
                            c.beginPath();
                            c.arc(a[0], a[1], r, a1, a1 + diff, diff < 0);
                            c.strokeStyle = PALETTE.red;
                            c.lineWidth = 2;
                            c.stroke();
                        }
                        const mid = a1 + diff / 2;
                        inkText(c, `${Math.round(ang)}°`, a[0] + Math.cos(mid) * 31, a[1] + Math.sin(mid) * 31, {
                            size: 11,
                            color: PALETTE.red
                        });
                    }
                    const mx = (a[0] + b[0]) / 2;
                    const my = (a[1] + b[1]) / 2;
                    const cx = (P[0][0] + P[1][0] + P[2][0]) / 3;
                    const cy = (P[0][1] + P[1][1] + P[2][1]) / 3;
                    const nx = mx - cx;
                    const ny = my - cy;
                    const nl = Math.hypot(nx, ny) || 1;
                    inkText(c, len(d2(tri[i], tri[(i + 1) % 3])), mx + nx / nl * 13, my + ny / nl * 13, {
                        size: 12
                    });
                }
                inkText(c, L(`面积 ${Math.abs(cross(tri)) / 2}`, `Area ${Math.abs(cross(tri)) / 2}`), w / 2, H - 14, {
                    size: 13,
                    color: 'rgba(58,47,42,0.75)'
                });
                for(let i = 0; i < 3; i++){
                    const pinned = (p.fixed ?? []).includes(i);
                    const r = pinned ? 7 : drag === i || hover === i ? 11 : 9 + Math.sin(t * 3 + i * 2) * 0.8;
                    inkCircle(c, P[i][0], P[i][1], r, {
                        seed: 40 + i,
                        fill: pinned ? INK : PALETTE.yellow,
                        width: 2.2
                    });
                    inkText(c, NAMES[i], P[i][0], P[i][1] - 19, {
                        size: 13
                    });
                    if (pinned) inkLine(c, P[i][0] - 5, P[i][1] + 12, P[i][0] + 5, P[i][1] + 12, {
                        seed: i,
                        width: 2
                    });
                }
            },
            pointer: {
                down (x, y) {
                    const i = hit(x, y);
                    if (i < 0) return false;
                    drag = i;
                    return true;
                },
                move (x, y, dragging) {
                    const g = geo();
                    if (dragging && drag >= 0) {
                        session.act({
                            type: 'move',
                            i: drag,
                            x: clamp(Math.round((x - g.x0) / g.cs), 0, p.cols),
                            y: clamp(Math.round((y - g.y0) / g.cs), 0, p.rows)
                        });
                    } else hover = hit(x, y);
                },
                up () {
                    drag = -1;
                    if (session.done) api.win(api.stage.w / 2, geo().y0 + p.rows * geo().cs / 2);
                }
            }
        };
    });
}
export const geometryDrag = {
    id: 'geometry-drag',
    validate,
    create,
    solve,
    mount
};
