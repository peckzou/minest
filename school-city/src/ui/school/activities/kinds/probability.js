import { isNum } from '../../../../school/activity.js';
import { clamp, GOOD, BAD, inkCircle, inkLine, inkRect, inkText, INK, PALETTE, rng } from '../ink.js';
import { mountScene } from '../scene.js';
import { inBox, inkButton, Spring } from '../widgets.js';
import { L } from '../../../../school/i18n-en.js';
const choose = (n, k)=>{
    let r = 1;
    for(let i = 1; i <= k; i++)r = r * (n - k + i) / i;
    return r;
};
export function binChance(rows, v, k) {
    const q = v / 10;
    return choose(rows, k) * Math.pow(q, k) * Math.pow(1 - q, rows - k);
}
function validate(p) {
    if (!isNum(p.rows, 3, 10) || !Number.isInteger(p.rows)) return 'rows must be 3 to 10';
    if (!isNum(p.target, 0, p.rows) || !Number.isInteger(p.target)) return 'target must be a bin';
    if (!isNum(p.min, 0.05, 1) || !isNum(p.start, 0, 10) || !Number.isInteger(p.start)) return 'min and start are out of range';
    if (!isNum(p.balls, 5, 60) || !Number.isInteger(p.balls) || !isNum(p.seed)) return 'balls must be 5 to 60';
    if (binChance(p.rows, p.start, p.target) >= p.min) return 'the start tilt already catches enough';
    return solve(p).length ? null : 'no tilt catches enough';
}
function create(p) {
    const state = {
        v: p.start,
        drops: 0,
        paths: [],
        counts: Array.from({
            length: p.rows + 1
        }, ()=>0)
    };
    let done = false;
    return {
        state,
        get done () {
            return done;
        },
        act (a) {
            if (a.type === 'tilt') {
                if (!Number.isInteger(a.v) || a.v < 0 || a.v > 10) return 'ignored';
                state.v = a.v;
                return 'ok';
            }
            if (a.type !== 'drop') return 'ignored';
            const r = rng(Math.floor(p.seed) + state.drops * 977 + 13);
            state.drops++;
            state.paths = [];
            for(let b = 0; b < p.balls; b++){
                const path = [];
                for(let i = 0; i < p.rows; i++)path.push(r() < state.v / 10 ? 1 : 0);
                state.paths.push(path);
                const bin = path.reduce((s, x)=>s + x, 0);
                state.counts[bin] = state.counts[bin] + 1;
            }
            if (binChance(p.rows, state.v, p.target) >= p.min) {
                done = true;
                return 'ok';
            }
            return 'miss';
        }
    };
}
function solve(p) {
    let best = -1;
    let bv = 0;
    for(let v = 0; v <= 10; v++){
        const c = binChance(p.rows, v, p.target);
        if (c > best) {
            best = c;
            bv = v;
        }
    }
    return best >= p.min ? [
        {
            type: 'tilt',
            v: bv
        },
        {
            type: 'drop'
        }
    ] : [];
}
const H = 300;
function mount(host, p, ctx) {
    return mountScene(host, H, p.caption ?? '高尔顿板', ctx, (api)=>{
        const session = create(p);
        const tiltSpring = new Spring(p.start);
        let balls = [];
        let clock = 0;
        const shown = Array.from({
            length: p.rows + 1
        }, ()=>0);
        let dragKnob = false;
        let hoverDrop = false;
        let msg = '';
        let msgT = 0;
        const rowT = ctx.reduceMotion ? 0.04 : 0.17;
        const top = 40;
        const vs = Math.min(15, 138 / p.rows);
        const sp = (w)=>Math.min(28, (w - 40) / (p.rows + 1));
        const trackX = (w)=>[
                34,
                w - 128
            ];
        const dropBox = (w)=>({
                x: w - 106,
                y: H - 50,
                w: 90,
                h: 38
            });
        const binX = (w, k)=>w / 2 + (2 * k - p.rows) * (sp(w) / 2);
        const binTop = top + p.rows * vs + 14;
        const setFromX = (x)=>{
            const [x0, x1] = trackX(api.stage.w);
            session.act({
                type: 'tilt',
                v: Math.round(clamp((x - x0) / (x1 - x0), 0, 1) * 10)
            });
        };
        const settled = ()=>balls.every((b)=>b.landed);
        return {
            draw (c, w, _h, dt, t) {
                const s = sp(w);
                const v = session.state.v;
                const tilt = tiltSpring.step(v, dt, 140, 12);
                clock += dt;
                const cx = w / 2;
                const rot = (tilt - 5) * 0.012;
                c.save();
                c.translate(cx, top - 14);
                c.rotate(rot);
                c.translate(-cx, -(top - 14));
                for(let i = 0; i < p.rows; i++){
                    for(let j = 0; j <= i; j++){
                        const px = cx + (2 * j - i) * (s / 2);
                        const py = top + i * vs;
                        c.fillStyle = INK;
                        c.beginPath();
                        c.arc(px, py, 2.6, 0, Math.PI * 2);
                        c.fill();
                    }
                }
                const maxCount = Math.max(1, ...shown);
                const scale = Math.min(5, 56 / maxCount);
                const maxC = Math.max(...Array.from({
                    length: p.rows + 1
                }, (_, k)=>binChance(p.rows, v, k)));
                for(let k = 0; k <= p.rows; k++){
                    const bx = binX(w, k);
                    const isT = k === p.target;
                    inkLine(c, bx - s / 2, binTop, bx - s / 2, binTop + 62, {
                        seed: k,
                        width: 1.6,
                        color: 'rgba(58,47,42,0.55)'
                    });
                    if (k === p.rows) inkLine(c, bx + s / 2, binTop, bx + s / 2, binTop + 62, {
                        seed: 99,
                        width: 1.6,
                        color: 'rgba(58,47,42,0.55)'
                    });
                    if (isT) {
                        c.fillStyle = `rgba(255,224,102,${0.35 + 0.2 * Math.sin(t * 4)})`;
                        c.fillRect(bx - s / 2 + 1, binTop, s - 2, 62);
                    }
                    const hh = shown[k] * scale;
                    if (hh > 0) {
                        inkRect(c, bx - s / 2 + 3, binTop + 62 - hh, s - 6, hh, {
                            fill: PALETTE.glass,
                            width: 1.6,
                            seed: 200 + k
                        });
                    }
                    const fh = binChance(p.rows, v, k) / maxC * 52;
                    c.save();
                    c.setLineDash([
                        3,
                        3
                    ]);
                    c.strokeStyle = PALETTE.red;
                    c.lineWidth = 1.4;
                    c.strokeRect(bx - s / 2 + 5, binTop + 62 - fh, s - 10, fh);
                    c.restore();
                    if (isT) inkText(c, '▼', bx, binTop - 8 + Math.sin(t * 5) * 2, {
                        size: 12,
                        color: PALETTE.red
                    });
                }
                for (const b of balls){
                    const age = clock - b.delay;
                    if (age < 0 || b.landed) continue;
                    const r = age / rowT;
                    const i = Math.min(p.rows, Math.floor(r));
                    const f = r - i;
                    let rights = 0;
                    for(let q = 0; q < i; q++)rights += b.path[q];
                    const xAt = (ii, rr)=>cx + (2 * rr - ii) * (s / 2);
                    let x;
                    let y;
                    if (i >= p.rows) {
                        const k = rights;
                        const fall = (r - p.rows) * 0.9;
                        const stackTop = binTop + 62 - Math.min(shown[k] * scale, 56) - 5;
                        x = xAt(p.rows, rights);
                        y = top + p.rows * vs - 4 + (stackTop - (top + p.rows * vs - 4)) * clamp(fall * fall * 2, 0, 1);
                        if (fall >= 0.7) {
                            b.landed = true;
                            shown[k] = shown[k] + 1;
                            if (settled() && session.done) api.win(w / 2, binTop);
                            else if (settled()) {
                                msg = L(`目标格只有 ${Math.round(binChance(p.rows, v, p.target) * 100)}% 的机会，不够`, `The target slot has only a ${Math.round(binChance(p.rows, v, p.target) * 100)}% chance, not enough`);
                                msgT = 2.4;
                            }
                        }
                    } else {
                        const nr = rights + b.path[i];
                        x = xAt(i, rights) + (xAt(i + 1, nr) - xAt(i, rights)) * f;
                        y = top + i * vs - 5 + vs * f - Math.sin(Math.PI * f) * 5;
                    }
                    inkCircle(c, x, y, 4.6, {
                        seed: 3,
                        fill: PALETTE.yellow,
                        width: 1.6,
                        wobble: 0.3
                    });
                }
                c.restore();
                const [x0, x1] = trackX(w);
                const ty = H - 31;
                inkLine(c, x0, ty, x1, ty, {
                    seed: 5,
                    width: 3
                });
                inkText(c, '←', x0 - 16, ty, {
                    size: 16
                });
                inkText(c, '→', x1 + 16, ty, {
                    size: 16
                });
                for(let k = 0; k <= 10; k++){
                    c.strokeStyle = 'rgba(58,47,42,0.5)';
                    c.lineWidth = 1.2;
                    const tx = x0 + (x1 - x0) * k / 10;
                    c.beginPath();
                    c.moveTo(tx, ty - 5);
                    c.lineTo(tx, ty + 5);
                    c.stroke();
                }
                const kx = x0 + (x1 - x0) * tilt / 10;
                inkCircle(c, kx, ty, dragKnob ? 13 : 11, {
                    seed: 9,
                    fill: PALETTE.yellow,
                    width: 2.2
                });
                inkText(c, L(`向右 ${v * 10}%`, `Right ${v * 10}%`), kx, ty - 24, {
                    size: 12
                });
                inkButton(c, dropBox(w), '放球', {
                    hot: hoverDrop,
                    off: !settled()
                });
                inkText(c, L(`至少 ${Math.round(p.min * 100)}% 的机会落进 ▼`, `At least a ${Math.round(p.min * 100)}% chance to land in ▼`), w / 2, 14, {
                    size: 13,
                    color: session.done ? GOOD : INK
                });
                msgT -= dt;
                if (msgT > 0) inkText(c, msg, w / 2, 30, {
                    size: 12,
                    color: BAD
                });
            },
            pointer: {
                down (x, y) {
                    const w = api.stage.w;
                    if (inBox(dropBox(w), x, y)) {
                        if (settled()) {
                            const r = session.act({
                                type: 'drop'
                            });
                            balls = session.state.paths.map((path, i)=>({
                                    path,
                                    delay: i * (ctx.reduceMotion ? 0.02 : 0.1),
                                    landed: false
                                }));
                            clock = 0;
                            if (r === 'miss') api.miss();
                        }
                        return false;
                    }
                    const [x0, x1] = trackX(w);
                    if (y > H - 62 && x > x0 - 20 && x < x1 + 20) {
                        dragKnob = true;
                        setFromX(x);
                        return true;
                    }
                    return false;
                },
                move (x, y, dragging) {
                    if (dragging && dragKnob) setFromX(x);
                    else hoverDrop = inBox(dropBox(api.stage.w), x, y);
                },
                up () {
                    dragKnob = false;
                }
            }
        };
    });
}
export const probability = {
    id: 'probability',
    validate,
    create,
    solve,
    mount
};
