import { isNum } from '../../../../school/activity.js';
import { drawCaption, drawSlider, fitText, hitSlider, sliderPick } from '../controls.js';
import { inkCircle, inkLine, inkText, INK, PALETTE, clamp } from '../ink.js';
import { mountScene } from '../scene.js';
import { Spring } from '../widgets.js';
import { L, T } from '../../../../school/i18n-en.js';
const isShift = (v)=>isNum(v, -2, 2) && Number.isInteger(v);
function validate(p) {
    if (!Array.isArray(p.goal) || p.goal.length !== 2 || !isShift(p.goal[0]) || !isShift(p.goal[1])) return 'goal: two integer shifts from -2 to 2';
    if (p.goal[0] === 0 && p.goal[1] === 0) return 'goal must move a curve';
    if (typeof p.story !== 'string' || p.story.length === 0) return 'story is needed';
    return null;
}
function create(p) {
    const state = {
        shift: [
            0,
            0
        ],
        misses: 0
    };
    return {
        state,
        get done () {
            return state.shift[0] === p.goal[0] && state.shift[1] === p.goal[1];
        },
        act (a) {
            if (a.type !== 'set' || a.which !== 0 && a.which !== 1 || !isShift(a.v)) return 'ignored';
            if (p.goal[0] === state.shift[0] && p.goal[1] === state.shift[1]) return 'ignored';
            const prev = state.shift[a.which];
            state.shift[a.which] = a.v;
            if (a.v === prev) return 'ignored';
            const want = p.goal[a.which];
            const wrong = want === 0 ? a.v !== 0 : a.v !== 0 && Math.sign(a.v) !== Math.sign(want);
            if (wrong) {
                state.misses++;
                return 'miss';
            }
            return 'ok';
        }
    };
}
function solve(p) {
    const out = [];
    if (p.goal[0] !== 0) out.push({
        type: 'set',
        which: 0,
        v: p.goal[0]
    });
    if (p.goal[1] !== 0) out.push({
        type: 'set',
        which: 1,
        v: p.goal[1]
    });
    return out;
}
export const market = (d, s)=>({
        q: 5 + d + s,
        price: 5 + d - s
    });
const H = 312;
function mount(host, p, ctx) {
    const cap = p.caption ?? '移动曲线，看价格怎么变';
    return mountScene(host, H, cap, ctx, (api)=>{
        const session = create(p);
        const vis = [
            new Spring(0),
            new Spring(0)
        ];
        const eqX = new Spring(5);
        const eqY = new Spring(5);
        let drag = -1;
        let dragV = 0;
        const plot = (w)=>{
            const pw = Math.min(w - 70, 300);
            return {
                x: (w - pw) / 2 + 14,
                y: 62,
                w: pw - 14,
                h: 124
            };
        };
        const sl = (w, i)=>({
                x: 80,
                y: 226 + i * 32,
                w: w - 80 - 28,
                h: 24
            });
        const toX = (b, q)=>b.x + q / 10 * b.w;
        const toY = (b, pr)=>b.y + b.h - pr / 10 * b.h;
        const names = [
            '需求移动',
            '供给移动'
        ];
        const curve = (c, b, f, color, width, dash)=>{
            c.save();
            c.beginPath();
            c.rect(b.x, b.y, b.w, b.h);
            c.clip();
            if (dash) c.setLineDash([
                5,
                5
            ]);
            c.strokeStyle = color;
            c.lineWidth = width;
            c.lineCap = 'round';
            c.beginPath();
            c.moveTo(toX(b, 0), toY(b, f(0)));
            c.lineTo(toX(b, 10), toY(b, f(10)));
            c.stroke();
            c.restore();
        };
        return {
            draw (c, w, _h, dt, t) {
                drawCaption(c, cap, w, INK);
                const b = plot(w);
                const dv = vis[0].step(drag === 0 ? dragV : session.state.shift[0], dt, 140, 14);
                const sv = vis[1].step(drag === 1 ? dragV : session.state.shift[1], dt, 140, 14);
                const m = market(dv, sv);
                const ex = eqX.step(m.q, dt, 140, 14);
                const ey = eqY.step(m.price, dt, 140, 14);
                inkLine(c, b.x, b.y, b.x, b.y + b.h, {
                    width: 2.4,
                    seed: 1,
                    wobble: 0.5
                });
                inkLine(c, b.x, b.y + b.h, b.x + b.w, b.y + b.h, {
                    width: 2.4,
                    seed: 2,
                    wobble: 0.5
                });
                inkText(c, '价格', b.x - 2, b.y - 8, {
                    size: 12
                });
                inkText(c, '数量', b.x + b.w - 8, b.y + b.h + 12, {
                    size: 12
                });
                curve(c, b, (q)=>10 - q, 'rgba(61,111,208,0.35)', 2, true);
                curve(c, b, (q)=>q, 'rgba(229,107,88,0.35)', 2, true);
                curve(c, b, (q)=>10 - q + 2 * dv, '#3d6fd0', 3.4, false);
                curve(c, b, (q)=>q - 2 * sv, PALETTE.red, 3.4, false);
                const exp = (x, y, label, color)=>inkText(c, label, x, y, {
                        size: 13,
                        color
                    });
                exp(toX(b, 9.3), toY(b, clamp(10 - 9.3 + 2 * dv, 0.6, 9.6)) - 10, '需求', '#3d6fd0');
                exp(toX(b, 9.3), toY(b, clamp(9.3 - 2 * sv, 0.6, 9.6)) - 10, '供给', PALETTE.redDark);
                const x = toX(b, clamp(ex, 0, 10));
                const y = toY(b, clamp(ey, 0, 10));
                c.save();
                c.setLineDash([
                    3,
                    4
                ]);
                c.strokeStyle = 'rgba(58,47,42,0.6)';
                c.lineWidth = 1.4;
                c.beginPath();
                c.moveTo(b.x, y);
                c.lineTo(x, y);
                c.lineTo(x, b.y + b.h);
                c.stroke();
                c.restore();
                inkCircle(c, x, y, 7 + Math.sin(t * 5) * 0.8, {
                    fill: PALETTE.yellow,
                    width: 2.2,
                    seed: 9
                });
                const base = {
                    q: 5,
                    price: 5
                };
                const arrow = (a, z)=>Math.abs(a - z) < 0.2 ? '不变' : a > z ? '上升 ↑' : '下降 ↓';
                fitText(c, L(`价格 ${arrow(ey, base.price)}　数量 ${arrow(ex, base.q)}`, `Price ${T(arrow(ey, base.price))}   Quantity ${T(arrow(ex, base.q))}`), w / 2, H - 14, w - 16, {
                    size: 14,
                    color: PALETTE.leafDark
                });
                for(let i = 0; i < 2; i++){
                    const sb = sl(w, i);
                    inkText(c, names[i], 44, sb.y + sb.h / 2, {
                        size: 13
                    });
                    const shown = drag === i ? dragV : session.state.shift[i];
                    drawSlider(c, sb, (shown + 2) / 4, {
                        ticks: 4,
                        color: i === 0 ? '#3d6fd0' : PALETTE.red,
                        hot: drag === i
                    });
                    inkText(c, shown > 0 ? `+${shown}` : `${shown}`, sb.x + sb.w + 16, sb.y + sb.h / 2, {
                        size: 13
                    });
                }
                fitText(c, p.story, w / 2, 214, w - 16, {
                    size: 12,
                    color: 'rgba(58,47,42,0.8)'
                });
            },
            pointer: {
                down (x, y) {
                    if (session.done) return false;
                    const w = api.stage.w;
                    for(let i = 0; i < 2; i++){
                        if (hitSlider(sl(w, i), x, y)) {
                            drag = i;
                            dragV = sliderPick(sl(w, i), x, 4) - 2;
                            return true;
                        }
                    }
                    return false;
                },
                move (x) {
                    if (drag >= 0) dragV = sliderPick(sl(api.stage.w, drag), x, 4) - 2;
                },
                up () {
                    if (drag < 0) return;
                    const which = drag;
                    drag = -1;
                    const r = session.act({
                        type: 'set',
                        which,
                        v: dragV
                    });
                    if (r === 'miss') api.miss();
                    else if (session.done) api.win(api.stage.w / 2, 120);
                }
            }
        };
    });
}
export const supplyDemand = {
    id: 'supply-demand',
    validate,
    create,
    solve,
    mount
};
