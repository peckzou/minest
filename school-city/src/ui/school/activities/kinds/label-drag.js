import { isNum } from '../../../../school/activity.js';
import { clamp, inkCircle, inkLine, inkRect, PALETTE, rng, INK } from '../ink.js';
import { drawCaption, drawChip, estW } from '../controls.js';
import { mountScene } from '../scene.js';
import { dashedRing } from '../widgets.js';
export const LABEL_DIAGRAMS = [
    'plant-cell',
    'heart',
    'flower',
    'earth-layers',
    'water-cycle'
];
function validate(p) {
    if (!LABEL_DIAGRAMS.includes(p.diagram)) return 'unknown diagram';
    if (!Array.isArray(p.spots) || p.spots.length < 2 || p.spots.length > 6) return 'spots: 2 to 6';
    for (const s of p.spots){
        if (!s || typeof s.name !== 'string' || !s.name || !isNum(s.x, 0, 1) || !isNum(s.y, 0, 1)) return 'a spot needs a name and x, y in 0..1';
    }
    if (new Set(p.spots.map((s)=>s.name)).size !== p.spots.length) return 'spot names must differ';
    return null;
}
function create(p) {
    const state = {
        placed: p.spots.map(()=>false)
    };
    return {
        state,
        get done () {
            return state.placed.every(Boolean);
        },
        act (a) {
            const n = p.spots.length;
            if (a.type !== 'place' || !Number.isInteger(a.tag) || !Number.isInteger(a.spot) || a.tag < 0 || a.tag >= n || a.spot < 0 || a.spot >= n) return 'ignored';
            if (state.placed[a.tag] || state.placed[a.spot]) return 'ignored';
            if (a.tag !== a.spot) return 'miss';
            state.placed[a.spot] = true;
            return 'ok';
        }
    };
}
function solve(p) {
    return p.spots.map((_, i)=>({
            type: 'place',
            tag: i,
            spot: i
        }));
}
export function tagOrder(p) {
    const r = rng(p.spots.length * 31 + (p.spots[0]?.name.length ?? 1) * 7);
    const a = p.spots.map((_, i)=>i);
    for(let i = a.length - 1; i > 0; i--){
        const j = Math.floor(r() * (i + 1));
        [a[i], a[j]] = [
            a[j],
            a[i]
        ];
    }
    return a;
}
function ell(c, f, x, y, rx, ry, rot, fill, width = 2) {
    c.beginPath();
    c.ellipse(f.ox + x * f.s, f.oy + y * f.s, rx * f.s, ry * f.s, rot, 0, Math.PI * 2);
    c.fillStyle = fill;
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = width;
    c.stroke();
}
function drawPlantCell(c, f) {
    const X = (v)=>f.ox + v * f.s;
    const Y = (v)=>f.oy + v * f.s;
    inkRect(c, X(0.04), Y(0.1), 0.92 * f.s, 0.8 * f.s, {
        fill: PALETTE.leaf,
        width: 3.4,
        seed: 11
    });
    inkRect(c, X(0.1), Y(0.16), 0.8 * f.s, 0.68 * f.s, {
        fill: PALETTE.white,
        width: 1.8,
        seed: 15
    });
    ell(c, f, 0.68, 0.55, 0.19, 0.2, 0, 'rgba(123,150,207,0.55)');
    ell(c, f, 0.33, 0.4, 0.12, 0.12, 0, PALETTE.pink);
    inkCircle(c, X(0.33), Y(0.4), 0.04 * f.s, {
        fill: PALETTE.redDark,
        width: 1.6,
        seed: 4
    });
    const d = Math.sin(f.t * 0.9) * 0.015;
    ell(c, f, 0.5 + d, 0.8, 0.075, 0.04, 0.3, PALETTE.leafDark);
    ell(c, f, 0.2 - d, 0.72, 0.07, 0.04, -0.4, PALETTE.leafDark);
    ell(c, f, 0.48 - d, 0.24, 0.07, 0.04, 0.2, PALETTE.leafDark);
}
function drawHeart(c, f) {
    const X = (v)=>f.ox + v * f.s;
    const Y = (v)=>f.oy + v * f.s;
    const beat = 1 + 0.035 * Math.max(0, Math.sin(f.t * 5.2)) ** 2;
    c.save();
    c.translate(X(0.5), Y(0.55));
    c.scale(beat, beat);
    c.translate(-X(0.5), -Y(0.55));
    const path = ()=>{
        c.beginPath();
        c.moveTo(X(0.5), Y(0.25));
        c.bezierCurveTo(X(0.5), Y(0.08), X(0.92), Y(0.08), X(0.9), Y(0.42));
        c.bezierCurveTo(X(0.88), Y(0.66), X(0.6), Y(0.82), X(0.5), Y(0.95));
        c.bezierCurveTo(X(0.4), Y(0.82), X(0.12), Y(0.66), X(0.1), Y(0.42));
        c.bezierCurveTo(X(0.08), Y(0.08), X(0.5), Y(0.08), X(0.5), Y(0.25));
        c.closePath();
    };
    c.save();
    path();
    c.clip();
    c.fillStyle = 'rgba(123,150,207,0.65)';
    c.fillRect(0, 0, X(0.5), c.canvas.height);
    c.fillStyle = 'rgba(229,107,88,0.65)';
    c.fillRect(X(0.5), 0, c.canvas.width, c.canvas.height);
    c.restore();
    path();
    c.strokeStyle = INK;
    c.lineWidth = 3;
    c.lineJoin = 'round';
    c.stroke();
    inkLine(c, X(0.5), Y(0.22), X(0.5), Y(0.9), {
        width: 2,
        seed: 3
    });
    inkLine(c, X(0.14), Y(0.5), X(0.86), Y(0.5), {
        width: 2,
        seed: 4
    });
    c.restore();
    inkLine(c, X(0.5), Y(0.2), X(0.5), Y(0.02), {
        width: 6,
        color: PALETTE.redDark,
        seed: 7,
        wobble: 0.5
    });
    inkLine(c, X(0.3), Y(0.2), X(0.28), Y(0.02), {
        width: 6,
        color: PALETTE.glass,
        seed: 8,
        wobble: 0.5
    });
}
function drawFlower(c, f) {
    const X = (v)=>f.ox + v * f.s;
    const Y = (v)=>f.oy + v * f.s;
    const sway = Math.sin(f.t * 1.4) * 0.008;
    inkLine(c, X(0.5), Y(0.47), X(0.5 + sway), Y(0.86), {
        width: 6,
        color: PALETTE.leafDark,
        seed: 2,
        wobble: 0.5
    });
    ell(c, f, 0.67 + sway, 0.68, 0.14, 0.055, -0.5, PALETTE.leaf);
    for (const dx of [
        -0.07,
        0,
        0.07
    ])inkLine(c, X(0.5), Y(0.86), X(0.5 + dx * 2.2), Y(0.97), {
        width: 2,
        color: PALETTE.trunk,
        seed: 20 + dx * 100,
        wobble: 0.6
    });
    ell(c, f, 0.27, 0.3, 0.15, 0.1, -0.5, PALETTE.pink);
    ell(c, f, 0.73, 0.3, 0.15, 0.1, 0.5, PALETTE.pink);
    ell(c, f, 0.5, 0.45, 0.1, 0.035, 0, PALETTE.leaf, 1.6);
    inkLine(c, X(0.5), Y(0.45), X(0.5), Y(0.2), {
        width: 4,
        color: PALETTE.leafDark,
        seed: 5,
        wobble: 0.4
    });
    inkCircle(c, X(0.5), Y(0.18), 0.03 * f.s, {
        fill: PALETTE.red,
        width: 1.8,
        seed: 6
    });
    for (const dx of [
        -0.1,
        0.12
    ]){
        inkLine(c, X(0.5), Y(0.45), X(0.5 + dx), Y(0.2), {
            width: 2,
            seed: 30 + dx * 100,
            wobble: 0.4
        });
        inkCircle(c, X(0.5 + dx), Y(0.19), 0.025 * f.s, {
            fill: PALETTE.yellow,
            width: 1.6,
            seed: 31 + dx * 100
        });
    }
}
function drawEarth(c, f) {
    const cx = f.ox + 0.5 * f.s;
    const cy = f.oy + 0.5 * f.s;
    const ring = (r, fill, seed)=>inkCircle(c, cx, cy, r * f.s, {
            fill,
            width: 2.2,
            seed,
            wobble: 0.8
        });
    ring(0.46, PALETTE.dirtDark, 1);
    ring(0.4, PALETTE.brick, 2);
    ring(0.24, PALETTE.yellow, 3);
    ring(0.12, PALETTE.white, 4);
    for(let i = 0; i < 8; i++){
        const a = i / 8 * Math.PI * 2 + f.t * 0.5;
        inkCircle(c, cx + Math.cos(a) * 0.32 * f.s, cy + Math.sin(a) * 0.32 * f.s, 2.4, {
            fill: PALETTE.redDark,
            width: 1,
            seed: i
        });
    }
}
function drawWater(c, f) {
    const X = (v)=>f.ox + v * f.s;
    const Y = (v)=>f.oy + v * f.s;
    c.beginPath();
    c.moveTo(X(0.5), Y(0.95));
    c.lineTo(X(0.78), Y(0.42));
    c.lineTo(X(1), Y(0.95));
    c.closePath();
    c.fillStyle = PALETTE.rock;
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 2.4;
    c.stroke();
    inkLine(c, X(0.72), Y(0.55), X(0.84), Y(0.5), {
        width: 8,
        color: PALETTE.foam,
        seed: 3
    });
    inkLine(c, X(0.78), Y(0.55), X(0.66), Y(0.94), {
        width: 3.4,
        color: PALETTE.glass,
        seed: 5,
        wobble: 1.5
    });
    inkRect(c, X(0), Y(0.78), 0.5 * f.s, 0.2 * f.s, {
        fill: PALETTE.sea,
        width: 2.4,
        seed: 9
    });
    inkCircle(c, X(0.12), Y(0.12), 0.07 * f.s, {
        fill: PALETTE.yellow,
        width: 2.2,
        seed: 12
    });
    for(let i = 0; i < 3; i++){
        const k = (f.t * 0.35 + i / 3) % 1;
        inkCircle(c, X(0.12 + i * 0.07), Y(0.74 - k * 0.5), 3, {
            fill: PALETTE.glass,
            width: 1.2,
            seed: i
        });
    }
    const cx = X(0.5) + Math.sin(f.t * 0.6) * 5;
    for (const [dx, dy, r] of [
        [
            -0.07,
            0.02,
            0.07
        ],
        [
            0,
            -0.02,
            0.09
        ],
        [
            0.08,
            0.02,
            0.07
        ]
    ])inkCircle(c, cx + dx * f.s, Y(0.2 + dy), r * f.s, {
        fill: PALETTE.white,
        width: 2,
        seed: 40 + dx * 100
    });
    for(let i = 0; i < 4; i++){
        const k = (f.t * 0.9 + i / 4) % 1;
        inkLine(c, X(0.45 + i * 0.045), Y(0.3 + k * 0.4), X(0.45 + i * 0.045), Y(0.34 + k * 0.4), {
            width: 2,
            color: PALETTE.glass,
            seed: i,
            wobble: 0.2
        });
    }
}
const DRAW = {
    'plant-cell': drawPlantCell,
    heart: drawHeart,
    flower: drawFlower,
    'earth-layers': drawEarth,
    'water-cycle': drawWater
};
const H = 300;
function mount(host, p, ctx) {
    return mountScene(host, H, p.caption ?? '把名字贴到对的地方', ctx, (api)=>{
        const session = create(p);
        const order = tagOrder(p);
        const cur = order.map(()=>({
                x: -999,
                y: -999
            }));
        const widths = order.map((i)=>Math.max(58, Math.round(estW(p.spots[i].name, 14)) + 20));
        let held = -1;
        let ptr = {
            x: 0,
            y: 0
        };
        const layout = (w)=>{
            const rows = [
                []
            ];
            let used = 0;
            order.forEach((_, k)=>{
                const cw = widths[k] + 8;
                if (used + cw > w - 12 && rows[rows.length - 1].length) {
                    rows.push([]);
                    used = 0;
                }
                rows[rows.length - 1].push(k);
                used += cw;
            });
            const trayTop = H - rows.length * 34 - 6;
            const homes = order.map(()=>({
                    x: 0,
                    y: 0
                }));
            rows.forEach((row, r)=>{
                const total = row.reduce((s, k)=>s + widths[k] + 8, 0) - 8;
                let x = (w - total) / 2;
                for (const k of row){
                    homes[k] = {
                        x: x + widths[k] / 2,
                        y: trayTop + r * 34 + 17
                    };
                    x += widths[k] + 8;
                }
            });
            return {
                homes,
                trayTop
            };
        };
        const frame = (w, top, trayTop, t)=>{
            const s = clamp(Math.min(w - 20, trayTop - top - 4), 120, 240);
            return {
                ox: (w - s) / 2,
                oy: top + (trayTop - top - s) / 2,
                s,
                t
            };
        };
        const spotAt = (f, i)=>({
                x: f.ox + p.spots[i].x * f.s,
                y: f.oy + p.spots[i].y * f.s
            });
        let geo = {
            f: {
                ox: 0,
                oy: 0,
                s: 1,
                t: 0
            },
            homes: []
        };
        return {
            draw (c, w, _h, dt, t) {
                const top = drawCaption(c, p.caption ?? '把名字贴到对的地方', w);
                const lay = layout(w);
                const f = frame(w, top, lay.trayTop - 6, t);
                geo = {
                    f,
                    homes: lay.homes
                };
                DRAW[p.diagram](c, f);
                p.spots.forEach((s, i)=>{
                    if (!session.state.placed[i]) dashedRing(c, f.ox + s.x * f.s, f.oy + s.y * f.s, 14 + Math.sin(t * 4 + i) * 1.5, t, held >= 0 ? PALETTE.red : INK);
                });
                order.forEach((si, k)=>{
                    const placed = session.state.placed[si];
                    let tx = lay.homes[k].x;
                    let ty = lay.homes[k].y;
                    if (placed) {
                        const sp = spotAt(f, si);
                        tx = sp.x;
                        ty = sp.y;
                    }
                    if (held === k) {
                        tx = ptr.x;
                        ty = ptr.y - 22;
                    }
                    const q = cur[k];
                    if (q.x < -900) {
                        q.x = tx;
                        q.y = ty;
                    }
                    const a = 1 - Math.pow(0.0002, dt);
                    q.x += (tx - q.x) * a;
                    q.y += (ty - q.y) * a;
                });
                order.forEach((si, k)=>{
                    if (held === k) return;
                    const placed = session.state.placed[si];
                    const q = cur[k];
                    drawChip(c, q.x, q.y, widths[k], p.spots[si].name, {
                        good: placed,
                        size: placed ? 12 : 14,
                        h: placed ? 22 : 28,
                        fill: placed ? '#eaf6dc' : PALETTE.white
                    });
                });
                if (held >= 0) {
                    const q = cur[held];
                    drawChip(c, q.x, q.y, widths[held], p.spots[order[held]].name, {
                        lift: true,
                        fill: PALETTE.yellow
                    });
                }
            },
            pointer: {
                down (x, y) {
                    for(let k = order.length - 1; k >= 0; k--){
                        if (session.state.placed[order[k]]) continue;
                        const q = cur[k];
                        if (Math.abs(x - q.x) <= widths[k] / 2 + 4 && Math.abs(y - q.y) <= 20) {
                            held = k;
                            ptr = {
                                x,
                                y
                            };
                            return true;
                        }
                    }
                    return false;
                },
                move (x, y, dragging) {
                    if (dragging && held >= 0) ptr = {
                        x,
                        y
                    };
                },
                up (x, y) {
                    if (held < 0) return;
                    const tag = order[held];
                    let best = -1;
                    let bd = 34;
                    p.spots.forEach((_, i)=>{
                        const sp = spotAt(geo.f, i);
                        const d = Math.hypot(sp.x - x, sp.y - (y - 22));
                        if (d < bd && !session.state.placed[i]) {
                            bd = d;
                            best = i;
                        }
                    });
                    held = -1;
                    if (best < 0) return;
                    const r = session.act({
                        type: 'place',
                        tag,
                        spot: best
                    });
                    if (r === 'miss') {
                        api.miss();
                    } else if (r === 'ok' && session.done) {
                        const sp = spotAt(geo.f, best);
                        api.win(sp.x, sp.y);
                    }
                }
            }
        };
    });
}
export const labelDrag = {
    id: 'label-drag',
    validate,
    create,
    solve,
    mount
};
