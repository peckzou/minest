import { isStrings } from '../../../../school/activity.js';
import { clamp, inkCircle, inkLine, inkText, INK, PALETTE } from '../ink.js';
import { drawCaption, drawChip, estW } from '../controls.js';
import { mountScene } from '../scene.js';
import { L } from '../../../../school/i18n-en.js';
export const ORGANS = {
    brain: {
        name: '大脑',
        x: 0.5,
        y: 0.1,
        r: 0.07
    },
    lungs: {
        name: '肺',
        x: 0.5,
        y: 0.33,
        r: 0.13
    },
    heart: {
        name: '心脏',
        x: 0.56,
        y: 0.4,
        r: 0.06
    },
    liver: {
        name: '肝脏',
        x: 0.4,
        y: 0.47,
        r: 0.07
    },
    stomach: {
        name: '胃',
        x: 0.6,
        y: 0.5,
        r: 0.06
    },
    'small-intestine': {
        name: '小肠',
        x: 0.5,
        y: 0.6,
        r: 0.06
    },
    'large-intestine': {
        name: '大肠',
        x: 0.35,
        y: 0.6,
        r: 0.045
    }
};
function validate(p) {
    if (typeof p.ask !== 'string' || !p.ask) return 'ask is empty';
    if (!isStrings(p.path, 1) || p.path.length > 4) return 'path: 1 to 4 organs';
    if (p.path.some((k)=>!ORGANS[k])) return 'unknown organ in path';
    if (new Set(p.path).size !== p.path.length) return 'an organ twice in the path';
    return null;
}
function create(p) {
    const state = {
        next: 0
    };
    return {
        state,
        get done () {
            return state.next >= p.path.length;
        },
        act (a) {
            if (a.type !== 'tap' || !ORGANS[a.organ] || state.next >= p.path.length) return 'ignored';
            if (p.path.indexOf(a.organ) >= 0 && p.path.indexOf(a.organ) < state.next) return 'ignored';
            if (p.path[state.next] !== a.organ) return 'miss';
            state.next++;
            return 'ok';
        }
    };
}
function solve(p) {
    return p.path.map((organ)=>({
            type: 'tap',
            organ
        }));
}
const H = 300;
function mount(host, p, ctx) {
    return mountScene(host, H, p.ask, ctx, (api)=>{
        const session = create(p);
        let top = 46;
        let flash = null;
        const frame = (w)=>{
            const s = Math.min(H - top - 6, w - 170, 250);
            return {
                ox: w / 2 - s / 2,
                oy: top + 2,
                s: Math.max(150, s)
            };
        };
        const place = (w, key)=>{
            const f = frame(w);
            const o = ORGANS[key];
            return {
                x: f.ox + o.x * f.s,
                y: f.oy + o.y * f.s
            };
        };
        const tapped = (key)=>p.path.indexOf(key) >= 0 && p.path.indexOf(key) < session.state.next;
        return {
            draw (c, w, _h, dt, t) {
                top = drawCaption(c, p.ask, w);
                const f = frame(w);
                const X = (v)=>f.ox + v * f.s;
                const Y = (v)=>f.oy + v * f.s;
                const S = f.s;
                const lit = (key)=>tapped(key) || flash?.key === key;
                const tone = (key, base)=>lit(key) ? PALETTE.yellow : base;
                if (flash) {
                    flash.age += dt;
                    if (flash.age > 1.6) flash = null;
                }
                c.save();
                c.lineJoin = 'round';
                c.fillStyle = 'rgba(253,250,243,0.85)';
                c.strokeStyle = INK;
                c.lineWidth = 2.6;
                c.beginPath();
                c.arc(X(0.5), Y(0.1), 0.09 * S, 0, Math.PI * 2);
                c.fill();
                c.stroke();
                c.beginPath();
                c.roundRect(X(0.3), Y(0.2), 0.4 * S, 0.54 * S, 0.07 * S);
                c.fill();
                c.stroke();
                c.restore();
                for (const sx of [
                    -1,
                    1
                ]){
                    inkLine(c, X(0.5 + sx * 0.2), Y(0.23), X(0.5 + sx * 0.33), Y(0.55), {
                        width: 5,
                        color: 'rgba(58,47,42,0.5)',
                        seed: 3 + sx
                    });
                    inkLine(c, X(0.5 + sx * 0.08), Y(0.74), X(0.5 + sx * 0.1), Y(0.98), {
                        width: 6,
                        color: 'rgba(58,47,42,0.5)',
                        seed: 7 + sx
                    });
                }
                const breath = 1 + 0.07 * Math.sin(t * 2.2);
                c.beginPath();
                c.moveTo(X(0.35), Y(0.7));
                c.lineTo(X(0.35), Y(0.54));
                c.lineTo(X(0.65), Y(0.54));
                c.lineTo(X(0.65), Y(0.7));
                c.strokeStyle = lit('large-intestine') ? PALETTE.yellow : PALETTE.brick;
                c.lineWidth = 0.05 * S;
                c.lineJoin = 'round';
                c.stroke();
                c.strokeStyle = INK;
                c.lineWidth = 1.4;
                c.stroke();
                c.beginPath();
                for(let i = 0; i <= 40; i++){
                    const u = i / 40;
                    const x = X(0.4 + u * 0.2);
                    const y = Y(0.57 + 0.08 * Math.sin(u * 26 + t * 3) * 0.5 + (u - 0.5) * 0.02 + 0.04 * u);
                    if (i === 0) c.moveTo(x, y);
                    else c.lineTo(x, y);
                }
                c.strokeStyle = lit('small-intestine') ? PALETTE.yellow : PALETTE.pink;
                c.lineWidth = 0.035 * S;
                c.stroke();
                c.beginPath();
                c.ellipse(X(0.4), Y(0.47), 0.08 * S, 0.05 * S, -0.2, 0, Math.PI * 2);
                c.fillStyle = tone('liver', PALETTE.redDark);
                c.fill();
                c.strokeStyle = INK;
                c.lineWidth = 2;
                c.stroke();
                const squeeze = 1 + 0.08 * Math.sin(t * 2.8);
                c.beginPath();
                c.ellipse(X(0.6), Y(0.5), 0.055 * S * squeeze, 0.06 * S / squeeze, 0.5, 0, Math.PI * 2);
                c.fillStyle = tone('stomach', PALETTE.sand);
                c.fill();
                c.stroke();
                for (const sx of [
                    -1,
                    1
                ]){
                    c.save();
                    c.translate(X(0.5 + sx * 0.1), Y(0.33));
                    c.scale(breath, breath);
                    c.beginPath();
                    c.ellipse(0, 0, 0.065 * S, 0.1 * S, sx * 0.12, 0, Math.PI * 2);
                    c.fillStyle = tone('lungs', PALETTE.glass);
                    c.fill();
                    c.lineWidth = 2;
                    c.strokeStyle = INK;
                    c.stroke();
                    c.restore();
                }
                const beat = 1 + 0.16 * Math.max(0, Math.sin(t * 5.5)) ** 3;
                c.save();
                c.translate(X(0.56), Y(0.4));
                c.scale(beat, beat);
                c.beginPath();
                const hs = 0.05 * S;
                c.moveTo(0, hs * 0.9);
                c.bezierCurveTo(-hs * 1.6, -hs * 0.1, -hs * 0.7, -hs * 1.2, 0, -hs * 0.4);
                c.bezierCurveTo(hs * 0.7, -hs * 1.2, hs * 1.6, -hs * 0.1, 0, hs * 0.9);
                c.fillStyle = tone('heart', PALETTE.red);
                c.fill();
                c.strokeStyle = INK;
                c.lineWidth = 2;
                c.stroke();
                c.restore();
                c.beginPath();
                c.ellipse(X(0.5), Y(0.1), 0.06 * S, 0.045 * S, 0, 0, Math.PI * 2);
                c.fillStyle = tone('brain', PALETTE.pink);
                c.fill();
                c.stroke();
                inkLine(c, X(0.45), Y(0.1), X(0.55), Y(0.1), {
                    width: 1.4,
                    seed: 2,
                    wobble: 1.2
                });
                inkCircle(c, X(0.44 + 0.12 * (t * 0.8 % 1)), Y(0.1), 2.6, {
                    fill: PALETTE.yellow,
                    width: 1,
                    seed: 1
                });
                if (!api.ctx.reduceMotion) {
                    for(let k = 0; k < 6; k++){
                        const u = (t * 0.35 + k / 6) % 1;
                        const a = u < 0.5 ? u * 2 : 2 - u * 2;
                        inkCircle(c, X(0.56 - 0.2 * Math.sin(a * Math.PI)), Y(0.42 + 0.3 * a), 2.2, {
                            fill: u < 0.5 ? PALETTE.red : PALETTE.glass,
                            width: 0.8,
                            seed: k
                        });
                    }
                }
                const names = [
                    ...p.path.slice(0, session.state.next)
                ];
                if (flash && !names.includes(flash.key)) names.push(flash.key);
                for (const key of names){
                    const o = ORGANS[key];
                    const q = place(w, key);
                    const side = o.x >= 0.5 ? 1 : -1;
                    const cw = Math.max(52, estW(o.name, 14) + 20);
                    const lx = w / 2 + side * (S * 0.42 + cw / 2 + 6);
                    inkLine(c, q.x, q.y, lx - side * cw / 2, q.y, {
                        width: 1.6,
                        seed: 4,
                        wobble: 0.4
                    });
                    drawChip(c, clamp(lx, cw / 2 + 4, w - cw / 2 - 4), q.y, cw, o.name, {
                        good: tapped(key),
                        fill: tapped(key) ? '#eaf6dc' : PALETTE.white
                    });
                }
                if (p.path.length > 1 && !session.done) inkText(c, L(`第 ${session.state.next + 1} 步，共 ${p.path.length} 步`, `Step ${session.state.next + 1} of ${p.path.length}`), w / 2, H - 8, {
                    size: 12,
                    color: 'rgba(58,47,42,0.6)'
                });
            },
            pointer: {
                down (x, y) {
                    const w = api.stage.w;
                    const f = frame(w);
                    let best = '';
                    let bs = Infinity;
                    for (const [key, o] of Object.entries(ORGANS)){
                        const q = place(w, key);
                        const d = Math.hypot(x - q.x, y - q.y);
                        const reach = Math.max(o.r * f.s, 20);
                        if (d <= reach && d / reach < bs) {
                            bs = d / reach;
                            best = key;
                        }
                    }
                    if (!best) return false;
                    const r = session.act({
                        type: 'tap',
                        organ: best
                    });
                    if (r === 'miss') {
                        flash = {
                            key: best,
                            age: 0
                        };
                        api.miss();
                    } else if (r === 'ok' && session.done) {
                        const q = place(w, best);
                        api.win(q.x, q.y);
                    }
                    return false;
                },
                move () {},
                up () {}
            }
        };
    });
}
export const anatomyTap = {
    id: 'anatomy-tap',
    validate,
    create,
    solve,
    mount
};
