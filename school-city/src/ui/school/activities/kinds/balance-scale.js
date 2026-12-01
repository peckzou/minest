import { isNum } from '../../../../school/activity.js';
import { clamp, inkLine, inkRect, inkText, INK, PALETTE, GOOD } from '../ink.js';
import { mountScene } from '../scene.js';
import { Spring } from '../widgets.js';
const sum = (a)=>a.reduce((s, v)=>s + v, 0);
export function totals(p, side) {
    let l = sum(p.left) + (p.hidden ?? 0);
    let r = sum(p.right);
    for (const [i, s] of side.entries()){
        if (s === 'L') l += p.weights[i] ?? 0;
        else if (s === 'R') r += p.weights[i] ?? 0;
    }
    return {
        l,
        r
    };
}
function validate(p) {
    if (!Array.isArray(p.left) || !Array.isArray(p.right) || !p.left.every((v)=>isNum(v, 1, 99)) || !p.right.every((v)=>isNum(v, 1, 99))) return 'left and right need weights from 1 to 99';
    if (p.left.length + p.right.length + (p.hidden ? 1 : 0) < 1) return 'nothing on the pans';
    if (p.hidden !== undefined && !isNum(p.hidden, 1, 99)) return 'hidden must be a weight';
    if (!Array.isArray(p.weights) || p.weights.length < 2 || p.weights.length > 8 || !p.weights.every((v)=>isNum(v, 1, 99))) return 'weights must be 2 to 8 numbers';
    const t = totals(p, p.weights.map(()=>null));
    if (t.l === t.r) return 'the pans start level';
    return solve(p).length ? null : 'no way to level the scale';
}
function create(p) {
    const state = {
        side: p.weights.map(()=>null)
    };
    return {
        state,
        get done () {
            const t = totals(p, state.side);
            return state.side.some((s)=>s !== null) && t.l === t.r;
        },
        act (a) {
            if (p.weights[a.w] === undefined) return 'ignored';
            if (a.type === 'put') {
                if (state.side[a.w] === a.side) return 'ignored';
                state.side[a.w] = a.side;
                return 'ok';
            }
            if (a.type === 'take') {
                if (state.side[a.w] === null) return 'ignored';
                state.side[a.w] = null;
                return 'ok';
            }
            return 'ignored';
        }
    };
}
function solve(p) {
    const n = p.weights.length;
    let total = 3 ** n;
    let best = [];
    while(total--){
        let k = total;
        const side = [];
        for(let i = 0; i < n; i++){
            const d = k % 3;
            k = Math.floor(k / 3);
            side.push(d === 0 ? null : d === 1 ? 'L' : 'R');
        }
        if (!side.some((s)=>s !== null)) continue;
        const t = totals(p, side);
        if (t.l !== t.r) continue;
        const acts = [];
        side.forEach((s, w)=>{
            if (s) acts.push({
                type: 'put',
                w,
                side: s
            });
        });
        if (!best.length || acts.length < best.length) best = acts;
    }
    return best;
}
const H = 286;
function mount(host, p, ctx) {
    return mountScene(host, H, p.caption ?? '天平', ctx, (api)=>{
        const session = create(p);
        const tilt = new Spring(0);
        let drag = null;
        const pivot = ()=>[
                api.stage.w / 2,
                62
            ];
        const arm = ()=>Math.min(150, api.stage.w * 0.34);
        const chipsOf = (side)=>{
            const out = [];
            if (side === 'L') {
                p.left.forEach((val, idx)=>out.push({
                        kind: 'fixed',
                        idx,
                        val
                    }));
                if (p.hidden) out.push({
                    kind: 'hidden',
                    idx: 0,
                    val: p.hidden
                });
            } else p.right.forEach((val, idx)=>out.push({
                    kind: 'fixed',
                    idx,
                    val
                }));
            session.state.side.forEach((s, idx)=>{
                if (s === side) out.push({
                    kind: 'w',
                    idx,
                    val: p.weights[idx]
                });
            });
            return out;
        };
        const sizeOf = (v)=>22 + Math.min(14, Math.sqrt(v) * 3);
        const layout = (side)=>{
            const [px, py] = panPos(side);
            const list = chipsOf(side);
            const out = [];
            let row = 0;
            let used = 0;
            const maxW = 84;
            let rowChips = [];
            const flush = ()=>{
                const wsum = rowChips.reduce((s, ch)=>s + sizeOf(ch.val) + 3, -3);
                let x = px - wsum / 2;
                for (const ch of rowChips){
                    const s = sizeOf(ch.val);
                    out.push({
                        chip: ch,
                        x: x + s / 2,
                        y: py - 8 - row * 34 - s / 2,
                        s
                    });
                    x += s + 3;
                }
                row++;
                rowChips = [];
                used = 0;
            };
            for (const ch of list){
                const s = sizeOf(ch.val) + 3;
                if (used + s > maxW && rowChips.length) flush();
                rowChips.push(ch);
                used += s;
            }
            if (rowChips.length) flush();
            return out;
        };
        const beamEnds = ()=>{
            const [cx, cy] = pivot();
            const a = arm();
            const th = tilt.v;
            return [
                cx - a * Math.cos(th),
                cy + a * Math.sin(th),
                cx + a * Math.cos(th),
                cy - a * Math.sin(th)
            ];
        };
        const panPos = (side)=>{
            const [lx, ly, rx, ry] = beamEnds();
            return side === 'L' ? [
                lx,
                ly + 78
            ] : [
                rx,
                ry + 78
            ];
        };
        const trayXY = (i)=>{
            const m = p.weights.length;
            const gap = Math.min(58, (api.stage.w - 24) / m);
            return [
                api.stage.w / 2 + (i - (m - 1) / 2) * gap,
                H - 34
            ];
        };
        const drawChip = (c, ch, x, y, s, seed)=>{
            const fill = ch.kind === 'hidden' ? PALETTE.yellow : ch.kind === 'fixed' ? PALETTE.glass : PALETTE.white;
            inkRect(c, x - s / 2, y - s / 2, s, s, {
                fill,
                width: 2,
                seed
            });
            inkText(c, ch.kind === 'hidden' ? '?' : String(ch.val), x, y + 1, {
                size: s > 30 ? 15 : 13
            });
        };
        return {
            draw (c, w, _h, dt, t) {
                const sideState = session.state.side;
                const tt = totals(p, sideState);
                const diff = tt.l - tt.r;
                const target = clamp(diff / Math.max(1, (tt.l + tt.r) / 2) * 0.3, -0.3, 0.3);
                const th = tilt.step(target, dt, 60, 5.5);
                void th;
                const [cx, cy] = pivot();
                const [lx, ly, rx, ry] = beamEnds();
                c.fillStyle = PALETTE.white;
                c.beginPath();
                c.moveTo(cx - 10, cy);
                c.lineTo(cx + 10, cy);
                c.lineTo(cx + 22, H - 82);
                c.lineTo(cx - 22, H - 82);
                c.closePath();
                c.fill();
                c.strokeStyle = INK;
                c.lineWidth = 2;
                c.stroke();
                inkLine(c, cx - 50, H - 82, cx + 50, H - 82, {
                    seed: 3,
                    width: 3
                });
                inkLine(c, lx, ly, rx, ry, {
                    seed: 9,
                    width: 5,
                    wobble: 0.8
                });
                c.fillStyle = diff === 0 && session.done ? GOOD : PALETTE.yellow;
                c.beginPath();
                c.arc(cx, cy, 7, 0, Math.PI * 2);
                c.fill();
                c.stroke();
                for (const side of [
                    'L',
                    'R'
                ]){
                    const [bx, by] = side === 'L' ? [
                        lx,
                        ly
                    ] : [
                        rx,
                        ry
                    ];
                    const [px, py] = panPos(side);
                    const sway = Math.sin(t * 2 + (side === 'L' ? 0 : 1)) * (api.ctx.reduceMotion ? 0 : 0.8) * (1 - Math.min(1, Math.abs(tilt.v) * 8));
                    inkLine(c, bx, by, px - 46 + sway, py, {
                        seed: 21,
                        width: 1.4
                    });
                    inkLine(c, bx, by, px + 46 + sway, py, {
                        seed: 22,
                        width: 1.4
                    });
                    c.beginPath();
                    c.moveTo(px - 50 + sway, py);
                    c.quadraticCurveTo(px + sway, py + 20, px + 50 + sway, py);
                    c.closePath();
                    c.fillStyle = PALETTE.white;
                    c.fill();
                    c.strokeStyle = INK;
                    c.lineWidth = 2.2;
                    c.stroke();
                    let seed = 40;
                    for (const it of layout(side)){
                        if (it.chip.kind === 'w' && drag?.w === it.chip.idx && drag.moved) continue;
                        drawChip(c, it.chip, it.x + sway, it.y, it.s, seed++);
                    }
                }
                inkLine(c, 14, H - 66, w - 14, H - 66, {
                    seed: 5,
                    width: 1.4,
                    color: 'rgba(58,47,42,0.4)'
                });
                for(let i = 0; i < p.weights.length; i++){
                    if (sideState[i] !== null || drag?.w === i && drag.moved) continue;
                    const [x, y] = trayXY(i);
                    drawChip(c, {
                        kind: 'w',
                        idx: i,
                        val: p.weights[i]
                    }, x, y + Math.sin(t * 2 + i) * (api.ctx.reduceMotion ? 0 : 1.2), sizeOf(p.weights[i]), 70 + i);
                }
                if (drag?.moved) drawChip(c, {
                    kind: 'w',
                    idx: drag.w,
                    val: p.weights[drag.w]
                }, drag.x, drag.y, sizeOf(p.weights[drag.w]) + 3, 99);
                inkText(c, diff === 0 ? '平衡' : diff > 0 ? '左边重' : '右边重', cx, H - 98, {
                    size: 12,
                    color: diff === 0 ? GOOD : 'rgba(58,47,42,0.7)'
                });
            },
            pointer: {
                down (x, y) {
                    for (const side of [
                        'L',
                        'R'
                    ]){
                        for (const it of layout(side)){
                            if (it.chip.kind === 'w' && Math.abs(x - it.x) < it.s / 2 + 3 && Math.abs(y - it.y) < it.s / 2 + 3) {
                                drag = {
                                    w: it.chip.idx,
                                    x,
                                    y,
                                    sx: x,
                                    sy: y,
                                    moved: false
                                };
                                return true;
                            }
                        }
                    }
                    for(let i = 0; i < p.weights.length; i++){
                        const [tx, ty] = trayXY(i);
                        const s = sizeOf(p.weights[i]);
                        if (session.state.side[i] === null && Math.abs(x - tx) < s / 2 + 4 && Math.abs(y - ty) < s / 2 + 4) {
                            drag = {
                                w: i,
                                x,
                                y,
                                sx: x,
                                sy: y,
                                moved: false
                            };
                            return true;
                        }
                    }
                    return false;
                },
                move (x, y, dragging) {
                    if (!drag || !dragging) return;
                    drag.x = x;
                    drag.y = y;
                    if (Math.hypot(x - drag.sx, y - drag.sy) > 6) drag.moved = true;
                },
                up (x, y) {
                    const d = drag;
                    drag = null;
                    if (!d) return;
                    const cx = api.stage.w / 2;
                    if (!d.moved) {
                        if (session.state.side[d.w] === null) {
                            const tt = totals(p, session.state.side);
                            session.act({
                                type: 'put',
                                w: d.w,
                                side: tt.l <= tt.r ? 'L' : 'R'
                            });
                        } else session.act({
                            type: 'take',
                            w: d.w
                        });
                    } else if (y > H - 78) session.act({
                        type: 'take',
                        w: d.w
                    });
                    else session.act({
                        type: 'put',
                        w: d.w,
                        side: x < cx ? 'L' : 'R'
                    });
                    if (session.done) api.win(cx, 70);
                }
            }
        };
    });
}
export const balanceScale = {
    id: 'balance-scale',
    validate,
    create,
    solve,
    mount
};
