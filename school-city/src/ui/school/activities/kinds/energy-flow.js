import { isNum } from '../../../../school/activity.js';
import { clamp, GOOD, inkCircle, inkLine, inkRect, inkText, INK, PALETTE, BAD } from '../ink.js';
import { drawCaption, fitText } from '../controls.js';
import { mountScene } from '../scene.js';
import { inBox } from '../widgets.js';
import { L } from '../../../../school/i18n-en.js';
export const PLANTS = {
    sun: {
        name: '太阳能',
        icon: '☀',
        co2: 0
    },
    wind: {
        name: '风能',
        icon: '🌬',
        co2: 0
    },
    hydro: {
        name: '水电',
        icon: '💧',
        co2: 0
    },
    nuclear: {
        name: '核电',
        icon: '⚛',
        co2: 0
    },
    gas: {
        name: '天然气',
        icon: '🔥',
        co2: 1
    },
    coal: {
        name: '煤电',
        icon: '🏭',
        co2: 2
    }
};
export function totals(p, on) {
    let supply = 0;
    let co2 = 0;
    p.sources.forEach((s, i)=>{
        if (!on[i]) return;
        supply += s.out;
        co2 += PLANTS[s.type]?.co2 ?? 0;
    });
    return {
        supply,
        co2
    };
}
const good = (p, on)=>{
    const t = totals(p, on);
    return t.supply === p.demand && t.co2 <= p.maxCo2;
};
function winning(p) {
    const n = p.sources.length;
    for(let m = 1; m < 1 << n; m++){
        const on = p.sources.map((_, i)=>!!(m & 1 << i));
        if (good(p, on)) return on;
    }
    return null;
}
function validate(p) {
    if (!Array.isArray(p.sources) || p.sources.length < 3 || p.sources.length > 6) return 'sources: 3 to 6';
    if (p.sources.some((s)=>!s || !PLANTS[s.type] || !isNum(s.out, 1, 9) || !Number.isInteger(s.out))) return 'a plant needs a known type and 1 to 9 units';
    if (!isNum(p.demand, 2, 20) || !Number.isInteger(p.demand)) return 'demand is 2 to 20';
    if (!isNum(p.maxCo2, 0, 10) || !Number.isInteger(p.maxCo2)) return 'maxCo2 is 0 to 10';
    return winning(p) ? null : 'no set of plants meets the demand';
}
function create(p) {
    const state = {
        on: p.sources.map(()=>false)
    };
    return {
        state,
        get done () {
            return good(p, state.on);
        },
        act (a) {
            if (a.type !== 'toggle' || !Number.isInteger(a.i) || a.i < 0 || a.i >= state.on.length) return 'ignored';
            state.on[a.i] = !state.on[a.i];
            return 'ok';
        }
    };
}
function solve(p) {
    const on = winning(p) ?? [];
    return on.flatMap((v, i)=>v ? [
            {
                type: 'toggle',
                i
            }
        ] : []);
}
const H = 300;
function mount(host, p, ctx) {
    return mountScene(host, H, p.caption ?? '让小城刚好有电', ctx, (api)=>{
        const session = create(p);
        const n = p.sources.length;
        let top = 46;
        let held = -1;
        let ptr = {
            x: 0,
            y: 0
        };
        let smoke = [];
        let shown = 0;
        const cols = n > 3 ? 2 : 1;
        const leftW = (w)=>Math.min(200, w * 0.6);
        const tile = (w, i)=>{
            const tw = (leftW(w) - 8 * (cols + 1)) / cols;
            const rows = Math.ceil(n / cols);
            const th = Math.min(54, (H - top - 16 - (rows - 1) * 6) / rows);
            return {
                x: 8 + i % cols * (tw + 8),
                y: top + 6 + Math.floor(i / cols) * (th + 6),
                w: tw,
                h: th
            };
        };
        const town = (w)=>({
                x: leftW(w) + 14,
                y: top + 6,
                w: w - leftW(w) - 22,
                h: H - top - 16
            });
        return {
            draw (c, w, _h, dt, t) {
                top = drawCaption(c, p.caption ?? '让小城刚好有电', w);
                const st = session.state;
                const tt = totals(p, st.on);
                const tw = town(w);
                const hub = {
                    x: tw.x + 6,
                    y: tw.y + tw.h * 0.38
                };
                shown += (tt.supply - shown) * (1 - Math.pow(0.002, dt));
                p.sources.forEach((_s, i)=>{
                    const b = tile(w, i);
                    const sx = b.x + b.w;
                    const sy = b.y + b.h / 2;
                    const on = st.on[i];
                    inkLine(c, sx, sy, hub.x, hub.y, {
                        width: on ? 3 : 1.5,
                        color: on ? INK : 'rgba(58,47,42,0.25)',
                        seed: i + 40,
                        wobble: 1
                    });
                    if (on && !api.ctx.reduceMotion) {
                        for(let k = 0; k < 3; k++){
                            const f = (t * 0.6 + k / 3 + i * 0.13) % 1;
                            inkCircle(c, sx + (hub.x - sx) * f, sy + (hub.y - sy) * f, 3, {
                                fill: PALETTE.yellow,
                                width: 1,
                                seed: k
                            });
                        }
                    }
                });
                p.sources.forEach((s, i)=>{
                    const b = tile(w, i);
                    const pl = PLANTS[s.type];
                    const on = st.on[i];
                    const lift = held === i ? 4 : 0;
                    inkRect(c, b.x, b.y - lift, b.w, b.h, {
                        fill: on ? PALETTE.yellow : PALETTE.white,
                        width: on ? 2.8 : 2,
                        seed: i * 7 + 1
                    });
                    inkText(c, pl.icon, b.x + 18, b.y + b.h / 2 - lift + 1, {
                        size: 20
                    });
                    fitText(c, pl.name, b.x + 38 + (b.w - 40) / 2, b.y + b.h * 0.34 - lift, b.w - 42, {
                        size: 12
                    });
                    fitText(c, `+${s.out}`, b.x + 38 + (b.w - 40) / 2, b.y + b.h * 0.72 - lift, b.w - 42, {
                        size: 15
                    });
                    if (on && pl.co2 > 0 && !api.ctx.reduceMotion && Math.random() < dt * 5 * pl.co2) smoke.push({
                        x: b.x + 22,
                        y: b.y - 2,
                        age: 0
                    });
                });
                smoke = smoke.filter((q)=>{
                    q.age += dt;
                    if (q.age > 1.4) return false;
                    c.globalAlpha = 0.6 * (1 - q.age / 1.4);
                    inkCircle(c, q.x + Math.sin(q.age * 3) * 4, q.y - q.age * 26, 5 + q.age * 5, {
                        fill: '#9a928a',
                        width: 1,
                        seed: 3
                    });
                    c.globalAlpha = 1;
                    return true;
                });
                inkRect(c, tw.x, tw.y, tw.w, tw.h, {
                    fill: 'rgba(255,255,255,0.6)',
                    width: 2.2,
                    seed: 77
                });
                inkText(c, '小城', tw.x + tw.w / 2, tw.y + 14, {
                    size: 14
                });
                const per = Math.max(2, Math.floor((tw.w - 16) / 22));
                for(let k = 0; k < p.demand; k++){
                    const lx = tw.x + 8 + 11 + k % per * 22;
                    const ly = tw.y + 40 + Math.floor(k / per) * 26;
                    const lit = k < tt.supply;
                    if (lit) {
                        c.globalAlpha = 0.35 + 0.1 * Math.sin(t * 5 + k);
                        inkCircle(c, lx, ly, 13, {
                            fill: PALETTE.yellow,
                            width: 0.1,
                            color: 'rgba(0,0,0,0)',
                            seed: k
                        });
                        c.globalAlpha = 1;
                    }
                    inkCircle(c, lx, ly, 7, {
                        fill: lit ? PALETTE.yellow : '#d9d2c3',
                        width: 1.6,
                        seed: k + 3
                    });
                    inkLine(c, lx, ly + 7, lx, ly + 11, {
                        width: 1.6,
                        seed: k,
                        wobble: 0.1
                    });
                }
                const gy = tw.y + tw.h - 78;
                const gw = tw.w - 20;
                const gx = tw.x + 10;
                const scale = Math.max(p.demand, tt.supply, 1) * 1.15;
                inkRect(c, gx, gy, gw, 14, {
                    fill: PALETTE.white,
                    width: 1.8,
                    seed: 5
                });
                c.fillStyle = tt.supply === p.demand ? PALETTE.leaf : tt.supply > p.demand ? PALETTE.red : PALETTE.yellow;
                c.fillRect(gx + 2, gy + 2, clamp((gw - 4) * (shown / scale), 0, gw - 4), 10);
                const dx = gx + gw * p.demand / scale;
                inkLine(c, dx, gy - 6, dx, gy + 20, {
                    width: 2.4,
                    color: INK,
                    seed: 6,
                    wobble: 0.2
                });
                fitText(c, L(`发电 ${tt.supply} / 需要 ${p.demand}`, `Power ${tt.supply} / needed ${p.demand}`), tw.x + tw.w / 2, gy + 34, tw.w - 8, {
                    size: 13,
                    color: tt.supply === p.demand ? GOOD : INK
                });
                fitText(c, L(`二氧化碳 ${tt.co2}（最多 ${p.maxCo2}）`, `CO₂ ${tt.co2} (at most ${p.maxCo2})`), tw.x + tw.w / 2, gy + 56, tw.w - 8, {
                    size: 12,
                    color: tt.co2 > p.maxCo2 ? BAD : INK
                });
                if (held >= 0) {
                    c.setLineDash([
                        6,
                        5
                    ]);
                    inkLine(c, tile(w, held).x + tile(w, held).w, tile(w, held).y + tile(w, held).h / 2, ptr.x, ptr.y, {
                        width: 2.4,
                        color: PALETTE.red,
                        seed: 9
                    });
                    c.setLineDash([]);
                }
            },
            pointer: {
                down (x, y) {
                    const w = api.stage.w;
                    for(let i = 0; i < n; i++){
                        if (inBox(tile(w, i), x, y)) {
                            held = i;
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
                    const w = api.stage.w;
                    const i = held;
                    held = -1;
                    const onTile = inBox(tile(w, i), x, y);
                    const onTown = inBox(town(w), x, y);
                    if (onTown && !session.state.on[i]) session.act({
                        type: 'toggle',
                        i
                    });
                    else if (onTile) session.act({
                        type: 'toggle',
                        i
                    });
                    else return;
                    const t = totals(p, session.state.on);
                    if (session.done) api.win(x, y);
                    else if (t.supply > p.demand || t.co2 > p.maxCo2) api.miss();
                }
            }
        };
    });
}
export const energyFlow = {
    id: 'energy-flow',
    validate,
    create,
    solve,
    mount
};
