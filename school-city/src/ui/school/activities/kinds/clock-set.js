import { isNum } from '../../../../school/activity.js';
import { GOOD, inkCircle, inkLine, inkText, INK, PALETTE } from '../ink.js';
import { mountScene } from '../scene.js';
const minutes = (hm)=>(hm[0] ?? 0) % 12 * 60 + (hm[1] ?? 0);
function validate(p) {
    const ok = (hm)=>Array.isArray(hm) && hm.length === 2 && isNum(hm[0], 0, 11) && isNum(hm[1], 0, 59) && Number.isInteger(hm[0]) && Number.isInteger(hm[1]);
    if (!ok(p.start) || !ok(p.target)) return 'start and target must be [hour 0-11, minute 0-59]';
    if (![
        1,
        5,
        15
    ].includes(p.step)) return 'step must be 1, 5 or 15';
    if (minutes(p.target) % p.step !== 0 || minutes(p.start) % p.step !== 0) return 'times must be on the step';
    if (minutes(p.start) === minutes(p.target)) return 'the clock starts on the target';
    if (typeof p.prompt !== 'string' || !p.prompt) return 'prompt is empty';
    return null;
}
function create(p) {
    const state = {
        t: minutes(p.start)
    };
    return {
        state,
        get done () {
            return state.t === minutes(p.target);
        },
        act (a) {
            if (a.type !== 'set' || !Number.isInteger(a.t) || a.t < 0 || a.t > 719 || a.t % p.step !== 0) return 'ignored';
            state.t = a.t;
            return 'ok';
        }
    };
}
function solve(p) {
    return [
        {
            type: 'set',
            t: minutes(p.target)
        }
    ];
}
const H = 276;
const TAU = Math.PI * 2;
const wrapMin = (d)=>((d + 360) % 720 + 720) % 720 - 360;
const pad = (n)=>String(n).padStart(2, '0');
function mount(host, p, ctx) {
    return mountScene(host, H, p.prompt, ctx, (api)=>{
        const session = create(p);
        let shown = session.state.t;
        let drag = null;
        let lastTickSec = 0;
        let bounce = 0;
        const geo = ()=>({
                cx: api.stage.w / 2,
                cy: 146,
                r: Math.min(98, api.stage.w * 0.3)
            });
        const angleOf = (x, y)=>{
            const q = geo();
            return (Math.atan2(y - q.cy, x - q.cx) + Math.PI / 2 + TAU) % TAU / TAU;
        };
        const setFromPointer = (x, y)=>{
            const f = angleOf(x, y);
            const st = session.state;
            if (drag === 'minute') {
                const m = Math.round(f * 60 / p.step) * p.step;
                const cur = st.t % 60;
                let d = m - cur;
                if (d > 30) d -= 60;
                if (d < -30) d += 60;
                session.act({
                    type: 'set',
                    t: ((st.t + d) % 720 + 720) % 720
                });
            } else {
                const t = Math.round(f * 720 / p.step) * p.step;
                session.act({
                    type: 'set',
                    t: t % 720
                });
            }
        };
        return {
            draw (c, w, _h, dt, t) {
                const q = geo();
                const target = session.state.t;
                shown += wrapMin(target - shown) * (1 - Math.pow(0.0004, dt));
                const done = session.done;
                c.save();
                c.shadowColor = 'rgba(58,47,42,0.25)';
                c.shadowBlur = 10;
                c.shadowOffsetY = 4;
                inkCircle(c, q.cx, q.cy, q.r + 8, {
                    seed: 2,
                    fill: PALETTE.white,
                    width: 3.2,
                    wobble: 1.6
                });
                c.restore();
                for(let i = 0; i < 60; i++){
                    const a = i / 60 * TAU;
                    const big = i % 5 === 0;
                    const r1 = q.r - (big ? 11 : 5);
                    c.strokeStyle = big ? INK : 'rgba(58,47,42,0.4)';
                    c.lineWidth = big ? 2.2 : 1;
                    c.beginPath();
                    c.moveTo(q.cx + Math.sin(a) * r1, q.cy - Math.cos(a) * r1);
                    c.lineTo(q.cx + Math.sin(a) * (q.r - 1), q.cy - Math.cos(a) * (q.r - 1));
                    c.stroke();
                }
                for(let h = 1; h <= 12; h++){
                    const a = h / 12 * TAU;
                    inkText(c, String(h), q.cx + Math.sin(a) * (q.r - 25), q.cy - Math.cos(a) * (q.r - 25), {
                        size: 15
                    });
                }
                const ha = shown / 720 * TAU;
                const ma = shown % 60 / 60 * TAU;
                const col = done ? GOOD : INK;
                const hl = q.r * 0.5;
                const ml = q.r * 0.78;
                inkLine(c, q.cx, q.cy, q.cx + Math.sin(ha) * hl, q.cy - Math.cos(ha) * hl, {
                    seed: 5,
                    width: drag === 'hour' ? 7.5 : 6,
                    color: col,
                    wobble: 0.5
                });
                inkLine(c, q.cx, q.cy, q.cx + Math.sin(ma) * ml, q.cy - Math.cos(ma) * ml, {
                    seed: 6,
                    width: drag === 'minute' ? 5.5 : 4,
                    color: col,
                    wobble: 0.5
                });
                inkCircle(c, q.cx + Math.sin(ha) * hl, q.cy - Math.cos(ha) * hl, 6, {
                    seed: 7,
                    fill: PALETTE.yellow,
                    width: 1.8
                });
                inkCircle(c, q.cx + Math.sin(ma) * ml, q.cy - Math.cos(ma) * ml, 6, {
                    seed: 8,
                    fill: PALETTE.pink,
                    width: 1.8
                });
                const sec = Math.floor(t);
                if (sec !== lastTickSec) {
                    lastTickSec = sec;
                    bounce = 1;
                }
                bounce = Math.max(0, bounce - dt * 7);
                const sa = (api.ctx.reduceMotion ? 0 : sec % 60 / 60 + Math.sin(bounce * 9) * bounce * 0.004) * TAU;
                c.strokeStyle = PALETTE.red;
                c.lineWidth = 1.4;
                c.beginPath();
                c.moveTo(q.cx - Math.sin(sa) * 12, q.cy + Math.cos(sa) * 12);
                c.lineTo(q.cx + Math.sin(sa) * (q.r - 8), q.cy - Math.cos(sa) * (q.r - 8));
                c.stroke();
                inkCircle(c, q.cx, q.cy, 5, {
                    seed: 9,
                    fill: INK
                });
                inkText(c, p.prompt, w / 2, 18, {
                    size: 15
                });
                if (p.digital !== false) {
                    const tm = session.state.t;
                    const hh = Math.floor(tm / 60) || 12;
                    inkText(c, `${hh}:${pad(tm % 60)}`, w / 2, H - 14, {
                        size: 18,
                        color: done ? GOOD : 'rgba(58,47,42,0.8)'
                    });
                }
                if (!done && !drag) {
                    c.globalAlpha = 0.5 + 0.4 * Math.sin(t * 3);
                    inkText(c, '↻', q.cx + Math.sin(ma) * (ml + 16), q.cy - Math.cos(ma) * (ml + 16), {
                        size: 16,
                        color: PALETTE.red
                    });
                    c.globalAlpha = 1;
                }
            },
            pointer: {
                down (x, y) {
                    const q = geo();
                    const d = Math.hypot(x - q.cx, y - q.cy);
                    if (d > q.r + 24 || d < 6) return false;
                    drag = d < q.r * 0.52 ? 'hour' : 'minute';
                    setFromPointer(x, y);
                    return true;
                },
                move (x, y, dragging) {
                    if (dragging && drag) setFromPointer(x, y);
                },
                up () {
                    drag = null;
                    if (session.done) api.win(geo().cx, geo().cy);
                }
            }
        };
    });
}
export const clockSet = {
    id: 'clock-set',
    validate,
    create,
    solve,
    mount
};
