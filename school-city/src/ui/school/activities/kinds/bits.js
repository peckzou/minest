import { isNum } from '../../../../school/activity.js';
import { clamp, GOOD, inkCircle, inkLine, inkRect, inkText, INK, PALETTE } from '../ink.js';
import { mountScene } from '../scene.js';
import { Spring } from '../widgets.js';
import { L } from '../../../../school/i18n-en.js';
const weight = (p, i)=>2 ** (p.bits - 1 - i);
function validate(p) {
    if (!isNum(p.bits, 3, 8) || !Number.isInteger(p.bits)) return 'bits must be 3 to 8';
    if (p.rule !== 'value' && p.rule !== 'ascii') return 'rule must be value or ascii';
    const max = 2 ** p.bits - 1;
    if (!isNum(p.target, 1, max) || !Number.isInteger(p.target)) return 'target must fit the bulbs';
    if (p.rule === 'ascii' && (p.target < 32 || p.target > 126)) return 'an ascii target must be a printable character';
    const start = p.start ?? 0;
    if (!isNum(start, 0, max) || !Number.isInteger(start)) return 'start must fit the bulbs';
    if (start === p.target) return 'it starts on the target';
    for (const i of p.locked ?? []){
        if (!Number.isInteger(i) || i < 0 || i >= p.bits) return 'a locked bulb is outside the row';
        if ((start & weight(p, i)) !== (p.target & weight(p, i))) return 'a locked bulb disagrees with the target';
    }
    return null;
}
function create(p) {
    const state = {
        value: p.start ?? 0
    };
    return {
        state,
        get done () {
            return state.value === p.target;
        },
        act (a) {
            if (a.type !== 'toggle' || !Number.isInteger(a.i) || a.i < 0 || a.i >= p.bits || (p.locked ?? []).includes(a.i)) return 'ignored';
            state.value ^= weight(p, a.i);
            return 'ok';
        }
    };
}
function solve(p) {
    const out = [];
    const diff = (p.start ?? 0) ^ p.target;
    for(let i = 0; i < p.bits; i++)if (diff & weight(p, i)) out.push({
        type: 'toggle',
        i
    });
    return out;
}
const H = 236;
function mount(host, p, ctx) {
    return mountScene(host, H, p.caption ?? '二进制', ctx, (api)=>{
        const session = create(p);
        const glow = Array.from({
            length: p.bits
        }, (_, i)=>new Spring(session.state.value & weight(p, i) ? 1 : 0));
        const knob = Array.from({
            length: p.bits
        }, (_, i)=>new Spring(session.state.value & weight(p, i) ? 1 : 0));
        let rolling = session.state.value;
        let hover = -1;
        const colW = (w)=>Math.min(80, (w - 28) / p.bits);
        const colX = (w, i)=>w / 2 + (i - (p.bits - 1) / 2) * colW(w);
        const colAt = (w, x, y)=>{
            if (y < 40 || y > 200) return -1;
            const i = Math.round((x - w / 2) / colW(w) + (p.bits - 1) / 2);
            return i >= 0 && i < p.bits && Math.abs(x - colX(w, i)) < colW(w) / 2 ? i : -1;
        };
        const targetText = p.rule === 'ascii' ? L(`拼出字符 ${String.fromCharCode(p.target)}`, `Make the character ${String.fromCharCode(p.target)}`) : L(`目标 ${p.target}`, `Target ${p.target}`);
        return {
            draw (c, w, _h, dt, t) {
                const v = session.state.value;
                rolling += (v - rolling) * (1 - Math.pow(0.001, dt));
                if (Math.abs(rolling - v) < 0.05) rolling = v;
                inkText(c, targetText, w / 2, 18, {
                    size: 15,
                    color: GOOD
                });
                const cw = colW(w);
                const rad = clamp(cw * 0.3, 14, 25);
                for(let i = 0; i < p.bits; i++){
                    const x = colX(w, i);
                    const on = (v & weight(p, i)) !== 0;
                    const g = glow[i].step(on ? 1 : 0, dt, 140, 11);
                    const k = knob[i].step(on ? 1 : 0, dt, 200, 14);
                    const locked = (p.locked ?? []).includes(i);
                    const by = 82;
                    if (g > 0.02) {
                        const flick = api.ctx.reduceMotion ? 1 : 0.88 + 0.12 * Math.sin(t * 7 + i * 1.7);
                        const grad = c.createRadialGradient(x, by, 2, x, by, rad * 2.6);
                        grad.addColorStop(0, 'rgba(255,224,102,0.9)');
                        grad.addColorStop(1, 'rgba(255,224,102,0)');
                        c.globalAlpha = clamp(g, 0, 1) * flick;
                        c.fillStyle = grad;
                        c.beginPath();
                        c.arc(x, by, rad * 2.6, 0, Math.PI * 2);
                        c.fill();
                        c.globalAlpha = 1;
                    }
                    inkRect(c, x - rad * 0.55, by + rad * 0.75, rad * 1.1, rad * 0.6, {
                        fill: PALETTE.glass,
                        width: 1.8,
                        seed: i
                    });
                    inkCircle(c, x, by, rad + (hover === i ? 2 : 0), {
                        seed: i * 3,
                        fill: on ? PALETTE.yellow : PALETTE.white,
                        width: 2.2
                    });
                    c.beginPath();
                    c.moveTo(x - rad * 0.4, by + rad * 0.5);
                    c.lineTo(x - rad * 0.25, by - rad * 0.15);
                    c.lineTo(x, by + rad * 0.15);
                    c.lineTo(x + rad * 0.25, by - rad * 0.15);
                    c.lineTo(x + rad * 0.4, by + rad * 0.5);
                    c.strokeStyle = on ? INK : 'rgba(58,47,42,0.4)';
                    c.lineWidth = 1.5;
                    c.stroke();
                    const sy = 148;
                    inkRect(c, x - 18, sy - 11, 36, 22, {
                        fill: on ? PALETTE.leaf : PALETTE.paper,
                        width: 2,
                        seed: i + 30
                    });
                    inkCircle(c, x - 8 + 16 * k, sy, 8, {
                        seed: i + 60,
                        fill: PALETTE.white,
                        width: 1.8
                    });
                    if (locked) inkText(c, '🔒', x, sy + 24, {
                        size: 12
                    });
                    inkText(c, String(weight(p, i)), x, 184, {
                        size: 14,
                        color: on ? INK : 'rgba(58,47,42,0.5)'
                    });
                    inkText(c, on ? '1' : '0', x, sy - 28, {
                        size: 11,
                        color: 'rgba(58,47,42,0.55)'
                    });
                }
                inkLine(c, 20, 196, w - 20, 196, {
                    seed: 4,
                    width: 1.4,
                    color: 'rgba(58,47,42,0.4)'
                });
                const shownV = Math.round(rolling);
                const readout = p.rule === 'ascii' ? `${shownV} → ${shownV >= 32 && shownV <= 126 ? String.fromCharCode(shownV) : '?'}` : `= ${shownV}`;
                inkText(c, readout, w / 2, H - 14, {
                    size: 20,
                    color: session.done ? GOOD : INK
                });
            },
            pointer: {
                down (x, y) {
                    const i = colAt(api.stage.w, x, y);
                    if (i < 0) return false;
                    session.act({
                        type: 'toggle',
                        i
                    });
                    if (session.done) api.win(colX(api.stage.w, i), 82);
                    return false;
                },
                move (x, y) {
                    hover = colAt(api.stage.w, x, y);
                },
                up () {}
            }
        };
    });
}
export const bits = {
    id: 'bits',
    validate,
    create,
    solve,
    mount
};
