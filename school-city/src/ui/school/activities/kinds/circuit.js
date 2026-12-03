import { isNum } from '../../../../school/activity.js';
import { clamp, inkCircle, inkLine, inkRect, inkText, INK, PALETTE, BAD, GOOD, rng } from '../ink.js';
import { mountScene } from '../scene.js';
import { L } from '../../../../school/i18n-en.js';
export function flowOf(parts, slots, closed) {
    let volts = 0;
    let ohms = 0;
    let bulbs = 0;
    let open = false;
    for (const [s, pi] of slots.entries()){
        const part = parts[pi];
        if (!part) continue;
        if (part.t === 'battery') volts += part.v ?? 0;
        else if (part.t === 'switch') open = open || !closed[s];
        else {
            ohms += part.r ?? 0;
            if (part.t === 'bulb') bulbs++;
        }
    }
    const live = volts > 0 && bulbs > 0 && !open && ohms > 0;
    return {
        live,
        amps: live ? volts / ohms : 0,
        volts,
        ohms
    };
}
const reached = (p, f)=>f.live && Math.abs(f.amps - p.goal) < 1e-6;
function validate(p) {
    if (!isNum(p.slots, 2, 6) || !Number.isInteger(p.slots)) return 'slots must be a whole number from 2 to 6';
    if (!Array.isArray(p.parts) || p.parts.length < 2 || p.parts.length > 8) return 'parts must be 2 to 8';
    for (const q of p.parts){
        if (![
            'battery',
            'bulb',
            'resistor',
            'switch'
        ].includes(q.t)) return 'unknown part';
        if (q.t === 'battery' && !isNum(q.v, 0.5, 100)) return 'a battery needs volts';
        if ((q.t === 'bulb' || q.t === 'resistor') && !isNum(q.r, 0.5, 1000)) return 'a bulb or resistor needs ohms';
    }
    if (!isNum(p.goal, 0.01, 100)) return 'goal must be a current in amps';
    return solve(p).length ? null : 'no way to build the goal current';
}
function create(p) {
    const state = {
        slots: Array.from({
            length: p.slots
        }, ()=>-1),
        closed: Array.from({
            length: p.slots
        }, ()=>false)
    };
    return {
        state,
        get done () {
            return reached(p, flowOf(p.parts, state.slots, state.closed));
        },
        act (a) {
            if (a.type === 'place') {
                if (!p.parts[a.part] || state.slots[a.slot] !== -1 || state.slots.includes(a.part)) return 'ignored';
                state.slots[a.slot] = a.part;
                state.closed[a.slot] = false;
                return 'ok';
            }
            if (a.type === 'remove') {
                if (state.slots[a.slot] === undefined || state.slots[a.slot] === -1) return 'ignored';
                state.slots[a.slot] = -1;
                return 'ok';
            }
            if (a.type === 'toggle') {
                const part = p.parts[state.slots[a.slot] ?? -1];
                if (part?.t !== 'switch') return 'ignored';
                state.closed[a.slot] = !state.closed[a.slot];
                return 'ok';
            }
            return 'ignored';
        }
    };
}
function solve(p) {
    const n = p.parts.length;
    for(let mask = 1; mask < 1 << n; mask++){
        const used = [];
        for(let i = 0; i < n; i++)if (mask & 1 << i) used.push(i);
        if (used.length > p.slots) continue;
        const slots = Array.from({
            length: p.slots
        }, (_, i)=>used[i] ?? -1);
        const closed = slots.map(()=>true);
        if (!reached(p, flowOf(p.parts, slots, closed))) continue;
        const out = [];
        used.forEach((part, slot)=>{
            out.push({
                type: 'place',
                part,
                slot
            });
            if (p.parts[part].t === 'switch') out.push({
                type: 'toggle',
                slot
            });
        });
        return out;
    }
    return [];
}
const CARD_W = 54;
const CARD_H = 40;
const H = 262;
function drawPart(c, part, cx, cy, o) {
    const lx = cx - 16;
    const rx = cx + 16;
    const y = cy - 5;
    if (part.t === 'battery') {
        inkLine(c, lx - 6, y, cx - 4, y, {
            seed: o.seed
        });
        inkLine(c, cx - 4, y - 11, cx - 4, y + 11, {
            seed: o.seed + 1,
            width: 3
        });
        inkLine(c, cx + 3, y - 6, cx + 3, y + 6, {
            seed: o.seed + 2,
            width: 3,
            color: PALETTE.red
        });
        inkLine(c, cx + 3, y, rx + 6, y, {
            seed: o.seed + 3
        });
        inkText(c, `${part.v}V`, cx, cy + 13, {
            size: 11
        });
    } else if (part.t === 'resistor') {
        c.beginPath();
        c.moveTo(lx - 6, y);
        for(let i = 0; i < 6; i++)c.lineTo(lx + 2 + i * 5, y + (i % 2 ? 7 : -7));
        c.lineTo(rx + 6, y);
        c.strokeStyle = INK;
        c.lineWidth = 2;
        c.lineJoin = 'round';
        c.stroke();
        inkText(c, `${part.r}Ω`, cx, cy + 13, {
            size: 11
        });
    } else if (part.t === 'bulb') {
        const g = o.glow ?? 0;
        if (g > 0) {
            const flick = o.over ? 0.5 + 0.5 * Math.sin(o.t * 30) : 1;
            const grad = c.createRadialGradient(cx, y, 2, cx, y, 30);
            grad.addColorStop(0, o.over ? 'rgba(232,70,60,0.85)' : 'rgba(255,224,102,0.95)');
            grad.addColorStop(1, 'rgba(255,224,102,0)');
            c.globalAlpha = clamp(g, 0, 1) * flick;
            c.fillStyle = grad;
            c.beginPath();
            c.arc(cx, y, 30, 0, Math.PI * 2);
            c.fill();
            c.globalAlpha = 1;
        }
        inkCircle(c, cx, y, 11, {
            seed: o.seed,
            fill: g > 0 ? PALETTE.yellow : PALETTE.white,
            width: 2
        });
        c.beginPath();
        c.moveTo(cx - 5, y + 5);
        c.lineTo(cx - 3, y - 2);
        c.lineTo(cx, y + 2);
        c.lineTo(cx + 3, y - 2);
        c.lineTo(cx + 5, y + 5);
        c.strokeStyle = INK;
        c.lineWidth = 1.5;
        c.stroke();
        inkText(c, `${part.r}Ω`, cx, cy + 15, {
            size: 11
        });
    } else {
        inkCircle(c, lx, y + 3, 2.5, {
            seed: o.seed,
            fill: INK
        });
        inkCircle(c, rx, y + 3, 2.5, {
            seed: o.seed + 1,
            fill: INK
        });
        if (o.closed) inkLine(c, lx, y + 3, rx, y + 3, {
            seed: o.seed + 2,
            width: 2.6
        });
        else inkLine(c, lx, y + 3, rx - 4, y - 11, {
            seed: o.seed + 2,
            width: 2.6
        });
        inkText(c, o.closed ? '合' : '开', cx, cy + 14, {
            size: 11
        });
    }
}
function mount(host, p, ctx) {
    return mountScene(host, H, p.caption ?? '电路', ctx, (api)=>{
        const session = create(p);
        const n = p.slots;
        const top = Math.ceil(n / 2);
        const loop = {
            t: 52,
            b: 140
        };
        const slotXY = (w, k)=>{
            const onTop = k < top;
            const cnt = onTop ? top : n - top;
            const idx = onTop ? k : k - top;
            const frac = (idx + 0.5) / cnt;
            return [
                60 + (w - 120) * (onTop ? frac : 1 - frac),
                onTop ? loop.t : loop.b
            ];
        };
        const trayXY = (w, i)=>{
            const m = p.parts.length;
            const gap = Math.min(CARD_W + 10, (w - 24) / m);
            return [
                w / 2 + (i - (m - 1) / 2) * gap,
                H - 40
            ];
        };
        let drag = null;
        let hover = -1;
        const pop = p.parts.map(()=>0);
        const slotAt = (x, y)=>{
            let best = -1;
            let bd = 40;
            for(let k = 0; k < n; k++){
                const [sx, sy] = slotXY(api.stage.w, k);
                const d = Math.hypot(x - sx, y - sy);
                if (d < bd) {
                    bd = d;
                    best = k;
                }
            }
            return best;
        };
        const check = ()=>{
            if (session.done) api.win(api.stage.w / 2, loop.t + 40);
        };
        const pathPt = (w, s)=>{
            const L = 28;
            const R = w - 28;
            const wd = R - L;
            const ht = loop.b - loop.t;
            const per = 2 * (wd + ht);
            let d = (s % per + per) % per;
            if (d < wd) return [
                L + d,
                loop.t
            ];
            d -= wd;
            if (d < ht) return [
                R,
                loop.t + d
            ];
            d -= ht;
            if (d < wd) return [
                R - d,
                loop.b
            ];
            d -= wd;
            return [
                L,
                loop.b - d
            ];
        };
        return {
            draw (c, w, _h, dt, t) {
                const f = flowOf(p.parts, session.state.slots, session.state.closed);
                const over = f.live && f.amps > p.goal + 1e-6;
                const X0 = 28;
                const R = w - 28;
                c.beginPath();
                c.rect(X0, loop.t, R - X0, loop.b - loop.t);
                c.strokeStyle = INK;
                c.lineWidth = 2.4;
                c.lineJoin = 'round';
                c.stroke();
                for(let k = 0; k < n; k++){
                    const [sx, sy] = slotXY(w, k);
                    const pi = session.state.slots[k];
                    c.fillStyle = PALETTE.paper;
                    c.fillRect(sx - CARD_W / 2, sy - CARD_H / 2, CARD_W, CARD_H);
                    if (pi < 0) {
                        c.save();
                        c.setLineDash([
                            4,
                            4
                        ]);
                        c.strokeStyle = drag && slotAt(drag.x, drag.y) === k ? INK : 'rgba(58,47,42,0.45)';
                        c.lineWidth = 1.6;
                        c.strokeRect(sx - CARD_W / 2, sy - CARD_H / 2, CARD_W, CARD_H);
                        c.restore();
                        inkLine(c, sx - CARD_W / 2, sy, sx + CARD_W / 2, sy, {
                            seed: k,
                            width: 1.4,
                            color: 'rgba(58,47,42,0.35)'
                        });
                    } else if (!(drag && drag.from === k && drag.moved)) {
                        const g = f.live ? clamp(f.amps / p.goal, 0.15, 1.6) : 0;
                        drawPart(c, p.parts[pi], sx, sy, {
                            closed: session.state.closed[k],
                            glow: g,
                            over,
                            t,
                            seed: k * 9
                        });
                    }
                }
                if (f.live) {
                    const per = 2 * (R - X0 + loop.b - loop.t);
                    const speed = api.ctx.reduceMotion ? 0 : 30 + f.amps * 90;
                    const r = rng(5);
                    for(let i = 0; i < 18; i++){
                        const [x, y] = pathPt(w, i / 18 * per + t * speed + r());
                        c.fillStyle = over ? BAD : PALETTE.yellow;
                        c.beginPath();
                        c.arc(x, y, 3.2, 0, Math.PI * 2);
                        c.fill();
                        c.strokeStyle = INK;
                        c.lineWidth = 1;
                        c.stroke();
                    }
                }
                const goalTxt = L(`目标 ${p.goal} A`, `Target ${p.goal} A`);
                inkText(c, goalTxt, w - 14, 16, {
                    size: 13,
                    align: 'right',
                    color: GOOD
                });
                inkText(c, f.live ? `I = ${f.volts}V ÷ ${f.ohms}Ω = ${Number(f.amps.toFixed(2))} A` : L('电路没有接通', 'The circuit is open'), 14, 16, {
                    size: 13,
                    align: 'left',
                    color: over ? BAD : INK
                });
                if (over) inkText(c, L('电流太大，灯泡要烧了', 'Too much current: the bulb will burn out'), w / 2, 96, {
                    size: 12,
                    color: BAD
                });
                inkLine(c, 14, H - 72, w - 14, H - 72, {
                    seed: 77,
                    width: 1.4,
                    color: 'rgba(58,47,42,0.4)'
                });
                for(let i = 0; i < p.parts.length; i++){
                    const [x, y] = trayXY(w, i);
                    pop[i] = (pop[i] ?? 0) + ((hover === i ? 1 : 0) - (pop[i] ?? 0)) * Math.min(1, dt * 14);
                    const placed = session.state.slots.includes(i);
                    const lifted = drag?.part === i;
                    c.save();
                    c.globalAlpha = placed || lifted ? 0.28 : 1;
                    inkRect(c, x - CARD_W / 2, y - CARD_H / 2 - pop[i] * 3, CARD_W, CARD_H, {
                        fill: PALETTE.white,
                        width: 1.8,
                        seed: i * 5
                    });
                    drawPart(c, p.parts[i], x, y - pop[i] * 3, {
                        closed: true,
                        glow: 0,
                        t,
                        seed: i * 9 + 100
                    });
                    c.restore();
                }
                if (drag?.moved) {
                    c.save();
                    c.shadowColor = 'rgba(58,47,42,0.35)';
                    c.shadowBlur = 8;
                    inkRect(c, drag.x - CARD_W / 2, drag.y - CARD_H / 2, CARD_W, CARD_H, {
                        fill: PALETTE.white,
                        width: 2,
                        seed: 3
                    });
                    c.restore();
                    drawPart(c, p.parts[drag.part], drag.x, drag.y, {
                        closed: true,
                        glow: 0,
                        t,
                        seed: 150
                    });
                }
            },
            pointer: {
                down (x, y) {
                    const w = api.stage.w;
                    for(let i = 0; i < p.parts.length; i++){
                        const [tx, ty] = trayXY(w, i);
                        if (!session.state.slots.includes(i) && Math.abs(x - tx) < CARD_W / 2 && Math.abs(y - ty) < CARD_H / 2 + 4) {
                            drag = {
                                part: i,
                                from: -1,
                                x,
                                y,
                                sx: x,
                                sy: y,
                                moved: false
                            };
                            return true;
                        }
                    }
                    for(let k = 0; k < n; k++){
                        const [sx, sy] = slotXY(w, k);
                        const pi = session.state.slots[k];
                        if (pi >= 0 && Math.abs(x - sx) < CARD_W / 2 && Math.abs(y - sy) < CARD_H / 2) {
                            drag = {
                                part: pi,
                                from: k,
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
                    if (drag && dragging) {
                        drag.x = x;
                        drag.y = y;
                        if (Math.hypot(x - drag.sx, y - drag.sy) > 7) drag.moved = true;
                    } else {
                        hover = p.parts.findIndex((_, i)=>{
                            const [tx, ty] = trayXY(api.stage.w, i);
                            return Math.abs(x - tx) < CARD_W / 2 && Math.abs(y - ty) < CARD_H / 2;
                        });
                    }
                },
                up (x, y) {
                    const d = drag;
                    drag = null;
                    if (!d) return;
                    const target = d.moved ? slotAt(x, y) : -1;
                    if (!d.moved) {
                        if (d.from >= 0) session.act({
                            type: 'toggle',
                            slot: d.from
                        });
                        else {
                            const free = session.state.slots.indexOf(-1);
                            if (free >= 0) session.act({
                                type: 'place',
                                part: d.part,
                                slot: free
                            });
                        }
                    } else if (target >= 0 && session.state.slots[target] === -1) {
                        if (d.from >= 0) session.act({
                            type: 'remove',
                            slot: d.from
                        });
                        session.act({
                            type: 'place',
                            part: d.part,
                            slot: target
                        });
                    } else if (d.from >= 0 && (target < 0 || target !== d.from)) {
                        if (target < 0) session.act({
                            type: 'remove',
                            slot: d.from
                        });
                    }
                    check();
                }
            }
        };
    });
}
export const circuit = {
    id: 'circuit',
    validate,
    create,
    solve,
    mount
};
