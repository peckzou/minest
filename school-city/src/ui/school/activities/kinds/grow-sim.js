import { isStrings } from '../../../../school/activity.js';
import { clamp, GOOD, inkCircle, inkLine, inkRect, inkText, rng, INK, PALETTE } from '../ink.js';
import { drawCaption, drawSlider, fitText, hitSlider, sliderPick } from '../controls.js';
import { mountScene } from '../scene.js';
import { L, T } from '../../../../school/i18n-en.js';
function validate(p) {
    if (![
        'plant',
        'bacteria',
        'dough'
    ].includes(p.thing)) return 'unknown thing';
    if (!Array.isArray(p.knobs) || p.knobs.length < 1 || p.knobs.length > 3) return 'knobs: 1 to 3';
    for (const k of p.knobs){
        if (!k || typeof k.name !== 'string' || !k.name || !isStrings(k.levels, 3) || k.levels.length > 6) return 'a knob needs a name and 3 to 6 levels';
        if (!Number.isInteger(k.ideal) || k.ideal < 0 || k.ideal >= k.levels.length) return 'ideal is out of range';
    }
    if (!Array.isArray(p.start) || p.start.length !== p.knobs.length || p.start.some((v, i)=>!Number.isInteger(v) || v < 0 || v >= p.knobs[i].levels.length)) return 'start is out of range';
    if (p.start.every((v, i)=>v === p.knobs[i].ideal)) return 'it starts at the best setting';
    return null;
}
export function vigor(p, v) {
    let x = 1;
    p.knobs.forEach((k, i)=>{
        x *= Math.max(0, 1 - 0.34 * Math.abs((v[i] ?? 0) - k.ideal));
    });
    return x;
}
function create(p) {
    const state = {
        v: p.start.slice()
    };
    return {
        state,
        get done () {
            return p.knobs.every((k, i)=>state.v[i] === k.ideal);
        },
        act (a) {
            const k = p.knobs[a.i];
            if (a.type !== 'set' || !k || !Number.isInteger(a.v) || a.v < 0 || a.v >= k.levels.length) return 'ignored';
            if (state.v[a.i] === a.v) return 'ignored';
            state.v[a.i] = a.v;
            return 'ok';
        }
    };
}
function solve(p) {
    return p.knobs.map((k, i)=>({
            type: 'set',
            i,
            v: k.ideal
        }));
}
const H = 290;
function drawThing(c, thing, cx, by, size, vg, g, t) {
    const droop = 1 - clamp(vg * 1.6, 0, 1);
    if (thing === 'plant') {
        inkRect(c, cx - 28, by - 30, 56, 30, {
            fill: PALETTE.brick,
            width: 2.4,
            seed: 3
        });
        const h = 14 + g * (size - 50);
        const lean = Math.sin(t * 1.5) * 3 * (1 - droop) + droop * 16;
        inkLine(c, cx, by - 30, cx + lean, by - 30 - h, {
            width: 5,
            color: PALETTE.leafDark,
            seed: 4,
            wobble: 0.5
        });
        const leaves = 1 + Math.floor(g * 5);
        for(let i = 0; i < leaves; i++){
            const f = (i + 1) / (leaves + 1);
            const side = i % 2 ? 1 : -1;
            const lx = cx + lean * f + side * 4;
            const ly = by - 30 - h * f;
            c.save();
            c.translate(lx, ly);
            c.rotate(side * (0.5 + droop * 0.9));
            c.beginPath();
            c.ellipse(side * 12, 0, 13, 5, 0, 0, Math.PI * 2);
            c.fillStyle = droop > 0.5 ? PALETTE.sand : PALETTE.leaf;
            c.fill();
            c.strokeStyle = INK;
            c.lineWidth = 1.6;
            c.stroke();
            c.restore();
        }
        if (g > 0.85 && vg > 0.9) inkCircle(c, cx + lean, by - 34 - h, 7, {
            fill: PALETTE.pink,
            width: 1.8,
            seed: 5
        });
    } else if (thing === 'bacteria') {
        inkCircle(c, cx, by - size / 2, size / 2 - 4, {
            fill: 'rgba(255,255,255,0.7)',
            width: 3,
            seed: 6
        });
        inkCircle(c, cx, by - size / 2, size / 2 - 12, {
            fill: '#f7e9b8',
            width: 1.4,
            seed: 7,
            color: 'rgba(58,47,42,0.35)'
        });
        const r = rng(11);
        const count = 3 + Math.floor(g * 60);
        for(let i = 0; i < 70; i++){
            const a = r() * Math.PI * 2;
            const d = Math.sqrt(r()) * (size / 2 - 22);
            const px = cx + Math.cos(a) * d + Math.sin(t * 2 + i) * 1.4;
            const py = by - size / 2 + Math.sin(a) * d + Math.cos(t * 1.7 + i) * 1.4;
            if (i < count) {
                c.save();
                c.translate(px, py);
                c.rotate(i);
                c.beginPath();
                c.ellipse(0, 0, 4.2, 2.1, 0, 0, Math.PI * 2);
                c.fillStyle = PALETTE.leafDark;
                c.fill();
                c.restore();
            }
        }
    } else {
        const rise = 0.35 + g * 0.65;
        c.beginPath();
        c.roundRect(cx - 52, by - 70, 104, 70, [
            4,
            4,
            28,
            28
        ]);
        c.fillStyle = PALETTE.white;
        c.fill();
        c.strokeStyle = INK;
        c.lineWidth = 2.6;
        c.stroke();
        const hh = 52 * rise + 6;
        c.beginPath();
        c.moveTo(cx - 44, by - 40);
        c.quadraticCurveTo(cx, by - 40 - hh * 2, cx + 44, by - 40);
        c.closePath();
        c.fillStyle = PALETTE.sand;
        c.fill();
        c.stroke();
        const r = rng(5);
        for(let i = 0; i < 18; i++){
            const bx = cx - 34 + r() * 68;
            const k = (t * (0.2 + vg * 0.8) * 0.6 + r()) % 1;
            if (i < 3 + vg * 15) inkCircle(c, bx, by - 40 - k * hh * 0.8, 1.5 + r() * 2, {
                width: 1,
                seed: i
            });
        }
    }
}
function mount(host, p, ctx) {
    return mountScene(host, H, p.caption ?? '调到它最喜欢的样子', ctx, (api)=>{
        const session = create(p);
        let g = 0.1;
        let drag = -1;
        let top = 46;
        const lpW = (w)=>Math.min(230, w * 0.62);
        const box = (w, i)=>({
                x: 14,
                y: top + 30 + i * 62,
                w: lpW(w) - 30,
                h: 28
            });
        const set = (i, x, w)=>{
            const k = p.knobs[i];
            session.act({
                type: 'set',
                i,
                v: sliderPick(box(w, i), x, k.levels.length - 1)
            });
        };
        return {
            draw (c, w, _h, dt, t) {
                top = drawCaption(c, p.caption ?? '调到它最喜欢的样子', w);
                const st = session.state;
                const vg = vigor(p, st.v);
                const done = session.done;
                g = clamp(g + (vg * 0.22 - (1 - vg) * 0.12) * dt, 0.05, 1);
                p.knobs.forEach((k, i)=>{
                    const b = box(w, i);
                    fitText(c, L(`${k.name}：${k.levels[st.v[i]]}`, `${T(k.name)}: ${T(k.levels[st.v[i]])}`), b.x, b.y - 12, b.w + 10, {
                        size: 14,
                        align: 'left'
                    });
                    const ok = st.v[i] === k.ideal;
                    drawSlider(c, b, st.v[i] / (k.levels.length - 1), {
                        ticks: k.levels.length - 1,
                        color: ok ? PALETTE.leaf : PALETTE.glass,
                        hot: drag === i
                    });
                });
                const lp = lpW(w);
                const cx = lp + (w - lp) / 2;
                drawThing(c, p.thing, cx, H - 52, Math.min(170, H - top - 70, w - lp - 14), vg, g, t);
                const bx = lp + 10;
                const bw = w - lp - 20;
                inkRect(c, bx, H - 34, bw, 12, {
                    fill: PALETTE.white,
                    width: 1.8,
                    seed: 8
                });
                c.fillStyle = vg > 0.9 ? PALETTE.leaf : vg > 0.4 ? PALETTE.yellow : PALETTE.red;
                c.fillRect(bx + 2, H - 32, Math.max(0, (bw - 4) * g), 8);
                inkText(c, done ? '长得最好！' : '长势', bx + bw / 2, H - 12, {
                    size: 12,
                    color: done ? GOOD : INK
                });
            },
            pointer: {
                down (x, y) {
                    const w = api.stage.w;
                    for(let i = 0; i < p.knobs.length; i++){
                        if (hitSlider(box(w, i), x, y)) {
                            drag = i;
                            set(i, x, w);
                            return true;
                        }
                    }
                    return false;
                },
                move (x, _y, dragging) {
                    if (dragging && drag >= 0) set(drag, x, api.stage.w);
                },
                up (x, y) {
                    drag = -1;
                    if (session.done) api.win(x, y);
                }
            }
        };
    });
}
export const growSim = {
    id: 'grow-sim',
    validate,
    create,
    solve,
    mount
};
