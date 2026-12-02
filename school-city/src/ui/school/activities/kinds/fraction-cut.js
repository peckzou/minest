import { isNum } from '../../../../school/activity.js';
import { clamp, GOOD, inkCircle, inkLine, inkText, INK, PALETTE, rng } from '../ink.js';
import { mountScene } from '../scene.js';
import { Spring } from '../widgets.js';
import { L } from '../../../../school/i18n-en.js';
const need = (p)=>p.shape === 'pizza' ? p.parts : p.parts - 1;
export function piecesOf(p, cuts) {
    const out = [];
    if (p.shape === 'bar') {
        const edges = [
            0,
            ...cuts,
            p.grid
        ];
        for(let i = 0; i < edges.length - 1; i++)out.push([
            edges[i],
            edges[i + 1]
        ]);
    } else if (cuts.length >= 2) {
        for(let i = 0; i < cuts.length; i++)out.push([
            cuts[i],
            i + 1 < cuts.length ? cuts[i + 1] : cuts[0] + p.grid
        ]);
    }
    return out;
}
export function equalCuts(p, cuts) {
    if (cuts.length !== need(p)) return false;
    const size = p.grid / p.parts;
    return piecesOf(p, cuts).every(([a, b])=>b - a === size);
}
function validate(p) {
    if (p.shape !== 'pizza' && p.shape !== 'bar') return 'shape must be pizza or bar';
    if (!isNum(p.parts, 2, 12) || !Number.isInteger(p.parts)) return 'parts must be a whole number from 2 to 12';
    if (!isNum(p.grid, 4, 48) || !Number.isInteger(p.grid) || p.grid % p.parts !== 0) return 'grid must be a multiple of parts, at most 48';
    if (!isNum(p.shade, 0, p.parts - 1) || !Number.isInteger(p.shade)) return 'shade must be fewer than the parts';
    return null;
}
function create(p) {
    const state = {
        cuts: [],
        shaded: []
    };
    return {
        state,
        get done () {
            return equalCuts(p, state.cuts) && state.shaded.length === p.shade;
        },
        act (a) {
            if (a.type === 'cut') {
                const lo = p.shape === 'bar' ? 1 : 0;
                const hi = p.shape === 'bar' ? p.grid - 1 : p.grid - 1;
                if (!Number.isInteger(a.at) || a.at < lo || a.at > hi || state.cuts.includes(a.at)) return 'ignored';
                if (state.cuts.length >= need(p)) return 'miss';
                state.cuts.push(a.at);
                state.cuts.sort((x, y)=>x - y);
                state.shaded = [];
                return 'ok';
            }
            if (a.type === 'uncut') {
                const i = state.cuts.indexOf(a.at);
                if (i < 0) return 'ignored';
                state.cuts.splice(i, 1);
                state.shaded = [];
                return 'ok';
            }
            if (a.type === 'shade') {
                if (!equalCuts(p, state.cuts) || a.piece < 0 || a.piece >= p.parts) return 'ignored';
                const i = state.shaded.indexOf(a.piece);
                if (i >= 0) state.shaded.splice(i, 1);
                else state.shaded.push(a.piece);
                return 'ok';
            }
            return 'ignored';
        }
    };
}
function solve(p) {
    const size = p.grid / p.parts;
    const out = [];
    for(let i = p.shape === 'bar' ? 1 : 0; i < p.parts; i++)out.push({
        type: 'cut',
        at: i * size
    });
    for(let i = 0; i < p.shade; i++)out.push({
        type: 'shade',
        piece: i
    });
    return out;
}
const H = 274;
function mount(host, p, ctx) {
    return mountScene(host, H, p.caption ?? '均分', ctx, (api)=>{
        const session = create(p);
        const open = new Spring(0);
        let ghost = -1;
        let dragging = false;
        let hover = -1;
        const pizza = p.shape === 'pizza';
        const geo = ()=>{
            const w = api.stage.w;
            const r = Math.min(100, w * 0.3);
            const bw = Math.min(360, w - 60);
            return {
                cx: w / 2,
                cy: 128,
                r,
                x0: (w - bw) / 2,
                x1: (w + bw) / 2,
                y0: 78,
                y1: 156
            };
        };
        const ang = (g)=>-Math.PI / 2 + g / p.grid * Math.PI * 2;
        const gridAt = (x, y)=>{
            const q = geo();
            if (pizza) {
                let a = Math.atan2(y - q.cy, x - q.cx) + Math.PI / 2;
                a = (a % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
                return Math.round(a / (Math.PI * 2) * p.grid) % p.grid;
            }
            return clamp(Math.round((x - q.x0) / (q.x1 - q.x0) * p.grid), 1, p.grid - 1);
        };
        const tolerant = (x, y, g)=>{
            const q = geo();
            if (pizza) {
                const a = ang(g);
                const along = (x - q.cx) * Math.cos(a) + (y - q.cy) * Math.sin(a);
                const across = Math.abs(-(x - q.cx) * Math.sin(a) + (y - q.cy) * Math.cos(a));
                return along > 0 && across < 11;
            }
            return Math.abs(x - (q.x0 + g / p.grid * (q.x1 - q.x0))) < 10 && y > q.y0 - 8 && y < q.y1 + 8;
        };
        const finish = ()=>{
            if (session.done) {
                const q = geo();
                api.win(q.cx, q.cy);
            }
        };
        const pieceAt = (x, y)=>{
            const list = piecesOf(p, session.state.cuts);
            for (const [i, [a, b]] of list.entries()){
                const exact = pizza ? (()=>{
                    let aa = Math.atan2(y - geo().cy, x - geo().cx) + Math.PI / 2;
                    aa = (aa % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
                    let u = aa / (Math.PI * 2) * p.grid;
                    if (u < a) u += p.grid;
                    return u;
                })() : (x - geo().x0) / (geo().x1 - geo().x0) * p.grid;
                if (exact >= a && exact < b) return i;
            }
            return -1;
        };
        return {
            draw (c, w, _h, dt, t) {
                const q = geo();
                const cuts = session.state.cuts;
                const equal = equalCuts(p, cuts);
                const gap = open.step(equal ? 1 : 0, dt, 90, 8);
                const list = piecesOf(p, cuts);
                const r = rng(11);
                c.fillStyle = 'rgba(58,47,42,0.14)';
                c.beginPath();
                if (pizza) c.ellipse(q.cx + 4, q.cy + 112, q.r * 0.95, 9, 0, 0, Math.PI * 2);
                else c.ellipse(q.cx, q.y1 + 22, (q.x1 - q.x0) / 2, 8, 0, 0, Math.PI * 2);
                c.fill();
                const shadeCol = (i)=>session.state.shaded.includes(i) ? PALETTE.pink : pizza ? PALETTE.yellow : '#b07a4a';
                if (pizza) {
                    if (list.length === 0) {
                        c.beginPath();
                        c.arc(q.cx, q.cy, q.r, 0, Math.PI * 2);
                        c.fillStyle = PALETTE.yellow;
                        c.fill();
                    }
                    for (const [i, [a, b]] of list.entries()){
                        const mid = (ang(a) + ang(b)) / 2;
                        const off = gap * 12 + (session.state.shaded.includes(i) ? Math.sin(t * 4) * 1.5 * gap : 0);
                        const ox = Math.cos(mid) * off;
                        const oy = Math.sin(mid) * off;
                        c.beginPath();
                        c.moveTo(q.cx + ox, q.cy + oy);
                        c.arc(q.cx + ox, q.cy + oy, q.r, ang(a), ang(b));
                        c.closePath();
                        c.fillStyle = shadeCol(i);
                        c.fill();
                        c.strokeStyle = INK;
                        c.lineWidth = 2.2;
                        c.lineJoin = 'round';
                        c.stroke();
                        const rr = rng(100 + i);
                        const span = ang(b) - ang(a);
                        for(let k = 0; k < 2; k++){
                            const aa = ang(a) + span * (0.3 + 0.4 * rr());
                            const d = q.r * (0.35 + 0.4 * rr());
                            inkCircle(c, q.cx + ox + Math.cos(aa) * d, q.cy + oy + Math.sin(aa) * d, 6, {
                                seed: i * 3 + k,
                                fill: '#d9604c',
                                width: 1.4
                            });
                        }
                    }
                    if (list.length === 0) {
                        for(let k = 0; k < 7; k++){
                            const aa = r() * 6.28;
                            const d = q.r * (0.25 + 0.55 * r());
                            inkCircle(c, q.cx + Math.cos(aa) * d, q.cy + Math.sin(aa) * d, 6, {
                                seed: k,
                                fill: '#d9604c',
                                width: 1.4
                            });
                        }
                    }
                    if (list.length === 0 || list.length < 2) inkCircle(c, q.cx, q.cy, q.r, {
                        seed: 1,
                        width: 2.4,
                        wobble: 1.4
                    });
                    if (!equal) {
                        for (const g of cuts){
                            inkLine(c, q.cx, q.cy, q.cx + Math.cos(ang(g)) * q.r, q.cy + Math.sin(ang(g)) * q.r, {
                                seed: g,
                                width: 2.6
                            });
                        }
                    }
                    if (ghost >= 0) {
                        c.save();
                        c.setLineDash([
                            6,
                            5
                        ]);
                        c.lineDashOffset = -t * 20;
                        c.strokeStyle = INK;
                        c.lineWidth = 2;
                        c.beginPath();
                        c.moveTo(q.cx, q.cy);
                        c.lineTo(q.cx + Math.cos(ang(ghost)) * (q.r + 8), q.cy + Math.sin(ang(ghost)) * (q.r + 8));
                        c.stroke();
                        c.restore();
                    }
                    for(let g = 0; g < p.grid; g++){
                        const a = ang(g);
                        c.strokeStyle = g === hover ? INK : 'rgba(58,47,42,0.35)';
                        c.lineWidth = g === hover ? 2.4 : 1.2;
                        c.beginPath();
                        c.moveTo(q.cx + Math.cos(a) * (q.r + 4), q.cy + Math.sin(a) * (q.r + 4));
                        c.lineTo(q.cx + Math.cos(a) * (q.r + (g % 2 ? 8 : 11)), q.cy + Math.sin(a) * (q.r + (g % 2 ? 8 : 11)));
                        c.stroke();
                    }
                } else {
                    const edges = [
                        0,
                        ...cuts,
                        p.grid
                    ];
                    const bw = q.x1 - q.x0;
                    const cell = (g)=>q.x0 + g / p.grid * bw;
                    for(let i = 0; i < edges.length - 1; i++){
                        const a = edges[i];
                        const b = edges[i + 1];
                        const off = (i - (edges.length - 2) / 2) * gap * 12;
                        const lift = session.state.shaded.includes(i) ? -Math.abs(Math.sin(t * 4)) * 3 * gap : 0;
                        c.fillStyle = shadeCol(i);
                        c.beginPath();
                        c.roundRect(cell(a) + off + 1, q.y0 + lift, cell(b) - cell(a) - 2, q.y1 - q.y0, 5);
                        c.fill();
                        c.strokeStyle = INK;
                        c.lineWidth = 2.2;
                        c.stroke();
                        c.strokeStyle = 'rgba(58,47,42,0.22)';
                        c.lineWidth = 1;
                        for(let g = a + 1; g < b; g++){
                            c.beginPath();
                            c.moveTo(cell(g) + off, q.y0 + 4 + lift);
                            c.lineTo(cell(g) + off, q.y1 - 4 + lift);
                            c.stroke();
                        }
                    }
                    if (ghost >= 0) {
                        c.save();
                        c.setLineDash([
                            6,
                            5
                        ]);
                        c.lineDashOffset = -t * 20;
                        c.strokeStyle = INK;
                        c.lineWidth = 2;
                        c.beginPath();
                        c.moveTo(cell(ghost), q.y0 - 10);
                        c.lineTo(cell(ghost), q.y1 + 10);
                        c.stroke();
                        c.restore();
                    }
                    for(let g = 1; g < p.grid; g++){
                        c.fillStyle = g === hover ? INK : 'rgba(58,47,42,0.35)';
                        c.beginPath();
                        c.arc(cell(g), q.y1 + 14, g === hover ? 3 : 1.8, 0, Math.PI * 2);
                        c.fill();
                    }
                }
                const done = need(p) - cuts.length;
                const msg = equal ? p.shade > 0 ? L(`每份是 1/${p.parts}，点一点涂出 ${p.shade}/${p.parts}（已涂 ${session.state.shaded.length}）`, `Each piece is 1/${p.parts}. Tap to shade ${p.shade}/${p.parts} (${session.state.shaded.length} shaded)`) : L(`每份是 1/${p.parts}`, `Each piece is 1/${p.parts}`) : cuts.length === need(p) ? '份数够了，但大小不一样，点切线取消再切' : L(`还要切 ${done} 刀，分成 ${p.parts} 份一样大`, `${done} more ${done === 1 ? 'cut' : 'cuts'} to make ${p.parts} equal pieces`);
                inkText(c, msg, w / 2, H - 22, {
                    size: 13,
                    color: equal ? GOOD : INK
                });
            },
            pointer: {
                down (x, y) {
                    const q = geo();
                    const near = pizza ? Math.hypot(x - q.cx, y - q.cy) < q.r + 22 : x > q.x0 - 14 && x < q.x1 + 14 && y > q.y0 - 18 && y < q.y1 + 26;
                    if (!near) return false;
                    const existing = session.state.cuts.find((g)=>tolerant(x, y, g));
                    if (existing !== undefined) {
                        session.act({
                            type: 'uncut',
                            at: existing
                        });
                        return false;
                    }
                    if (equalCuts(p, session.state.cuts)) {
                        const i = pieceAt(x, y);
                        if (i >= 0) {
                            session.act({
                                type: 'shade',
                                piece: i
                            });
                            finish();
                        }
                        return false;
                    }
                    dragging = true;
                    ghost = gridAt(x, y);
                    return true;
                },
                move (x, y, drag) {
                    if (drag && dragging) ghost = gridAt(x, y);
                    else {
                        const q = geo();
                        const near = pizza ? Math.hypot(x - q.cx, y - q.cy) < q.r + 22 : y > q.y0 - 18 && y < q.y1 + 26 && x > q.x0 - 10 && x < q.x1 + 10;
                        hover = near && !equalCuts(p, session.state.cuts) ? gridAt(x, y) : -1;
                    }
                },
                up () {
                    if (dragging && ghost >= 0) {
                        if (session.act({
                            type: 'cut',
                            at: ghost
                        }) === 'miss') api.miss();
                        finish();
                    }
                    dragging = false;
                    ghost = -1;
                }
            }
        };
    });
}
export const fractionCut = {
    id: 'fraction-cut',
    validate,
    create,
    solve,
    mount
};
